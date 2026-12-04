import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";

const { PORT = 5000, MONGO_URI, JWT_SECRET } = process.env;

if (!MONGO_URI || !JWT_SECRET) {
  console.error("MONGO_URI et JWT_SECRET sont obligatoires (voir .env.example).");
  process.exit(1);
}

try {
  await mongoose.connect(MONGO_URI);
  console.log("MongoDB connecté");
  app.listen(PORT, () => console.log(`API sur http://localhost:${PORT}`));
} catch (err) {
  console.error("Connexion MongoDB impossible :", err.message);
  process.exit(1);
}
