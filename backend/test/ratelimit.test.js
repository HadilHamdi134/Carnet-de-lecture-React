// Fichier séparé : node:test lance chaque fichier dans son propre processus,
// donc la limite basse définie ici n'affecte pas les autres tests.
process.env.AUTH_RATE_MAX = "3";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";

let api;
before(async () => (api = await demarrer()));
after(() => api.arreter());

test("login : la 4e tentative dans la fenêtre est refusée (429)", async () => {
  const essai = () => api.req("POST", "/auth/login", { body: { email: "x@test.fr", motDePasse: "mauvais-mdp" } });
  for (let i = 0; i < 3; i++) assert.equal((await essai()).status, 401);
  const bloque = await essai();
  assert.equal(bloque.status, 429);
  assert.match(bloque.body.message, /Trop de tentatives/);
});

test("register est limité aussi, mais pas les autres routes", async () => {
  // chaque route a son propre compteur (login est déjà épuisé ci-dessus)
  const corps = (i) => ({ nom: "Test", email: `u${i}@test.fr`, motDePasse: "motdepasse123" });
  for (let i = 0; i < 3; i++) assert.equal((await api.req("POST", "/auth/register", { body: corps(i) })).status, 201);
  assert.equal((await api.req("POST", "/auth/register", { body: corps(9) })).status, 429);
  for (let i = 0; i < 6; i++) assert.equal((await api.req("GET", "/health")).status, 200);
});
