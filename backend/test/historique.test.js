import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";

let api, alice, bob;
before(async () => {
  api = await demarrer();
  alice = await api.inscrire("Alice");
  bob = await api.inscrire("Bob");
});
after(() => api.arreter());

const historique = (token, query = "") => api.req("GET", `/historique${query}`, { token }).then((r) => r.body);

test("l'inscription et la connexion sont journalisées", async () => {
  await api.req("POST", "/auth/login", { body: { email: alice.email, motDePasse: "motdepasse123" } });
  const h = await historique(alice.token);
  const actions = h.items.map((x) => x.action);
  assert.ok(actions.includes("inscription") && actions.includes("connexion"));
});

test("créer, modifier, supprimer un livre laisse trois traces avec le titre", async () => {
  const l = (await api.req("POST", "/livres", { token: alice.token, body: { titre: "Candide", auteur: "Voltaire", totalPages: 150 } })).body;
  await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { statut: "termine" } });
  await api.req("DELETE", `/livres/${l._id}`, { token: alice.token });
  const h = (await historique(alice.token, "?entite=livre")).items;
  assert.deepEqual(h.map((x) => x.action), ["suppression", "modification", "creation"], "le plus récent d'abord");
  assert.ok(h.every((x) => x.libelle === "Candide"));
  assert.match(h[1].detail, /a-lire → termine/);
});

test("citations, clubs et objectif sont journalisés aussi", async () => {
  const c = (await api.req("POST", "/citations", { token: alice.token, body: { texte: "Un texte" } })).body;
  await api.req("PUT", `/citations/${c._id}`, { token: alice.token, body: { favorite: true } });
  const club = (await api.req("POST", "/clubs", { token: alice.token, body: { nom: "Club test" } })).body;
  await api.req("POST", `/clubs/${club._id}/reunions`, { token: alice.token, body: { date: "2030-05-05" } });
  await api.req("PUT", "/objectif", { token: alice.token, body: { objectif: 20 } });
  const entites = new Set((await historique(alice.token, "?limit=100")).items.map((x) => x.entite));
  for (const e of ["citation", "club", "objectif"]) assert.ok(entites.has(e), e);
});

test("filtres par action et par entité, pagination", async () => {
  for (let i = 0; i < 5; i++) await api.req("POST", "/livres", { token: alice.token, body: { titre: `Livre ${i}`, auteur: "A", totalPages: 10 } });
  const creations = await historique(alice.token, "?action=creation&entite=livre");
  assert.ok(creations.items.length >= 5 && creations.items.every((x) => x.action === "creation" && x.entite === "livre"));

  const p1 = await historique(alice.token, "?limit=3&page=1");
  const p2 = await historique(alice.token, "?limit=3&page=2");
  assert.equal(p1.items.length, 3);
  assert.ok(p1.pages >= 2 && p1.total >= 6);
  assert.ok(!p1.items.some((a) => p2.items.some((b) => b._id === a._id)), "pages distinctes");
  // valeurs invalides ignorées, limite plafonnée
  assert.equal((await api.req("GET", "/historique?limit=9999&page=-4&entite=nimporte", { token: alice.token })).status, 200);
  assert.ok((await historique(alice.token, "?limit=9999")).items.length <= 100);
});

test("isolation : chacun ne voit que son historique", async () => {
  await api.req("POST", "/livres", { token: bob.token, body: { titre: "Livre de Bob", auteur: "B", totalPages: 10 } });
  const deBob = (await historique(bob.token, "?limit=100")).items;
  assert.ok(deBob.some((x) => x.libelle === "Livre de Bob"));
  const deAlice = (await historique(alice.token, "?limit=100")).items;
  assert.ok(!deAlice.some((x) => x.libelle === "Livre de Bob"));
});

test("supprimer une entrée (la sienne seulement), puis vider tout son historique", async () => {
  const [premiere] = (await historique(alice.token)).items;
  assert.equal((await api.req("DELETE", `/historique/${premiere._id}`, { token: bob.token })).status, 404, "pas celle d'un autre");
  assert.equal((await api.req("DELETE", `/historique/${premiere._id}`, { token: alice.token })).status, 204);
  const vide = await api.req("DELETE", "/historique", { token: alice.token });
  assert.ok(vide.body.supprimees > 0);
  assert.equal((await historique(alice.token)).total, 0);
  assert.ok((await historique(bob.token)).total > 0, "l'historique de Bob est intact");
});

test("un échec de validation ne laisse aucune trace", async () => {
  const avant = (await historique(bob.token)).total;
  assert.equal((await api.req("POST", "/livres", { token: bob.token, body: { auteur: "sans titre", totalPages: 5 } })).status, 400);
  assert.equal((await historique(bob.token)).total, avant);
});

test("l'historique exige un token", async () => {
  assert.equal((await api.req("GET", "/historique")).status, 401);
});
