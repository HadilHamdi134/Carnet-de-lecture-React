import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { demarrer } from "./helpers.js";
import { dureeSession, verifierConfig } from "../src/config/env.js";

let api;
before(async () => (api = await demarrer()));
after(() => api.arreter());

test("verifierConfig refuse un JWT_SECRET court, absent ou d'exemple", () => {
  const ok = { MONGO_URI: "mongodb://x/y", JWT_SECRET: "a".repeat(40) };
  assert.deepEqual(verifierConfig(ok), []);
  assert.match(verifierConfig({ ...ok, JWT_SECRET: "court" })[0], /trop court/);
  assert.match(verifierConfig({ ...ok, JWT_SECRET: undefined })[0], /obligatoire/);
  assert.match(verifierConfig({ ...ok, JWT_SECRET: "remplacez-moi-par-une-longue-chaine-aleatoire" })[0], /exemple/);
  assert.match(verifierConfig({ JWT_SECRET: ok.JWT_SECRET })[0], /MONGO_URI/);
});

test("durée de session : 7 jours par défaut, modifiable avec JWT_EXPIRES_IN, valeur invalide refusée", () => {
  const ok = { MONGO_URI: "mongodb://x/y", JWT_SECRET: "a".repeat(40) };
  assert.equal(dureeSession(ok), "7d");
  assert.equal(dureeSession({ ...ok, JWT_EXPIRES_IN: "12h" }), "12h");
  assert.deepEqual(verifierConfig({ ...ok, JWT_EXPIRES_IN: "12h" }), []);
  assert.match(verifierConfig({ ...ok, JWT_EXPIRES_IN: "une semaine" })[0], /JWT_EXPIRES_IN/);
});

test("inscription : e-mail déjà pris -> 409 (casse et espaces ignorés)", async () => {
  const corps = { nom: "Awa", email: "awa@test.fr", motDePasse: "motdepasse123" };
  assert.equal((await api.req("POST", "/auth/register", { body: corps })).status, 201);
  const doublon = await api.req("POST", "/auth/register", { body: { ...corps, email: "  AWA@Test.fr " } });
  assert.equal(doublon.status, 409);
  assert.match(doublon.body.message, /existe déjà/);
});

test("inscription : mot de passe trop court -> 400, e-mail invalide -> 400", async () => {
  const court = await api.req("POST", "/auth/register", { body: { nom: "Bo", email: "bo@test.fr", motDePasse: "abc" } });
  assert.equal(court.status, 400);
  const mauvais = await api.req("POST", "/auth/register", { body: { nom: "Bo", email: "pas-un-email", motDePasse: "motdepasse123" } });
  assert.equal(mauvais.status, 400);
});

test("le mot de passe n'est jamais renvoyé ni stocké en clair", async () => {
  const r = await api.req("POST", "/auth/register", { body: { nom: "Cléo", email: "cleo@test.fr", motDePasse: "motdepasse123" } });
  assert.equal(r.body.user.password, undefined);
  assert.ok(!JSON.stringify(r.body).includes("motdepasse123"));
  const { default: User } = await import("../src/models/User.js");
  const u = await User.findOne({ email: "cleo@test.fr" }).select("+password");
  assert.match(u.password, /^\$2[aby]\$10\$/); // hash bcrypt, coût 10
});

test("en-têtes de sécurité helmet présents", async () => {
  const r = await api.req("GET", "/health");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-powered-by"), null);
});
