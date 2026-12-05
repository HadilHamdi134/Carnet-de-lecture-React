import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { demarrer } from "./helpers.js";

let api, lectrice;
before(async () => {
  api = await demarrer();
  lectrice = await api.inscrire("Lectrice", "lectrice@test.fr");
});
after(() => api.arreter());

test("inscription : renvoie un JWT dont le payload ne contient que l'id, valable 7 jours par défaut", () => {
  const payload = jwt.verify(lectrice.token, process.env.JWT_SECRET);
  assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "id"]);
  assert.equal(payload.exp - payload.iat, 7 * 24 * 3600);
  assert.equal(payload.id, lectrice.user.id);
});

test("connexion : bons identifiants -> token ; e-mail insensible à la casse", async () => {
  const r = await api.req("POST", "/auth/login", { body: { email: "LECTRICE@test.fr", motDePasse: "motdepasse123" } });
  assert.equal(r.status, 200);
  assert.ok(r.body.token);
});

test("connexion : mauvais mot de passe et e-mail inconnu donnent le même message (401)", async () => {
  const a = await api.req("POST", "/auth/login", { body: { email: "lectrice@test.fr", motDePasse: "faux-mot-de-passe" } });
  const b = await api.req("POST", "/auth/login", { body: { email: "inconnu@test.fr", motDePasse: "motdepasse123" } });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.body.message, b.body.message, "ne révèle pas si l'e-mail existe");
});

test("connexion : corps malformé (objet à la place d'une chaîne) -> pas d'injection NoSQL", async () => {
  const r = await api.req("POST", "/auth/login", { body: { email: { $ne: "" }, motDePasse: { $ne: "" } } });
  assert.equal(r.status, 401);
});

test("/auth/me : renvoie le profil sans mot de passe", async () => {
  const r = await api.req("GET", "/auth/me", { token: lectrice.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email, "lectrice@test.fr");
  assert.equal(r.body.user.password, undefined);
});

test("jetons refusés : absent, mal formé, mauvaise signature, expiré (401)", async () => {
  const mauvais = jwt.sign({ id: lectrice.user.id }, "un-autre-secret-complètement-différent-12345");
  const expire = jwt.sign({ id: lectrice.user.id }, process.env.JWT_SECRET, { expiresIn: -10 });
  const cas = [
    ["absent", {}],
    ["mal formé", { token: "pas.un.jwt" }],
    ["mauvaise signature", { token: mauvais }],
    ["expiré", { token: expire }],
    ["schéma Basic", { headers: { Authorization: "Basic abc" } }],
  ];
  for (const [nom, opts] of cas) {
    assert.equal((await api.req("GET", "/livres", opts)).status, 401, nom);
  }
});

test("jeton « alg: none » refusé", async () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const none = `${b64({ alg: "none", typ: "JWT" })}.${b64({ id: lectrice.user.id })}.`;
  assert.equal((await api.req("GET", "/livres", { token: none })).status, 401);
});

test("JSON invalide -> 400, corps trop gros -> 413, route inconnue -> 404", async () => {
  assert.equal((await api.req("POST", "/auth/login", { body: "{pas du json" })).status, 400);
  const gros = await api.req("POST", "/auth/register", { body: { nom: "x".repeat(20000), email: "g@test.fr", motDePasse: "motdepasse123" } });
  assert.equal(gros.status, 413);
  assert.equal((await api.req("GET", "/nimporte-quoi")).status, 404);
});
