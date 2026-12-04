import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";
import { DEMO, peupler } from "../src/seed.js";

let api;
before(async () => (api = await demarrer()));
after(() => api.arreter());

test("le seed crée un compte de démo utilisable avec ses livres, citations et clubs", async () => {
  const r = await peupler();
  assert.equal(r.livres, 14);

  const login = await api.req("POST", "/auth/login", { body: { email: DEMO.email, motDePasse: DEMO.motDePasse } });
  assert.equal(login.status, 200);
  const { token } = login.body;

  const livres = await api.req("GET", "/livres", { token });
  assert.equal(livres.body.length, 14);
  assert.equal(livres.body.filter((l) => l.statut === "termine").length, 11);
  assert.ok(livres.body.filter((l) => l.statut === "termine").every((l) => l.dateFin && l.pagesLues === l.totalPages));

  const citations = await api.req("GET", "/citations", { token });
  assert.equal(citations.body.length, 4);
  const dune = livres.body.find((l) => l.titre === "Dune");
  assert.ok(citations.body.some((c) => c.livre === dune._id), "une citation est liée à Dune");

  const communaute = await api.req("GET", "/citations/communaute");
  assert.ok(communaute.body.length >= 7); // 2 de la démo + 5 lecteurs

  const clubs = await api.req("GET", "/clubs", { token });
  assert.equal(clubs.body.length, 2);
  assert.ok(clubs.body.every((c) => !c.joined && c.nbMembres >= 2 && c.reunions.length === 1));
});

test("relancer le seed ne crée pas de doublons et épargne les autres comptes", async () => {
  const autre = await api.inscrire("Vrai lecteur");
  await api.req("POST", "/livres", { token: autre.token, body: { titre: "À moi", auteur: "Moi", totalPages: 10 } });
  await peupler();
  await peupler();

  const login = await api.req("POST", "/auth/login", { body: { email: DEMO.email, motDePasse: DEMO.motDePasse } });
  assert.equal((await api.req("GET", "/livres", { token: login.body.token })).body.length, 14);
  assert.equal((await api.req("GET", "/clubs", { token: login.body.token })).body.length, 2);
  assert.equal((await api.req("GET", "/livres", { token: autre.token })).body.length, 1, "les données des autres comptes sont intactes");
});

test("un utilisateur de démo peut rejoindre un club créé par le seed", async () => {
  const login = await api.req("POST", "/auth/login", { body: { email: DEMO.email, motDePasse: DEMO.motDePasse } });
  const [club] = (await api.req("GET", "/clubs", { token: login.body.token })).body;
  const avant = club.nbMembres;
  const r = await api.req("POST", `/clubs/${club._id}/rejoindre`, { token: login.body.token });
  assert.equal(r.body.nbMembres, avant + 1);
  await peupler(); // le seed recrée la démo : l'ancien token ne correspond plus à aucun compte
  assert.equal((await api.req("GET", "/clubs", { token: login.body.token })).status, 401);
  const nouveau = await api.req("POST", "/auth/login", { body: { email: DEMO.email, motDePasse: DEMO.motDePasse } });
  const apres = (await api.req("GET", "/clubs", { token: nouveau.body.token })).body;
  assert.ok(apres.every((c) => !c.joined));
});
