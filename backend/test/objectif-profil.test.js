import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";

let api, alice, bob;
before(async () => {
  api = await demarrer();
  alice = await api.inscrire("Alice", "alice@test.fr");
  bob = await api.inscrire("Bob", "bob@test.fr");
});
after(() => api.arreter());

test("objectif : valeurs par défaut, modification partielle, persistance, remise à zéro", async () => {
  const defaut = await api.req("GET", "/objectif", { token: alice.token });
  assert.deepEqual(defaut.body, { objectif: 12, rappelActif: false, rappelHeure: "20:00" });

  const maj = await api.req("PUT", "/objectif", { token: alice.token, body: { objectif: 30 } });
  assert.deepEqual(maj.body, { objectif: 30, rappelActif: false, rappelHeure: "20:00" });
  const rappel = await api.req("PUT", "/objectif", { token: alice.token, body: { rappelActif: true, rappelHeure: "07:45" } });
  assert.deepEqual(rappel.body, { objectif: 30, rappelActif: true, rappelHeure: "07:45" }, "l'objectif n'est pas écrasé");
  assert.deepEqual((await api.req("GET", "/objectif", { token: alice.token })).body, rappel.body);

  assert.deepEqual((await api.req("GET", "/objectif", { token: bob.token })).body, defaut.body, "propre à chaque lecteur");

  assert.deepEqual((await api.req("DELETE", "/objectif", { token: alice.token })).body, defaut.body);
  assert.deepEqual((await api.req("GET", "/objectif", { token: alice.token })).body, defaut.body);
});

test("objectif : validations", async () => {
  for (const corps of [{ objectif: -1 }, { objectif: 400 }, { rappelHeure: "25:00" }, { rappelHeure: "8h" }]) {
    assert.equal((await api.req("PUT", "/objectif", { token: alice.token, body: corps })).status, 400, JSON.stringify(corps));
  }
  assert.equal((await api.req("GET", "/objectif")).status, 401);
});

test("profil : modifier son nom ; changer de mot de passe exige l'ancien", async () => {
  const nom = await api.req("PUT", "/auth/me", { token: alice.token, body: { nom: "Alice B." } });
  assert.equal(nom.body.user.nom, "Alice B.");
  assert.equal((await api.req("PUT", "/auth/me", { token: alice.token, body: { nom: "" } })).status, 400);

  const sans = await api.req("PUT", "/auth/me", { token: alice.token, body: { motDePasse: "nouveaumdp123" } });
  assert.equal(sans.status, 401);
  const faux = await api.req("PUT", "/auth/me", { token: alice.token, body: { motDePasse: "nouveaumdp123", ancienMotDePasse: "faux" } });
  assert.equal(faux.status, 401);
  const court = await api.req("PUT", "/auth/me", { token: alice.token, body: { motDePasse: "abc", ancienMotDePasse: "motdepasse123" } });
  assert.equal(court.status, 400);
  const ok = await api.req("PUT", "/auth/me", { token: alice.token, body: { motDePasse: "nouveaumdp123", ancienMotDePasse: "motdepasse123" } });
  assert.equal(ok.status, 200);
  assert.equal((await api.req("POST", "/auth/login", { body: { email: "alice@test.fr", motDePasse: "motdepasse123" } })).status, 401);
  assert.equal((await api.req("POST", "/auth/login", { body: { email: "alice@test.fr", motDePasse: "nouveaumdp123" } })).status, 200);
});

test("profil : on ne peut pas se donner le rôle admin ni changer son e-mail via /auth/me", async () => {
  const r = await api.req("PUT", "/auth/me", { token: bob.token, body: { role: "admin", email: "autre@test.fr" } });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.role, "user");
  assert.equal(r.body.user.email, "bob@test.fr");
});

test("supprimer son compte : mot de passe exigé, toutes les données disparaissent", async () => {
  await api.req("POST", "/livres", { token: bob.token, body: { titre: "L", auteur: "A", totalPages: 5 } });
  await api.req("POST", "/citations", { token: bob.token, body: { texte: "t", partagee: true } });
  assert.equal((await api.req("DELETE", "/auth/me", { token: bob.token, body: { motDePasse: "faux" } })).status, 401);
  assert.equal((await api.req("DELETE", "/auth/me", { token: bob.token })).status, 401);
  assert.equal((await api.req("DELETE", "/auth/me", { token: bob.token, body: { motDePasse: "motdepasse123" } })).status, 204);

  assert.equal((await api.req("GET", "/auth/me", { token: bob.token })).status, 401, "le compte n'existe plus");
  assert.equal((await api.req("POST", "/auth/login", { body: { email: "bob@test.fr", motDePasse: "motdepasse123" } })).status, 401);
  const { default: Livre } = await import("../src/models/Livre.js");
  const { default: Citation } = await import("../src/models/Citation.js");
  const { default: Historique } = await import("../src/models/Historique.js");
  assert.equal(await Livre.countDocuments({ owner: bob.user.id }), 0);
  assert.equal(await Citation.countDocuments({ owner: bob.user.id }), 0);
  assert.equal(await Historique.countDocuments({ user: bob.user.id }), 0);
  assert.equal((await api.req("GET", "/citations/communaute")).body.length, 0);
});

test("le dernier administrateur ne peut pas supprimer son compte", async () => {
  const admin = await api.creerAdmin("Unique");
  assert.equal((await api.req("DELETE", "/auth/me", { token: admin.token, body: { motDePasse: "motdepasse123" } })).status, 409);
});

test("citation : lecture d'une citation par id, uniquement la sienne", async () => {
  const c = (await api.req("POST", "/citations", { token: alice.token, body: { texte: "Lisible" } })).body;
  assert.equal((await api.req("GET", `/citations/${c._id}`, { token: alice.token })).body.texte, "Lisible");
  const autre = await api.inscrire("Autre");
  assert.equal((await api.req("GET", `/citations/${c._id}`, { token: autre.token })).status, 404);
  assert.equal((await api.req("GET", "/citations/pas-un-id", { token: alice.token })).status, 400);
});
