// Parcours en mode API : comptes (bcrypt + JWT), données MongoDB, isolation entre lecteurs.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrerApi } from "../lib/stack.mjs";
import { inscrire, lancerNavigateur, nouvellePage } from "../lib/navigateur.mjs";

let stack, navigateur, page, url, token;
const livresServeur = () => stack.api.req("GET", "/livres", { token }).then((r) => r.body);

before(async () => {
  stack = await demarrerApi();
  url = stack.url;
  navigateur = await lancerNavigateur();
  page = await nouvellePage(navigateur);
});
after(async () => {
  await navigateur?.close();
  await stack?.arreter();
});

test("inscription : JWT stocké, aucun compte local créé", async () => {
  await inscrire(page, url, { nom: "Hadil", email: "hadil@api.tn" });
  token = await page.evaluate(() => localStorage.getItem("carnet:token"));
  assert.ok(token);
  assert.equal(await page.evaluate(() => localStorage.getItem("carnet:users")), null);
});

test("les exemples sont créés sur le serveur", async () => {
  await page.click("text=Charger des exemples");
  await page.waitForSelector("text=Répartition par genre", { timeout: 20000 });
  // Les 8 livres sont créés un par un : on attend la fin avant de vérifier
  for (let i = 0; i < 40 && (await livresServeur()).length < 8; i++) await page.waitForTimeout(250);
  assert.equal((await livresServeur()).length, 8);
});

test("ajout, progression, terminé et note sont enregistrés côté serveur", async () => {
  await page.goto(`${url}/livres`);
  await page.click("text=+ Ajouter un livre");
  await page.fill('input[name="titre"]', "Candide");
  await page.fill('input[name="auteur"]', "Voltaire");
  await page.fill('input[name="totalPages"]', "150");
  await page.click('button:has-text("Ajouter")');
  await page.click('a:has-text("Candide")');

  await page.click('button:has-text("+25")');
  await page.waitForFunction(() => document.querySelector(".card p strong")?.innerText === "25");
  let candide = (await livresServeur()).find((l) => l.titre === "Candide");
  assert.deepEqual([candide.statut, candide.pagesLues], ["en-cours", 25]);

  await page.click('button:has-text("Terminé ✓")');
  await page.waitForFunction(() => document.querySelector("select").value === "termine");
  candide = (await livresServeur()).find((l) => l.titre === "Candide");
  assert.deepEqual([candide.statut, candide.pagesLues, Boolean(candide.dateFin)], ["termine", 150, true]);

  await page.click('button[aria-label="4 étoiles"]');
  await page.waitForTimeout(500);
  assert.equal((await livresServeur()).find((l) => l.titre === "Candide").note, 4);
});

test("citation partagée : visible dans l'onglet Communauté (données du serveur)", async () => {
  await page.fill("textarea >> nth=1", "Il faut cultiver notre jardin.");
  await page.check('input[name="partagee"]');
  await page.click('button:has-text("Enregistrer la citation")');
  await page.waitForSelector("text=Il faut cultiver notre jardin.");
  await page.goto(`${url}/citations`);
  await page.click('button[role="tab"]:has-text("Communauté")');
  await page.waitForSelector("text=Il faut cultiver notre jardin.", { timeout: 10000 });
});

test("rechargement : les données viennent bien du serveur ; suppression d'un livre", async () => {
  await page.reload();
  await page.goto(`${url}/livres`);
  await page.waitForSelector(".livre-card");
  assert.equal(await page.locator(".livre-card").count(), 9);

  page.once("dialog", (d) => d.accept());
  await page.click('button[aria-label="Supprimer Candide"]');
  await page.waitForFunction(() => ![...document.querySelectorAll(".livre-card h3")].some((h) => h.innerText === "Candide"));
  assert.ok(!(await livresServeur()).some((l) => l.titre === "Candide"));
});

test("déconnexion, mauvais mot de passe refusé, puis reconnexion", async () => {
  await page.click("text=Déconnexion");
  await page.waitForURL(`${url}/connexion`);
  await page.fill('input[name="email"]', "hadil@api.tn");
  await page.fill('input[name="motDePasse"]', "mauvais");
  await page.click('button[type="submit"]');
  await page.waitForSelector('[role="alert"]');
  assert.match(await page.locator('[role="alert"]').innerText(), /incorrect/i);
  await page.fill('input[name="motDePasse"]', "motdepasse123");
  await page.click('button[type="submit"]');
  await page.waitForURL(`${url}/`);
});

test("jeton invalide : déconnexion automatique (page de présentation ou connexion)", async () => {
  await page.evaluate(() => localStorage.setItem("carnet:token", "jeton.invalide.x"));
  await page.reload();
  await page.waitForURL(/\/(connexion|bienvenue)$/, { timeout: 10000 });
  assert.equal(await page.evaluate(() => localStorage.getItem("carnet:token")), null);
});

test("un second lecteur ne voit pas les données du premier", async () => {
  const autre = await nouvellePage(navigateur);
  await inscrire(autre, url, { nom: "Autre", email: "autre@api.tn" });
  await autre.waitForSelector("text=Votre carnet est vide");
  assert.equal((await autre.evaluate(() => localStorage.getItem("carnet:token"))) === token, false);
});

test("aucune erreur JavaScript inattendue", () => {
  assert.deepEqual(page.erreurs, []);
});
