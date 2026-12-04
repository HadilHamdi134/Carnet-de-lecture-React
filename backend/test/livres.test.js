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

const creer = (token, extra = {}) =>
  api.req("POST", "/livres", { token, body: { titre: "Dune", auteur: "Frank Herbert", genre: "Science-fiction", totalPages: 400, ...extra } });

test("création : statut « à lire » par défaut, 0 page lue, note 0", async () => {
  const r = await creer(alice.token);
  assert.equal(r.status, 201);
  assert.equal(r.body.statut, "a-lire");
  assert.equal(r.body.pagesLues, 0);
  assert.equal(r.body.note, 0);
  assert.equal(r.body.dateFin, undefined);
});

test("validation : titre, auteur, totalPages obligatoires ; note 0-5 ; statut connu", async () => {
  for (const [nom, corps] of [
    ["sans titre", { titre: undefined }],
    ["sans auteur", { auteur: undefined }],
    ["sans pages", { totalPages: undefined }],
    ["0 page", { totalPages: 0 }],
    ["note 9", { note: 9 }],
    ["statut inconnu", { statut: "perdu" }],
  ]) {
    assert.equal((await creer(alice.token, corps)).status, 400, nom);
  }
});

test("pages lues ⇒ « en cours » ; total atteint ⇒ « terminé » avec date de fin", async () => {
  const l = (await creer(alice.token)).body;
  const enCours = await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { pagesLues: 120 } });
  assert.equal(enCours.body.statut, "en-cours");
  assert.equal(enCours.body.pagesLues, 120);

  const fini = await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { pagesLues: 400 } });
  assert.equal(fini.body.statut, "termine");
  assert.ok(fini.body.dateFin);
});

test("« terminé » force toutes les pages ; pages au-delà du total ramenées au total ; négatives à 0", async () => {
  const l = (await creer(alice.token, { totalPages: 200 })).body;
  const t = await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { statut: "termine", note: 4 } });
  assert.equal(t.body.pagesLues, 200);
  assert.equal(t.body.note, 4);

  const l2 = (await creer(alice.token, { totalPages: 200 })).body;
  assert.equal((await api.req("PUT", `/livres/${l2._id}`, { token: alice.token, body: { pagesLues: 9999 } })).body.pagesLues, 200);
  const l3 = (await creer(alice.token, { totalPages: 200 })).body;
  assert.equal((await api.req("PUT", `/livres/${l3._id}`, { token: alice.token, body: { pagesLues: -5 } })).body.pagesLues, 0);
});

test("repasser un livre terminé en cours efface la date de fin ; la date de fin d'origine est conservée sinon", async () => {
  const l = (await creer(alice.token)).body;
  const t1 = (await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { statut: "termine" } })).body;
  const t2 = (await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { note: 3 } })).body;
  assert.equal(t2.dateFin, t1.dateFin);
  const retour = (await api.req("PUT", `/livres/${l._id}`, { token: alice.token, body: { statut: "en-cours", pagesLues: 50 } })).body;
  assert.equal(retour.statut, "en-cours");
  assert.equal(retour.dateFin, undefined);
});

test("liste : seulement mes livres, filtre par statut", async () => {
  const b = (await creer(bob.token, { titre: "Livre de Bob" })).body;
  const mesLivres = (await api.req("GET", "/livres", { token: alice.token })).body;
  assert.ok(mesLivres.length >= 4);
  assert.ok(!mesLivres.some((x) => x._id === b._id), "Alice ne voit pas le livre de Bob");
  const termines = (await api.req("GET", "/livres?statut=termine", { token: alice.token })).body;
  assert.ok(termines.length >= 1 && termines.every((x) => x.statut === "termine"));
});

test("isolation : Bob ne peut ni lire, ni modifier, ni supprimer un livre d'Alice (404)", async () => {
  const l = (await creer(alice.token, { titre: "Secret d'Alice" })).body;
  assert.equal((await api.req("GET", `/livres/${l._id}`, { token: bob.token })).status, 404);
  assert.equal((await api.req("PUT", `/livres/${l._id}`, { token: bob.token, body: { titre: "Piraté" } })).status, 404);
  assert.equal((await api.req("DELETE", `/livres/${l._id}`, { token: bob.token })).status, 404);
  assert.equal((await api.req("GET", `/livres/${l._id}`, { token: alice.token })).body.titre, "Secret d'Alice");
});

test("pas de mass assignment : owner, _id et champs inconnus sont ignorés", async () => {
  const r = await creer(alice.token, { owner: bob.user.id, _id: "64b000000000000000000001", admin: true });
  assert.equal(r.status, 201);
  assert.notEqual(r.body._id, "64b000000000000000000001");
  assert.equal(r.body.admin, undefined);
  assert.equal((await api.req("GET", `/livres/${r.body._id}`, { token: alice.token })).status, 200, "reste à Alice");
  assert.equal((await api.req("GET", `/livres/${r.body._id}`, { token: bob.token })).status, 404);
});

test("suppression : les citations liées restent mais ne pointent plus vers le livre", async () => {
  const l = (await creer(alice.token, { titre: "À supprimer" })).body;
  const c = (await api.req("POST", "/citations", { token: alice.token, body: { texte: "Une phrase", livre: l._id } })).body;
  assert.equal(c.livre, l._id);
  assert.equal((await api.req("DELETE", `/livres/${l._id}`, { token: alice.token })).status, 204);
  const liste = (await api.req("GET", "/citations", { token: alice.token })).body;
  assert.equal(liste.find((x) => x._id === c._id).livre, null);
});

test("identifiant mal formé -> 400, inconnu -> 404", async () => {
  assert.equal((await api.req("GET", "/livres/abc", { token: alice.token })).status, 400);
  assert.equal((await api.req("GET", "/livres/64b000000000000000000000", { token: alice.token })).status, 404);
});
