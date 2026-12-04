import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { verifierConfig } from "./config/env.js";
import { completerRoles } from "./services/comptes.js";

const { PORT = 5000, MONGO_URI } = process.env;

const erreursConfig = verifierConfig();
if (erreursConfig.length) {
  erreursConfig.forEach((e) => console.error("Configuration invalide :", e));
  console.error("Voir backend/.env.example.");
  process.exit(1);
}

try {
  await mongoose.connect(MONGO_URI);
  console.log("MongoDB connecté");
  const corriges = await completerRoles();
  if (corriges) console.log(`${corriges} compte(s) sans rôle : rôle « user » attribué.`);
  app.listen(PORT, () => console.log(`API sur http://localhost:${PORT}`));
} catch (err) {
  console.error("Connexion MongoDB impossible :", err.message);
  process.exit(1);
}
