// Donne le rôle administrateur à un compte existant : npm run promouvoir -- email@exemple.fr
// (l'inscription ne crée jamais d'administrateur, c'est le seul moyen hors seed)
import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.MONGO_URI) {
  console.error("Usage : npm run promouvoir -- email@exemple.fr   (MONGO_URI doit être défini dans .env)");
  process.exit(1);
}
try {
  await mongoose.connect(process.env.MONGO_URI);
  const u = await User.findOneAndUpdate({ email }, { role: "admin" }, { returnDocument: "after" });
  console.log(u ? `${u.nom} (${u.email}) est maintenant administrateur.` : `Aucun compte avec l'e-mail ${email}.`);
  if (!u) process.exitCode = 1;
} catch (err) {
  console.error("Échec :", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
