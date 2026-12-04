// Utilitaires de test : démarre l'API sur un port libre, avec une base jetable.
// Base utilisée : TEST_MONGO_URI, sinon un MongoDB local sur 27017 avec une base temporaire supprimée à la fin.
import mongoose from "mongoose";
import crypto from "node:crypto";

process.env.JWT_SECRET ??= "secret-de-test-assez-long-pour-passer-la-validation-123456";
process.env.AUTH_RATE_MAX ??= "1000"; // on ne veut pas être bloqué par la limite, sauf dans son propre test

export async function demarrer({ port = 0 } = {}) {
  const { default: app } = await import("../src/app.js");
  const uri = process.env.TEST_MONGO_URI ?? `mongodb://127.0.0.1:27017/carnet-test-${crypto.randomBytes(4).toString("hex")}`;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
  await mongoose.connection.dropDatabase(); // base vide garantie
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // index uniques prêts

  const serveur = await new Promise((resolve) => {
    const s = app.listen(port, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${serveur.address().port}/api`;

  // Appel HTTP : renvoie { status, body, headers }
  async function req(methode, chemin, { token, body, headers } = {}) {
    const res = await fetch(base + chemin, {
      method: methode,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
    });
    const texte = await res.text();
    let json = null;
    try {
      json = texte ? JSON.parse(texte) : null;
    } catch {
      json = texte;
    }
    return { status: res.status, body: json, headers: res.headers };
  }

  // Crée un compte et renvoie { token, user, email }
  async function inscrire(nom = "Lectrice", email = `${crypto.randomBytes(4).toString("hex")}@test.fr`) {
    const r = await req("POST", "/auth/register", { body: { nom, email, motDePasse: "motdepasse123" } });
    if (r.status !== 201) throw new Error(`inscription impossible : ${r.status} ${JSON.stringify(r.body)}`);
    return { token: r.body.token, user: r.body.user, email };
  }

  // Crée un administrateur directement en base (l'inscription ne peut pas en créer), puis se connecte
  async function creerAdmin(nom = "Admin", email = `admin-${crypto.randomBytes(3).toString("hex")}@test.fr`) {
    const { default: User } = await import("../src/models/User.js");
    const bcrypt = (await import("bcrypt")).default;
    await User.create({ nom, email, role: "admin", password: await bcrypt.hash("motdepasse123", 10) });
    const r = await req("POST", "/auth/login", { body: { email, motDePasse: "motdepasse123" } });
    return { token: r.body.token, user: r.body.user, email };
  }

  async function arreter() {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => serveur.close(resolve));
  }

  return { base, req, inscrire, creerAdmin, arreter };
}
