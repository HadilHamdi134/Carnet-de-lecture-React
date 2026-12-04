// Deux lecteurs, deux navigateurs isolés : le club créé par Alice est visible et rejoignable par Bob.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrerApi } from "../lib/stack.mjs";
import { inscrire, lancerNavigateur, nouvellePage } from "../lib/navigateur.mjs";

let stack, navigateur, alice, bob;
const carte = (page, nom) => page.locator("article.club", { has: page.locator(`h2:has-text("${nom}")`) });
const demain = () => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
};

before(async () => {
  stack = await demarrerApi();
  navigateur = await lancerNavigateur();
  alice = await nouvellePage(navigateur);
  bob = await nouvellePage(navigateur);
  await inscrire(alice, stack.url, { nom: "Alice", email: "alice@clubs.tn" });
  await inscrire(bob, stack.url, { nom: "Bob", email: "bob@clubs.tn" });
});
after(async () => {
  await navigateur?.close();
  await stack?.arreter();
});

test("Alice crée un club avec livre du mois et réunion", async () => {
  await alice.goto(`${stack.url}/clubs`);
  await alice.fill('input[name="nom"]', "Club Dune");
  await alice.fill('input[name="description"]', "Les fans de SF");
  await alice.click('button:has-text("Créer le club")');
  const c = carte(alice, "Club Dune");
  await c.waitFor();
  assert.match(await c.innerText(), /1 membre/);
  assert.equal(await c.locator('button:has-text("Supprimer le club")').count(), 1);

  await c.locator('input[aria-label="Livre du mois"]').fill("Dune — Frank Herbert");
  await c.locator('input[aria-label="Livre du mois"]').blur();
  await c.locator('input[aria-label="Lieu"]').fill("Salle 3");
  await c.locator('input[aria-label="Sujet"]').fill("Épice et sable");
  await c.locator('input[aria-label="Date de la réunion"]').fill(demain());
  await c.locator('button:has-text("+ Réunion")').click();
  await c.locator("text=Épice et sable").waitFor();
});

test("Bob voit le club d'Alice (rien n'est partagé via son navigateur) et le rejoint", async () => {
  await bob.goto(`${stack.url}/clubs`);
  const c = carte(bob, "Club Dune");
  await c.waitFor();
  const texte = await c.innerText();
  assert.match(texte, /1 membre/);
  assert.match(texte, /Dune — Frank Herbert/);
  assert.match(texte, /Épice et sable/);
  assert.equal(await c.locator('button:has-text("Supprimer le club")').count(), 0, "Bob n'est pas le créateur");

  await c.locator('button:has-text("Rejoindre")').click();
  await carte(bob, "Club Dune").locator("text=2 membres").waitFor();
  assert.equal(await bob.locator("h2:has-text('Mes clubs (1)')").count(), 1);

  await bob.reload();
  await carte(bob, "Club Dune").locator("text=2 membres").waitFor(); // persisté côté serveur
});

test("Alice voit Bob arriver, Bob change le livre du mois, le badge « Esprit de club » se débloque", async () => {
  await alice.goto(`${stack.url}/clubs`);
  await carte(alice, "Club Dune").locator("text=2 membres").waitFor();

  const champ = carte(bob, "Club Dune").locator('input[aria-label="Livre du mois"]');
  await champ.fill("L'Étranger — Albert Camus");
  await champ.blur();
  await bob.waitForTimeout(400);
  await alice.reload();
  await alice.waitForSelector("article.club");
  assert.equal(await carte(alice, "Club Dune").locator('input[aria-label="Livre du mois"]').inputValue(), "L'Étranger — Albert Camus");

  await bob.goto(`${stack.url}/defi`);
  await bob.waitForSelector(".badge");
  assert.equal(await bob.locator('.badge.unlocked:has-text("Esprit de club")').count(), 1);
});

test("Bob quitte le club, Alice le supprime : il disparaît pour Bob", async () => {
  await bob.goto(`${stack.url}/clubs`);
  await carte(bob, "Club Dune").locator('button:has-text("Quitter le club")').click();
  await carte(bob, "Club Dune").locator("text=1 membre").waitFor();

  await alice.goto(`${stack.url}/clubs`);
  alice.once("dialog", (d) => d.accept());
  await carte(alice, "Club Dune").locator('button:has-text("Supprimer le club")').click();
  await alice.waitForFunction(() => !document.body.innerText.includes("Club Dune"));

  await bob.reload();
  await bob.waitForSelector("h1");
  assert.equal(await bob.locator("text=Club Dune").count(), 0);
  assert.deepEqual([...alice.erreurs, ...bob.erreurs], []);
});
