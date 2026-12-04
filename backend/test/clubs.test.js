import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";

let api, alice, bob, club;
before(async () => {
  api = await demarrer();
  alice = await api.inscrire("Alice");
  bob = await api.inscrire("Bob");
});
after(() => api.arreter());

test("les clubs exigent un token", async () => {
  assert.equal((await api.req("GET", "/clubs")).status, 401);
  assert.equal((await api.req("POST", "/clubs", { body: { nom: "X club" } })).status, 401);
});

test("Alice crée un club : elle en est la créatrice et la première membre", async () => {
  const r = await api.req("POST", "/clubs", { token: alice.token, body: { nom: "Les Lecteurs du jeudi", description: "Classiques" } });
  assert.equal(r.status, 201);
  club = r.body;
  assert.equal(club.nbMembres, 1);
  assert.equal(club.joined, true);
  assert.equal(club.estCreateur, true);
  assert.equal(club.membres, undefined, "la liste des membres ne doit pas fuiter");
});

test("création invalide : nom manquant ou trop court -> 400", async () => {
  assert.equal((await api.req("POST", "/clubs", { token: alice.token, body: { description: "sans nom" } })).status, 400);
  assert.equal((await api.req("POST", "/clubs", { token: alice.token, body: { nom: "A" } })).status, 400);
});

test("Bob voit le club d'Alice, sans en être membre", async () => {
  const r = await api.req("GET", "/clubs", { token: bob.token });
  assert.equal(r.status, 200);
  const vu = r.body.find((c) => c._id === club._id);
  assert.ok(vu);
  assert.equal(vu.joined, false);
  assert.equal(vu.estCreateur, false);
  assert.equal(vu.nbMembres, 1);
});

test("Bob ne peut ni fixer le livre du mois ni planifier avant d'avoir rejoint (403)", async () => {
  const livre = await api.req("PUT", `/clubs/${club._id}/livre-du-mois`, { token: bob.token, body: { livreDuMois: "Dune" } });
  assert.equal(livre.status, 403);
  const reunion = await api.req("POST", `/clubs/${club._id}/reunions`, { token: bob.token, body: { date: "2030-01-15" } });
  assert.equal(reunion.status, 403);
});

test("Bob rejoint : 2 membres ; rejoindre deux fois ne duplique pas", async () => {
  const r1 = await api.req("POST", `/clubs/${club._id}/rejoindre`, { token: bob.token });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.joined, true);
  assert.equal(r1.body.nbMembres, 2);
  const r2 = await api.req("POST", `/clubs/${club._id}/rejoindre`, { token: bob.token });
  assert.equal(r2.body.nbMembres, 2);
  // Alice voit bien 2 membres
  assert.equal((await api.req("GET", `/clubs/${club._id}`, { token: alice.token })).body.nbMembres, 2);
});

test("livre du mois : Bob (membre) le définit, Alice le voit", async () => {
  const r = await api.req("PUT", `/clubs/${club._id}/livre-du-mois`, { token: bob.token, body: { livreDuMois: "Dune — Frank Herbert" } });
  assert.equal(r.status, 200);
  assert.equal((await api.req("GET", `/clubs/${club._id}`, { token: alice.token })).body.livreDuMois, "Dune — Frank Herbert");
});

test("calendrier : réunions ajoutées, triées par date ; date invalide -> 400", async () => {
  const tard = await api.req("POST", `/clubs/${club._id}/reunions`, { token: alice.token, body: { date: "2030-03-10", lieu: "Médiathèque", sujet: "Le soleil" } });
  assert.equal(tard.status, 201);
  const tot = await api.req("POST", `/clubs/${club._id}/reunions`, { token: bob.token, body: { date: "2030-02-01", sujet: "Intro" } });
  assert.equal(tot.status, 201);
  assert.deepEqual(tot.body.reunions.map((r) => r.date), ["2030-02-01", "2030-03-10"]);
  for (const date of ["", "demain", "2030-02-30", "2030-13-01", undefined]) {
    assert.equal((await api.req("POST", `/clubs/${club._id}/reunions`, { token: bob.token, body: { date } })).status, 400, `date ${date}`);
  }
});

test("supprimer une réunion : auteur ou créateur seulement", async () => {
  // Alice (créatrice) ajoute une réunion ; Bob (membre, pas auteur) ne peut pas la supprimer
  const ajout = await api.req("POST", `/clubs/${club._id}/reunions`, { token: alice.token, body: { date: "2031-01-01", sujet: "Alice" } });
  const reunionAlice = ajout.body.reunions.find((r) => r.sujet === "Alice");
  assert.equal((await api.req("DELETE", `/clubs/${club._id}/reunions/${reunionAlice._id}`, { token: bob.token })).status, 403);

  // La réunion de Bob peut être supprimée par Alice (créatrice du club)
  const club2 = (await api.req("GET", `/clubs/${club._id}`, { token: bob.token })).body;
  const reunionBob = club2.reunions.find((r) => r.sujet === "Intro");
  const del = await api.req("DELETE", `/clubs/${club._id}/reunions/${reunionBob._id}`, { token: alice.token });
  assert.equal(del.status, 200);
  assert.ok(!del.body.reunions.some((r) => r.sujet === "Intro"));

  // Réunion inexistante
  assert.equal((await api.req("DELETE", `/clubs/${club._id}/reunions/64b000000000000000000000`, { token: alice.token })).status, 404);
});

test("Bob quitte : 1 membre, il ne peut plus agir ; quitter deux fois est inoffensif", async () => {
  const r = await api.req("POST", `/clubs/${club._id}/quitter`, { token: bob.token });
  assert.equal(r.body.joined, false);
  assert.equal(r.body.nbMembres, 1);
  assert.equal((await api.req("POST", `/clubs/${club._id}/quitter`, { token: bob.token })).body.nbMembres, 1);
  assert.equal((await api.req("PUT", `/clubs/${club._id}/livre-du-mois`, { token: bob.token, body: { livreDuMois: "x" } })).status, 403);
});

test("modifier / supprimer le club : créateur uniquement", async () => {
  assert.equal((await api.req("PUT", `/clubs/${club._id}`, { token: bob.token, body: { nom: "Piraté" } })).status, 403);
  assert.equal((await api.req("DELETE", `/clubs/${club._id}`, { token: bob.token })).status, 403);
  const maj = await api.req("PUT", `/clubs/${club._id}`, { token: alice.token, body: { nom: "Jeudi lecture" } });
  assert.equal(maj.body.nom, "Jeudi lecture");
  assert.equal((await api.req("DELETE", `/clubs/${club._id}`, { token: alice.token })).status, 204);
  assert.equal((await api.req("GET", `/clubs/${club._id}`, { token: alice.token })).status, 404);
});

test("identifiant invalide -> 400, inconnu -> 404", async () => {
  assert.equal((await api.req("GET", "/clubs/pas-un-id", { token: alice.token })).status, 400);
  assert.equal((await api.req("POST", "/clubs/64b000000000000000000000/rejoindre", { token: alice.token })).status, 404);
});
