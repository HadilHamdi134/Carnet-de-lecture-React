// Parcours complet en mode local (tout dans le navigateur, sans API).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrerLocal } from "../lib/stack.mjs";
import { inscrire, lancerNavigateur, nouvellePage } from "../lib/navigateur.mjs";

let stack, navigateur, page, url;
const texte = (sel) => page.locator(sel).first().innerText();
const nbCartes = () => page.locator(".livre-card").count();

before(async () => {
  stack = await demarrerLocal();
  url = stack.url;
  navigateur = await lancerNavigateur();
  page = await nouvellePage(navigateur);
});
after(async () => {
  await navigateur?.close();
  await stack?.arreter();
});

test("page de présentation : hero, aperçus et bouton « Commencer mon carnet »", async () => {
  await page.goto(url);
  await page.waitForURL(`${url}/bienvenue`);
  await page.waitForSelector(".phone");
  assert.equal(await page.locator(".phone").count(), 2);
  assert.match(await texte("h1"), /Carnet\s+de lecture/);
  await page.click("text=Commencer mon carnet");
  await page.waitForURL(`${url}/inscription`);
});

test("polices embarquées : Fraunces et Nunito chargées sans requête externe", async () => {
  const externes = [];
  const surRequete = (r) => {
    if (!r.url().startsWith(url)) externes.push(r.url());
  };
  page.on("request", surRequete);
  await page.reload();
  await page.waitForSelector("h1");
  await page.evaluate(() => document.fonts.ready);
  page.off("request", surRequete);
  const familles = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")));
  assert.ok(familles.includes("Fraunces"), `Fraunces non chargée : ${familles}`);
  assert.ok(familles.includes("Nunito"), `Nunito non chargée : ${familles}`);
  assert.deepEqual(externes, [], "aucune requête vers un site externe");
});

test("inscription, mot de passe haché (jamais en clair) et chargement des exemples", async () => {
  await inscrire(page, url, { nom: "Hadil Hamdi", email: "h@test.tn" });
  const users = await page.evaluate(() => localStorage.getItem("carnet:users"));
  assert.ok(users.includes("h@test.tn"));
  assert.ok(!users.includes("motdepasse123"), "le mot de passe ne doit pas être stocké en clair");
  await page.click("text=Charger des exemples");
  await page.waitForSelector(".stats-grid");
});

test("livres : recherche, filtres, tri, validation du formulaire", async () => {
  await page.goto(`${url}/livres`);
  await page.fill('input[name="recherche"]', "dune");
  assert.equal(await nbCartes(), 1);
  await page.fill('input[name="recherche"]', "");
  await page.selectOption('select[name="statut"]', "a-lire");
  assert.equal(await nbCartes(), 2);
  await page.selectOption('select[name="statut"]', "tous");
  await page.selectOption('select[name="genre"]', "Science-fiction");
  assert.equal(await nbCartes(), 2);
  await page.selectOption('select[name="genre"]', "tous");
  await page.selectOption('select[name="tri"]', "titre");
  assert.match(await texte(".livre-card h3"), /^Ainsi/);

  await page.click("text=+ Ajouter un livre");
  await page.click('button:has-text("Ajouter")');
  assert.equal(await page.locator(".error").count(), 3, "titre, auteur et pages sont obligatoires");
  await page.click('button:has-text("Annuler")');
});

test("détail : saisie des pages, terminer en atteignant le total, changements de statut cohérents", async () => {
  await page.goto(`${url}/livres`);
  await page.click('a:has-text("Ainsi parlait Zarathoustra")');
  const champ = page.locator('input[aria-label="Page actuelle"]');
  await champ.fill("400");
  await champ.press("Enter");
  assert.equal(await texte(".card p strong"), "400");
  await champ.fill("420");
  await champ.press("Enter");
  await page.waitForFunction(() => document.querySelector("select").value === "termine");

  await page.selectOption("select >> nth=0", "a-lire");
  assert.equal(await texte(".card p strong"), "0");
  await page.selectOption("select >> nth=0", "termine");
  await page.selectOption("select >> nth=0", "en-cours");
  assert.equal(await page.locator("select").first().inputValue(), "en-cours");

  // Le formulaire d'édition ne propose pas de statut qui contredirait les pages lues
  await page.click('button:has-text("Modifier")');
  assert.equal(await page.locator('form select[name="statut"] option').count(), 0);
  await page.click('button:has-text("Fermer")');

  await page.fill("textarea >> nth=0", "Il faut garder le chaos en soi.");
  await page.click('button:has-text("Enregistrer")');
  await page.waitForSelector("text=Enregistré ✓");
});

test("défi : objectif atteint, badge débloqué, rappel quotidien déclenché", async () => {
  await page.goto(`${url}/defi`);
  await page.fill('input[type="number"]', "3");
  assert.ok((await page.locator(".badge.unlocked").count()) >= 1);
  await page.check('input[type="checkbox"]');
  await page.fill('input[type="time"]', "00:00");
  await page.waitForSelector(".toast", { timeout: 5000 });
  assert.match(await texte(".toast"), /heure de lire/);
  await page.click(".toast button");
});

test("clubs : rejoindre, réunion, livre du mois, création, persistance après rechargement", async () => {
  await page.goto(`${url}/clubs`);
  await page.click('article:has-text("Galaxie SF") >> button:has-text("Rejoindre")');
  await page.fill('input[aria-label="Lieu"]', "Salle 3");
  await page.fill('input[aria-label="Sujet"]', "Épice et sable");
  const d = new Date();
  d.setDate(d.getDate() + 3);
  await page.fill('input[aria-label="Date de la réunion"]', d.toISOString().slice(0, 10));
  await page.click('button:has-text("+ Réunion")');
  assert.equal(await page.locator("text=Épice et sable").count(), 1);
  await page.fill('input[aria-label="Livre du mois"]', "Dune — Frank Herbert (relu)");
  await page.locator('input[aria-label="Livre du mois"]').blur();
  await page.fill('input[name="nom"]', "Club test");
  await page.click('button:has-text("Créer le club")');
  assert.equal(await page.locator("h2:has-text('Club test')").count(), 1);
  await page.reload();
  assert.equal(await page.locator('input[aria-label="Livre du mois"]').first().inputValue(), "Dune — Frank Herbert (relu)");
});

test("citations : classement par auteur, favorite, filtre par thème", async () => {
  await page.goto(`${url}/citations`);
  await page.selectOption('select[aria-label="Classer"]', "auteur");
  assert.ok((await page.locator("section h2").count()) >= 3);
  await page.click('.citation-card >> nth=0 >> button:has-text("Favorite")');
  await page.selectOption('select[aria-label="Filtrer par thème"]', "Amour");
  assert.equal(await page.locator(".citation-card").count(), 1);
});

test("étagère 3D : le canvas WebGL s'affiche", async () => {
  await page.goto(`${url}/etagere`);
  await page.waitForSelector(".etagere-wrap canvas", { timeout: 15000 });
  // Le canvas apparaît avant la mise en page : on attend sa vraie taille (et non les 300x150 par défaut)
  await page.waitForFunction(() => {
    const c = document.querySelector(".etagere-wrap canvas");
    return c && c.clientWidth > 200 && c.clientHeight > 200;
  }, null, { timeout: 5000 }).catch(() => {});
  const { w, h } = await page.locator(".etagere-wrap canvas").evaluate((c) => ({ w: c.clientWidth, h: c.clientHeight }));
  assert.ok(w > 200 && h > 200, `canvas ${w}x${h}`);
});

test("portrait : classements et téléchargement de la carte-image", async () => {
  await page.goto(`${url}/portrait`);
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), page.click('button:has-text("Télécharger")')]);
  assert.equal(dl.suggestedFilename(), "citation.png");
  assert.ok((await page.locator(".ranking li").count()) >= 3);
});

test("suppression d'un livre", async () => {
  await page.goto(`${url}/livres`);
  const avant = await nbCartes();
  page.once("dialog", (d) => d.accept());
  await page.click('button[aria-label="Supprimer Le Nom de la rose"]');
  await page.waitForFunction((n) => document.querySelectorAll(".livre-card").length === n, avant - 1);
});

test("mobile : pas de défilement horizontal, barre d'onglets visible", async () => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const chemin of ["/", "/livres", "/etagere", "/citations", "/defi", "/clubs"]) {
    await page.goto(url + chemin);
    await page.waitForSelector("h1");
    const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(debord <= 1, `${chemin} déborde de ${debord}px`);
  }
  assert.equal(await page.locator(".tabbar").isVisible(), true);
});

test("session : encore ouverte après 6 jours, déconnexion automatique après 7 jours", async () => {
  const autre = await nouvellePage(navigateur);
  await inscrire(autre, url, { nom: "Session", email: "session@test.tn" });
  const jours = (n) => Date.now() - n * 24 * 3600 * 1000;

  await autre.evaluate((t) => localStorage.setItem("carnet:session-debut", String(t)), jours(6));
  await autre.reload();
  await autre.waitForSelector("h1");
  assert.ok(!/\/(connexion|bienvenue)$/.test(autre.url()), "session toujours valable à 6 jours");

  await autre.evaluate((t) => localStorage.setItem("carnet:session-debut", String(t)), jours(8));
  await autre.reload();
  await autre.waitForURL(/\/(connexion|bienvenue)$/, { timeout: 10000 });
  assert.equal(await autre.evaluate(() => localStorage.getItem("carnet:session")), "null");
  assert.deepEqual(autre.erreurs, []);
});

test("page inconnue -> 404, route protégée sans session -> /connexion, aucune erreur JavaScript", async () => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto(`${url}/n-importe-quoi`);
  assert.ok(await page.locator("text=/404|introuvable/i").first().isVisible());
  await page.goto(`${url}/`);
  await page.click("text=Déconnexion");
  await page.goto(`${url}/livres`);
  await page.waitForURL(`${url}/connexion`);
  assert.deepEqual(page.erreurs, []);
});
