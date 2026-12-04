// Deux espaces : le lecteur (carnet, historique, compte) et l'administrateur (tableau de bord, utilisateurs, modération, journal).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrerApi } from "../lib/stack.mjs";
import { inscrire, lancerNavigateur, nouvellePage } from "../lib/navigateur.mjs";

let stack, navigateur, lecteur, admin, url, adminCompte;

before(async () => {
  stack = await demarrerApi();
  url = stack.url;
  adminCompte = await stack.api.creerAdmin("Root", "root@carnet.tn");
  navigateur = await lancerNavigateur();
  lecteur = await nouvellePage(navigateur);
  admin = await nouvellePage(navigateur);
});
after(async () => {
  await navigateur?.close();
  await stack?.arreter();
});

test("lecteur : pas d'accès à l'administration (lien absent, URL redirigée)", async () => {
  await inscrire(lecteur, url, { nom: "Alice", email: "alice@roles.tn" });
  assert.equal(await lecteur.locator('a:has-text("Administration")').count(), 0);
  await lecteur.goto(`${url}/admin/utilisateurs`);
  await lecteur.waitForURL(`${url}/`);
});

test("lecteur : son activité apparaît dans son historique", async () => {
  await lecteur.goto(`${url}/livres`);
  await lecteur.click("text=+ Ajouter un livre");
  await lecteur.fill('input[name="titre"]', "Candide");
  await lecteur.fill('input[name="auteur"]', "Voltaire");
  await lecteur.fill('input[name="totalPages"]', "150");
  await lecteur.click('button:has-text("Ajouter")');
  await lecteur.waitForSelector('a:has-text("Candide")');

  await lecteur.goto(`${url}/historique`);
  await lecteur.waitForSelector(".journal-item");
  const texte = await lecteur.locator(".journal").innerText();
  assert.match(texte, /Candide/);
  assert.match(texte, /Création/);
  assert.match(texte, /Inscription/);

  await lecteur.selectOption('select[aria-label="Filtrer par action"]', "suppression");
  await lecteur.waitForFunction(() => document.body.innerText.includes("Aucune activité"));
});

test("lecteur : l'objectif annuel est enregistré sur le serveur et survit à un rechargement", async () => {
  await lecteur.goto(`${url}/defi`);
  await lecteur.fill('input[type="number"]', "7");
  await lecteur.check('input[type="checkbox"]');
  await lecteur.fill('input[type="time"]', "06:30");
  await lecteur.waitForTimeout(900); // sauvegarde différée de 500 ms
  const token = await lecteur.evaluate(() => localStorage.getItem("carnet:token"));
  const serveur = (await stack.api.req("GET", "/objectif", { token })).body;
  assert.deepEqual(serveur, { objectif: 7, rappelActif: true, rappelHeure: "06:30" });

  // Autre appareil : stockage local vide, même compte -> mêmes réglages
  await lecteur.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("carnet:data")).forEach((k) => localStorage.removeItem(k)));
  await lecteur.reload();
  await lecteur.waitForSelector('input[type="number"]');
  assert.equal(await lecteur.locator('input[type="number"]').inputValue(), "7");
  assert.equal(await lecteur.locator('input[type="time"]').inputValue(), "06:30");
});

test("lecteur : modifier son nom et son mot de passe depuis « Mon compte »", async () => {
  await lecteur.click('a[aria-label="Mon compte"]');
  await lecteur.waitForURL(`${url}/profil`);
  await lecteur.fill('form:has(h2:has-text("Informations")) input', "Alice Martin");
  await lecteur.click('button:has-text("Enregistrer")');
  await lecteur.waitForSelector("text=Nom enregistré");
  assert.match(await lecteur.locator(".user-name").innerText(), /Alice Martin/);

  const form = lecteur.locator('form:has(h2:has-text("Mot de passe"))');
  await form.locator('input').nth(0).fill("mauvais-mdp");
  await form.locator('input').nth(1).fill("nouveaumdp123");
  await form.locator('input').nth(2).fill("nouveaumdp123");
  await form.locator('button[type="submit"]').click();
  await lecteur.waitForSelector("text=Ancien mot de passe incorrect");
  assert.match(lecteur.url(), /\/profil$/, "une erreur de confirmation ne déconnecte pas");
  await form.locator('input').nth(0).fill("motdepasse123");
  await form.locator('button[type="submit"]').click();
  await lecteur.waitForSelector("text=Mot de passe modifié");
});

test("lecteur : partage une citation (pour la modération)", async () => {
  await lecteur.goto(`${url}/livres`);
  await lecteur.click('a:has-text("Candide")');
  await lecteur.fill("textarea >> nth=1", "Il faut cultiver notre jardin.");
  await lecteur.check('input[name="partagee"]');
  await lecteur.click('button:has-text("Enregistrer la citation")');
  await lecteur.waitForSelector("text=Il faut cultiver notre jardin.");
});

test("administrateur : connexion → tableau de bord avec les chiffres de la plateforme", async () => {
  await admin.goto(`${url}/connexion`);
  await admin.fill('input[name="email"]', adminCompte.email);
  await admin.fill('input[name="motDePasse"]', "motdepasse123");
  await admin.click('button[type="submit"]');
  await admin.waitForURL(`${url}/admin`);
  await admin.waitForSelector(".stats-grid .stat-card");
  const stats = await admin.locator(".stats-grid").innerText();
  assert.match(stats, /Utilisateurs/);
  assert.match(stats, /Livres/);
  assert.equal(await admin.locator(".minibars").count(), 2);
  assert.match(await admin.locator(".brand-badge").innerText(), /^admin$/i);
  assert.match(await admin.locator("main").innerText(), /Candide|Alice/, "activité récente visible");
});

test("administrateur : crée un compte, change son rôle, le supprime", async () => {
  await admin.click('a.nav-link:has-text("Utilisateurs")');
  await admin.waitForSelector(".table");
  assert.ok((await admin.locator(".table tbody tr").count()) >= 2);

  const form = admin.locator('form:has(h2:has-text("Créer un compte"))');
  await form.locator("input").nth(0).fill("Zoé");
  await form.locator("input").nth(1).fill("zoe@roles.tn");
  await form.locator("input").nth(2).fill("motdepasse123");
  await form.locator('button[type="submit"]').click();
  await admin.waitForSelector('tr:has-text("zoe@roles.tn")');

  // doublon refusé (409)
  await form.locator("input").nth(0).fill("Zoé bis");
  await form.locator("input").nth(1).fill("zoe@roles.tn");
  await form.locator("input").nth(2).fill("motdepasse123");
  await form.locator('button[type="submit"]').click();
  await admin.waitForSelector('[role="alert"]:has-text("existe déjà")');

  await admin.selectOption('select[aria-label="Rôle de Zoé"]', "admin");
  await admin.waitForSelector("text=Zoé est maintenant administrateur");
  await admin.selectOption('select[aria-label="Rôle de Zoé"]', "user");

  // l'administrateur ne peut ni se rétrograder ni se supprimer
  assert.equal(await admin.locator('select[aria-label="Rôle de Root"]').isDisabled(), true);
  assert.equal(await admin.locator('button[aria-label="Supprimer Root"]').count(), 0);

  admin.once("dialog", (d) => d.accept());
  await admin.click('button[aria-label="Supprimer Zoé"]');
  await admin.waitForFunction(() => !document.body.innerText.includes("zoe@roles.tn"));

  await admin.fill('input[aria-label="Rechercher un utilisateur"]', "martin");
  await admin.waitForFunction(() => document.querySelectorAll(".table tbody tr").length === 1);
  assert.match(await admin.locator(".table tbody").innerText(), /Alice Martin/);
});

test("administrateur : modération d'une citation partagée et journal global", async () => {
  await admin.click('a.nav-link:has-text("Modération")');
  await admin.waitForSelector(".citation-card");
  assert.match(await admin.locator(".citation-card").first().innerText(), /partagée par Alice Martin/);
  admin.once("dialog", (d) => d.accept());
  await admin.click('.citation-card button:has-text("Supprimer")');
  await admin.waitForSelector("text=Aucune citation partagée");
  await lecteur.goto(`${url}/citations`);
  await lecteur.click('button[role="tab"]:has-text("Communauté")');
  await lecteur.waitForTimeout(500);
  assert.equal(await lecteur.locator("text=Il faut cultiver notre jardin.").count(), 0, "la citation modérée disparaît pour tous, y compris son auteur");

  await admin.click('a.nav-link:has-text("Journal")');
  await admin.waitForSelector(".journal-item");
  assert.match(await admin.locator(".journal").innerText(), /Alice Martin/);
  await admin.selectOption('select[aria-label="Filtrer par action"]', "suppression");
  await admin.waitForFunction(() => [...document.querySelectorAll(".journal-item")].every((i) => i.innerText.includes("Suppression")));
  assert.match(await admin.locator(".journal").innerText(), /modération|supprimé par un administrateur/);
});

test("administrateur : son carnet personnel reste accessible, et l'espace admin s'adapte au mobile", async () => {
  await admin.click('a.nav-link:has-text("Mon carnet")');
  await admin.waitForURL(`${url}/`);
  await admin.waitForSelector('a.nav-link:has-text("Administration")');
  assert.equal(await admin.locator('a.nav-link:has-text("Administration")').count(), 1);

  await admin.setViewportSize({ width: 390, height: 800 });
  for (const chemin of ["/admin", "/admin/utilisateurs", "/admin/contenus", "/admin/historique", "/historique", "/profil"]) {
    await admin.goto(url + chemin);
    await admin.waitForSelector("main h1");
    const debord = await admin.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(debord <= 1, `${chemin} déborde de ${debord}px`);
  }
});

test("compte supprimé par un administrateur : la session du lecteur est coupée", async () => {
  const token = await lecteur.evaluate(() => localStorage.getItem("carnet:token"));
  const alice = (await stack.api.req("GET", "/auth/me", { token })).body.user;
  await stack.api.req("DELETE", `/admin/utilisateurs/${alice.id}`, { token: (await stack.api.req("POST", "/auth/login", { body: { email: adminCompte.email, motDePasse: "motdepasse123" } })).body.token });
  await lecteur.goto(`${url}/livres`);
  await lecteur.waitForURL(`${url}/connexion`, { timeout: 10000 });
});

test("aucune erreur JavaScript inattendue", () => {
  assert.deepEqual([...lecteur.erreurs, ...admin.erreurs], []);
});
