import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";
import { completerRoles } from "../src/services/comptes.js";

let api, admin, alice, bob;
before(async () => {
  api = await demarrer();
  admin = await api.creerAdmin("Root");
  alice = await api.inscrire("Alice", "alice@test.fr");
  bob = await api.inscrire("Bob", "bob@test.fr");
});
after(() => api.arreter());

test("l'inscription crée toujours un lecteur, même si le corps demande « admin »", async () => {
  const r = await api.req("POST", "/auth/register", { body: { nom: "Pirate", email: "pirate@test.fr", motDePasse: "motdepasse123", role: "admin" } });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, "user");
  assert.equal((await api.req("GET", "/admin/stats", { token: r.body.token })).status, 403);
});

test("le rôle est renvoyé par login et /auth/me", async () => {
  assert.equal(admin.user.role, "admin");
  assert.equal((await api.req("GET", "/auth/me", { token: alice.token })).body.user.role, "user");
  assert.equal((await api.req("GET", "/auth/me", { token: admin.token })).body.user.role, "admin");
});

test("un lecteur reçoit 403 sur toutes les routes admin, sans token 401", async () => {
  const routes = [["GET", "/admin/stats"], ["GET", "/admin/utilisateurs"], ["POST", "/admin/utilisateurs"], ["GET", "/admin/historique"], ["GET", "/admin/citations"], ["GET", "/admin/clubs"], ["DELETE", "/admin/utilisateurs/64b000000000000000000000"]];
  for (const [m, p] of routes) {
    assert.equal((await api.req(m, p, { token: alice.token, body: m === "POST" ? {} : undefined })).status, 403, `${m} ${p}`);
    assert.equal((await api.req(m, p, { body: m === "POST" ? {} : undefined })).status, 401, `${m} ${p} sans token`);
  }
});

test("un jeton valide d'un compte supprimé est refusé (401)", async () => {
  const fantome = await api.inscrire("Fantôme");
  assert.equal((await api.req("DELETE", `/admin/utilisateurs/${fantome.user.id}`, { token: admin.token })).status, 204);
  assert.equal((await api.req("GET", "/livres", { token: fantome.token })).status, 401);
});

test("stats : totaux, répartition, 7 jours d'inscriptions et d'activité", async () => {
  await api.req("POST", "/livres", { token: alice.token, body: { titre: "Dune", auteur: "FH", genre: "Science-fiction", totalPages: 100, statut: "termine" } });
  await api.req("POST", "/citations", { token: alice.token, body: { texte: "Une citation", partagee: true } });
  await api.req("POST", "/clubs", { token: bob.token, body: { nom: "Club Bob" } });
  const r = await api.req("GET", "/admin/stats", { token: admin.token });
  assert.equal(r.status, 200);
  const s = r.body;
  assert.ok(s.utilisateurs.total >= 3 && s.utilisateurs.admins === 1);
  assert.equal(s.livres.total, 1);
  assert.equal(s.livres.parStatut.termine, 1);
  assert.equal(s.livres.pagesLues, 100);
  assert.deepEqual([s.citations.total, s.citations.partagees], [1, 1]);
  assert.equal(s.clubs.total, 1);
  assert.equal(s.inscriptions.length, 7);
  assert.ok(s.inscriptions.at(-1).n >= 3, "les inscriptions du jour sont comptées");
  assert.ok(s.activite.at(-1).n >= 5);
  assert.equal(s.topLecteurs[0].nom, "Alice");
  assert.ok(s.recents.length > 0 && s.recents[0].user.nom);
});

test("CRUD utilisateurs : créer, lire, modifier, lister avec compteurs, rechercher", async () => {
  const cree = await api.req("POST", "/admin/utilisateurs", { token: admin.token, body: { nom: "Nadia", email: "nadia@test.fr", motDePasse: "motdepasse123", role: "user" } });
  assert.equal(cree.status, 201);
  assert.equal(cree.body.password, undefined);
  // le compte créé peut se connecter
  assert.equal((await api.req("POST", "/auth/login", { body: { email: "nadia@test.fr", motDePasse: "motdepasse123" } })).status, 200);
  // validations
  assert.equal((await api.req("POST", "/admin/utilisateurs", { token: admin.token, body: { nom: "N", email: "nadia@test.fr", motDePasse: "motdepasse123" } })).status, 409);
  assert.equal((await api.req("POST", "/admin/utilisateurs", { token: admin.token, body: { nom: "Zed", email: "zed@test.fr", motDePasse: "court" } })).status, 400);
  assert.equal((await api.req("POST", "/admin/utilisateurs", { token: admin.token, body: { nom: "Zed", email: "zed@test.fr", motDePasse: "motdepasse123", role: "dieu" } })).status, 400);

  const lu = await api.req("GET", `/admin/utilisateurs/${cree.body.id}`, { token: admin.token });
  assert.equal(lu.body.nom, "Nadia");

  const maj = await api.req("PUT", `/admin/utilisateurs/${cree.body.id}`, { token: admin.token, body: { nom: "Nadia B.", motDePasse: "nouveaumdp123" } });
  assert.equal(maj.body.nom, "Nadia B.");
  assert.equal((await api.req("POST", "/auth/login", { body: { email: "nadia@test.fr", motDePasse: "nouveaumdp123" } })).status, 200);

  const liste = await api.req("GET", "/admin/utilisateurs", { token: admin.token });
  const alicePourAdmin = liste.body.find((u) => u.email === "alice@test.fr");
  assert.deepEqual([alicePourAdmin.nbLivres, alicePourAdmin.nbCitations], [1, 1]);
  assert.ok(liste.body.every((u) => u.password === undefined));
  const recherche = await api.req("GET", "/admin/utilisateurs?q=nadia", { token: admin.token });
  assert.deepEqual(recherche.body.map((u) => u.email), ["nadia@test.fr"]);
  assert.equal((await api.req("GET", "/admin/utilisateurs?q=.*", { token: admin.token })).body.length, 0, "la recherche n'interprète pas les regex");

  assert.equal((await api.req("GET", "/admin/utilisateurs/pas-un-id", { token: admin.token })).status, 400);
  assert.equal((await api.req("GET", "/admin/utilisateurs/64b000000000000000000000", { token: admin.token })).status, 404);
});

test("changer de rôle : promotion OK ; soi-même et dernier administrateur protégés", async () => {
  const promu = await api.req("PUT", `/admin/utilisateurs/${bob.user.id}`, { token: admin.token, body: { role: "admin" } });
  assert.equal(promu.body.role, "admin");
  assert.equal((await api.req("GET", "/admin/stats", { token: bob.token })).status, 200, "droits effectifs immédiatement");
  assert.equal((await api.req("PUT", `/admin/utilisateurs/${admin.user.id}`, { token: admin.token, body: { role: "user" } })).status, 409, "pas de rétrogradation de soi-même");
  assert.equal((await api.req("DELETE", `/admin/utilisateurs/${admin.user.id}`, { token: admin.token })).status, 409, "pas de suppression de soi-même");

  // Bob (admin) rétrograde Root, puis ne peut plus rétrograder le dernier admin (lui-même → refusé)
  assert.equal((await api.req("PUT", `/admin/utilisateurs/${admin.user.id}`, { token: bob.token, body: { role: "user" } })).status, 200);
  assert.equal((await api.req("GET", "/admin/stats", { token: admin.token })).status, 403, "rôle retiré immédiatement");
  // Root n'est plus admin : Bob est le dernier, il ne peut pas se supprimer via son profil
  assert.equal((await api.req("DELETE", "/auth/me", { token: bob.token, body: { motDePasse: "motdepasse123" } })).status, 409);
  // On remet Root administrateur pour la suite
  await api.req("PUT", `/admin/utilisateurs/${admin.user.id}`, { token: bob.token, body: { role: "admin" } });
  await api.req("PUT", `/admin/utilisateurs/${bob.user.id}`, { token: admin.token, body: { role: "user" } });
});

test("supprimer un utilisateur efface ses données et le retire des clubs ; un club passe à un autre membre", async () => {
  const eve = await api.inscrire("Eve", "eve@test.fr");
  const fred = await api.inscrire("Fred", "fred@test.fr");
  await api.req("POST", "/livres", { token: eve.token, body: { titre: "L", auteur: "A", totalPages: 10 } });
  const club = (await api.req("POST", "/clubs", { token: eve.token, body: { nom: "Club d'Eve" } })).body;
  await api.req("POST", `/clubs/${club._id}/rejoindre`, { token: fred.token });
  const solo = (await api.req("POST", "/clubs", { token: eve.token, body: { nom: "Club solo d'Eve" } })).body;

  assert.equal((await api.req("DELETE", `/admin/utilisateurs/${eve.user.id}`, { token: admin.token })).status, 204);
  assert.equal((await api.req("GET", `/admin/utilisateurs/${eve.user.id}`, { token: admin.token })).status, 404);
  const apres = await api.req("GET", `/clubs/${club._id}`, { token: fred.token });
  assert.equal(apres.status, 200);
  assert.equal(apres.body.estCreateur, true, "Fred hérite du club");
  assert.equal(apres.body.nbMembres, 1);
  assert.equal((await api.req("GET", `/clubs/${solo._id}`, { token: fred.token })).status, 404, "club sans autre membre supprimé");
  const { default: Livre } = await import("../src/models/Livre.js");
  assert.equal(await Livre.countDocuments({ owner: eve.user.id }), 0);
});

test("modération : l'admin voit les citations partagées avec leur auteur et peut supprimer citations et clubs", async () => {
  const c = (await api.req("POST", "/citations", { token: alice.token, body: { texte: "Contenu à modérer", partagee: true } })).body;
  await api.req("POST", "/citations", { token: alice.token, body: { texte: "Privée", partagee: false } });
  const liste = (await api.req("GET", "/admin/citations", { token: admin.token })).body;
  const vue = liste.find((x) => x._id === c._id);
  assert.equal(vue.owner.nom, "Alice");
  assert.ok(!liste.some((x) => x.texte === "Privée"), "les citations privées restent privées");
  assert.equal((await api.req("DELETE", `/admin/citations/${c._id}`, { token: admin.token })).status, 204);
  assert.equal((await api.req("DELETE", `/admin/citations/${c._id}`, { token: admin.token })).status, 404);

  const club = (await api.req("POST", "/clubs", { token: alice.token, body: { nom: "Club à modérer" } })).body;
  const clubs = (await api.req("GET", "/admin/clubs", { token: admin.token })).body;
  assert.equal(clubs.find((x) => x._id === club._id).createur.nom, "Alice");
  assert.equal((await api.req("DELETE", `/admin/clubs/${club._id}`, { token: admin.token })).status, 204);
  assert.equal((await api.req("GET", `/clubs/${club._id}`, { token: alice.token })).status, 404);
});

test("journal global : filtrable par utilisateur, action et entité, avec le nom de l'auteur", async () => {
  const tout = await api.req("GET", "/admin/historique?limit=100", { token: admin.token });
  assert.equal(tout.status, 200);
  assert.ok(tout.body.items.every((h) => h.user?.nom));
  const deAlice = await api.req("GET", `/admin/historique?user=${alice.user.id}&limit=100`, { token: admin.token });
  assert.ok(deAlice.body.items.length > 0 && deAlice.body.items.every((h) => h.user._id === alice.user.id));
  const suppr = await api.req("GET", "/admin/historique?action=suppression&entite=compte", { token: admin.token });
  assert.ok(suppr.body.items.length >= 1 && suppr.body.items.every((h) => h.action === "suppression" && h.entite === "compte"));
  assert.ok(suppr.body.items.some((h) => /supprimé par un administrateur/.test(h.detail)), "la suppression est tracée au nom de l'admin");
});

test("migration : un compte ancien sans champ « role » reçoit « user » ; les admins ne sont pas touchés", async () => {
  const { default: User } = await import("../src/models/User.js");
  // insertion brute, comme un compte créé avant l'ajout des rôles
  await User.collection.insertOne({ nom: "Ancien", email: "ancien@test.fr", password: "x" });
  assert.equal((await User.collection.findOne({ email: "ancien@test.fr" })).role, undefined);
  assert.equal(await completerRoles(), 1);
  assert.equal((await User.collection.findOne({ email: "ancien@test.fr" })).role, "user");
  assert.equal(await completerRoles(), 0, "idempotent");
  assert.equal((await User.findOne({ email: admin.email })).role, "admin");
});
