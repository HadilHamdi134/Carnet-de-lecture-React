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

const creer = (token, corps) => api.req("POST", "/citations", { token, body: corps });

test("création : valeurs par défaut (thème « Autre », non partagée, non favorite)", async () => {
  const r = await creer(alice.token, { texte: "Il faut imaginer Sisyphe heureux.", auteur: "Camus" });
  assert.equal(r.status, 201);
  assert.equal(r.body.theme, "Autre");
  assert.equal(r.body.partagee, false);
  assert.equal(r.body.favorite, false);
});

test("validation : texte obligatoire, 600 caractères maximum", async () => {
  assert.equal((await creer(alice.token, { auteur: "X" })).status, 400);
  assert.equal((await creer(alice.token, { texte: "   " })).status, 400);
  assert.equal((await creer(alice.token, { texte: "a".repeat(601) })).status, 400);
  assert.equal((await creer(alice.token, { texte: "a".repeat(600) })).status, 201);
});

test("liste : seulement mes citations, filtre par thème", async () => {
  await creer(alice.token, { texte: "Courage !", theme: "Courage" });
  await creer(bob.token, { texte: "Citation de Bob", theme: "Courage" });
  const toutes = (await api.req("GET", "/citations", { token: alice.token })).body;
  assert.ok(!toutes.some((c) => c.texte === "Citation de Bob"));
  const courage = (await api.req("GET", "/citations?theme=Courage", { token: alice.token })).body;
  assert.ok(courage.length >= 1 && courage.every((c) => c.theme === "Courage"));
});

test("partage : la communauté ne voit que les citations partagées, sans identité", async () => {
  await creer(alice.token, { texte: "Privée d'Alice", partagee: false });
  const pub = (await creer(alice.token, { texte: "Publique d'Alice", partagee: true })).body;
  const r = await api.req("GET", "/citations/communaute"); // sans token
  assert.equal(r.status, 200);
  assert.ok(r.body.some((c) => c.texte === "Publique d'Alice"));
  assert.ok(!r.body.some((c) => c.texte === "Privée d'Alice"));
  assert.ok(r.body.every((c) => c.owner === undefined && c.partagee === undefined), "aucun champ d'identité");

  // Ne plus partager la retire de la communauté
  await api.req("PUT", `/citations/${pub._id}`, { token: alice.token, body: { partagee: false } });
  const apres = (await api.req("GET", "/citations/communaute")).body;
  assert.ok(!apres.some((c) => c.texte === "Publique d'Alice"));
});

test("modification : favorite, thème ; owner ignoré", async () => {
  const c = (await creer(alice.token, { texte: "À modifier" })).body;
  const r = await api.req("PUT", `/citations/${c._id}`, { token: alice.token, body: { favorite: true, theme: "Amour", owner: bob.user.id } });
  assert.equal(r.body.favorite, true);
  assert.equal(r.body.theme, "Amour");
  assert.equal(r.body.owner, alice.user.id);
  // validation à la modification aussi
  assert.equal((await api.req("PUT", `/citations/${c._id}`, { token: alice.token, body: { texte: "" } })).status, 400);
});

test("isolation : Bob ne peut ni modifier ni supprimer la citation d'Alice (404)", async () => {
  const c = (await creer(alice.token, { texte: "À Alice" })).body;
  assert.equal((await api.req("PUT", `/citations/${c._id}`, { token: bob.token, body: { texte: "Piraté" } })).status, 404);
  assert.equal((await api.req("DELETE", `/citations/${c._id}`, { token: bob.token })).status, 404);
  assert.equal((await api.req("DELETE", `/citations/${c._id}`, { token: alice.token })).status, 204);
});

test("les routes privées exigent un token ; /communaute n'en exige pas", async () => {
  assert.equal((await api.req("GET", "/citations")).status, 401);
  assert.equal((await api.req("POST", "/citations", { body: { texte: "x" } })).status, 401);
  assert.equal((await api.req("GET", "/citations/communaute")).status, 200);
});

test("liaison à un livre : seulement un livre à soi (404 sinon)", async () => {
  const livre = (await api.req("POST", "/livres", { token: alice.token, body: { titre: "Dune", auteur: "Herbert", totalPages: 600 } })).body;
  assert.equal((await creer(alice.token, { texte: "Mon livre", livre: livre._id })).status, 201);
  assert.equal((await creer(bob.token, { texte: "Pas mon livre", livre: livre._id })).status, 404);
  const c = (await creer(bob.token, { texte: "Sans livre", livre: null })).body;
  assert.equal((await api.req("PUT", `/citations/${c._id}`, { token: bob.token, body: { livre: livre._id } })).status, 404);
});
