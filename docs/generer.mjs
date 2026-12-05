// Génère les deux PDF du dossier docs/ :  node docs/generer.mjs
//   - Cahier-des-charges.pdf
//   - Documentation-technique.pdf
//
// Les sources sont docs/src/*.html. La balise
//   <extrait src="backend/src/models/Livre.js" from="const livreSchema" to="export default" titre="…"/>
// est remplacée par un bloc de code LU DANS LE FICHIER (avec ses vrais numéros de ligne) :
// si le code change, les extraits suivent, et si une ancre disparaît la génération échoue.
// Le PDF est produit par le navigateur déjà installé (Edge ou Chrome) via playwright-core.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(ici, "..");
const require = createRequire(path.join(racine, "e2e", "package.json"));
const { chromium } = require("playwright-core");

const DOCUMENTS = [
  { sources: ["cahier-1.html", "cahier-2.html"], sortie: "Cahier-des-charges.pdf", titre: "Cahier des charges" },
  { sources: ["doc-1.html", "doc-2.html", "doc-3.html", "doc-3b.html", "doc-4.html", "doc-5.html", "doc-6.html"], sortie: "Documentation-technique.pdf", titre: "Documentation technique" },
];

// ---------- Extraits de code ----------
const echapper = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MOTS = "import|export|from|default|const|let|var|function|async|await|return|if|else|for|while|of|in|new|try|catch|finally|throw|switch|case|break|continue|class|extends|typeof|true|false|null|undefined|this|static";
const JETON = new RegExp(
  `(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\\\n])*\`)|\\b(${MOTS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`,
  "g",
);

function colorerLigne(ligne) {
  let sortie = "";
  let dernier = 0;
  for (const m of ligne.matchAll(JETON)) {
    sortie += echapper(ligne.slice(dernier, m.index));
    const [texte, commentaire, chaine, mot, nombre] = m;
    const classe = commentaire ? "c" : chaine ? "s" : mot ? "k" : nombre ? "n" : "";
    sortie += `<span class="${classe}">${echapper(texte)}</span>`;
    dernier = m.index + texte.length;
  }
  return sortie + echapper(ligne.slice(dernier));
}

// Commentaires explicatifs : docs/src/notes.mjs  { "fichier|ancre": [["morceau de ligne", "explication"], …] }
// Les explications sont associées aux lignes dans l'ordre : chaque morceau est cherché à partir de la ligne suivante.
import NOTES from "./src/notes.mjs";
const manquants = [];
const FERMANT = /^[)\]}]+[;,]*$/; // ligne composée seulement de fermetures : explication automatique
const OUVRANT = /^[({\[]+$/;

function lireExtrait({ src, from, to, n, titre }) {
  const fichier = path.join(racine, src);
  const lignes = fs.readFileSync(fichier, "utf8").replace(/\r\n/g, "\n").split("\n");
  const debut = lignes.findIndex((l) => l.includes(from));
  if (debut < 0) throw new Error(`Ancre introuvable dans ${src} : « ${from} »`);
  let fin;
  if (to) {
    fin = lignes.findIndex((l, i) => i >= debut && l.includes(to));
    if (fin < 0) throw new Error(`Ancre de fin introuvable dans ${src} : « ${to} »`);
  } else {
    fin = Math.min(lignes.length - 1, debut + Number(n ?? 10) - 1);
  }
  const cle = `${src}|${from}`;
  const notes = NOTES[cle] ?? [];
  let k = 0; // prochaine explication attendue
  const lignesHtml = [];
  for (let i = debut; i <= fin; i++) {
    const brut = lignes[i];
    const t = brut.trim();
    let note = "";
    if (t === "") {
      lignesHtml.push(`<div class="r vide"><span class="ln">${i + 1}</span><span class="cd"></span><i></i></div>`);
      continue;
    }
    if (k < notes.length && brut.includes(notes[k][0])) {
      note = notes[k][1];
      k++;
    } else if (FERMANT.test(t)) note = "fin du bloc";
    else if (OUVRANT.test(t)) note = "début du bloc";
    else if (!t.startsWith("//") && !t.startsWith("/*") && !t.startsWith("*") && !t.startsWith("{/*")) manquants.push(`${cle}  ligne ${i + 1} : ${t.slice(0, 70)}`);
    lignesHtml.push(`<div class="r"><span class="ln">${i + 1}</span><span class="cd">${colorerLigne(brut)}</span><i>${note ? `// ${echapper(note)}` : ""}</i></div>`);
  }
  if (k < notes.length) throw new Error(`Explication non utilisée dans ${cle} : « ${notes[k][0]} » (ligne absente ou hors ordre)`);
  return `<figure class="code${lignesHtml.length > 22 ? " long" : ""}"><figcaption><b>${echapper(src)}</b> <span>lignes ${debut + 1}–${fin + 1}</span>${titre ? ` · ${echapper(titre)}` : ""}</figcaption><div class="cl">${lignesHtml.join("")}</div></figure>`;
}

function decoder(v) {
  return v.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

// Un petit tableau ne se coupe pas entre deux pages
function marquerTableaux(html) {
  return html.replace(/<table class="t">([\s\S]*?)<\/table>/g, (m, corps) => ((corps.match(/<tr/g) ?? []).length <= 9 ? m.replace('class="t"', 'class="t court"') : m));
}

function traiterExtraits(html) {
  return html.replace(/<extrait\s+([\s\S]*?)\/>/g, (_, attrs) => {
    const a = {};
    for (const m of attrs.matchAll(/(\w+)=(?:"([^"]*)"|'([^']*)')/g)) a[m[1]] = decoder(m[2] ?? m[3]);
    return lireExtrait(a);
  });
}

// ---------- Plan (titres) ----------
const sansBalises = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();

function chapitres(html) {
  const liste = [];
  for (const m of html.matchAll(/<section class="chap"[^>]*>([\s\S]*?)<\/section><!--fin-chap-->/g)) {
    const corps = m[0];
    const h1 = corps.match(/<h1 id="([^"]+)">([\s\S]*?)<\/h1>/);
    if (!h1) continue;
    const sous = [...corps.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((x) => ({ id: x[1], titre: sansBalises(x[2]) }));
    liste.push({ id: h1[1], titre: sansBalises(h1[2]), sous, html: corps });
  }
  return liste;
}

function construireSommaire(plan, pages) {
  const lignes = plan.map((c) => {
    const sous = c.sous.map((s) => `<li><a href="#${s.id}">${s.titre}</a></li>`).join("");
    return `<li class="toc-chap"><a href="#${c.id}"><span>${c.titre}</span><i></i><b>${pages?.[c.id] ?? "00"}</b></a>${sous ? `<ul>${sous}</ul>` : ""}</li>`;
  });
  return `<section class="toc"><h1 class="sans-num">Sommaire</h1><ul>${lignes.join("")}</ul></section>`;
}

// ---------- Rendu ----------
const css = fs.readFileSync(path.join(ici, "src", "style.css"), "utf8");
const dossierTmp = path.join(ici, ".build");
fs.mkdirSync(dossierTmp, { recursive: true });

function page(corps, titre, nom) {
  const pied = `@page { @bottom-left { content: "Carnet de lecture — ${titre}"; font: 8pt Nunito, sans-serif; color: #8a85a0; } }`;
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title><style>${css}\n${pied}</style></head><body>${corps}</body></html>`;
  const fichier = path.join(dossierTmp, nom);
  fs.writeFileSync(fichier, html);
  return pathToFileURL(fichier).href;
}

async function versPdf(navigateur, url, sortie) {
  const p = await navigateur.newPage();
  await p.goto(url, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: sortie, preferCSSPageSize: true, printBackground: true });
  await p.close();
  const octets = fs.readFileSync(sortie).toString("latin1");
  return (octets.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

async function lancer() {
  for (const canal of ["msedge", "chrome"]) {
    try {
      return await chromium.launch({ channel: canal });
    } catch {
      /* essaie le suivant */
    }
  }
  throw new Error("Aucun navigateur Edge/Chrome trouvé.");
}

// Vérification rapide des explications, sans produire de PDF : node docs/generer.mjs --sans-pdf
if (process.argv.includes("--sans-pdf")) {
  for (const doc of DOCUMENTS) traiterExtraits(doc.sources.map((f) => fs.readFileSync(path.join(ici, "src", f), "utf8")).join("\n"));
  console.log(`${manquants.length} ligne(s) de code sans explication :`);
  manquants.forEach((m) => console.log("  " + m));
  process.exit(0);
}

const navigateur = await lancer();
try {
  const filtre = process.argv.find((a, i) => i > 1 && !a.startsWith("--")); // ex. : node docs/generer.mjs cahier
  for (const doc of DOCUMENTS) {
    if (filtre && !doc.sortie.toLowerCase().startsWith(filtre.toLowerCase())) continue;
    const brut = marquerTableaux(traiterExtraits(doc.sources.map((f) => fs.readFileSync(path.join(ici, "src", f), "utf8")).join("\n")));
    const couverture = brut.match(/<section class="cover">[\s\S]*?<\/section>/)[0];
    const plan = chapitres(brut);

    // Passe 1 : nombre de pages de la couverture + sommaire, puis de chaque chapitre (chacun commence sur une page neuve)
    const front = await versPdf(navigateur, page(couverture + construireSommaire(plan), doc.titre, "front.html"), path.join(dossierTmp, "front.pdf"));
    const pages = {};
    let courante = front + 1;
    for (const c of plan) {
      const n = await versPdf(navigateur, page(c.html, doc.titre, `c-${c.id}.html`), path.join(dossierTmp, `c-${c.id}.pdf`));
      pages[c.id] = courante;
      courante += n;
    }

    // Passe 2 : document complet avec les numéros de page dans le sommaire
    const complet = couverture + construireSommaire(plan, pages) + plan.map((c) => c.html).join("\n");
    const sortie = path.join(ici, doc.sortie);
    const total = await versPdf(navigateur, page(complet, doc.titre, "complet.html"), sortie);
    console.log(`${doc.sortie} : ${total} pages (${plan.length} chapitres)`);
  }
} finally {
  if (manquants.length) {
    console.log(`
${manquants.length} ligne(s) de code sans explication :`);
    manquants.forEach((m) => console.log("  " + m));
  }
  await navigateur.close();
  if (!process.env.KEEP) fs.rmSync(dossierTmp, { recursive: true, force: true });
}
