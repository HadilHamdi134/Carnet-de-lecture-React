import mongoose from "mongoose";

// Objectif de lecture annuel et rappel quotidien : un document par utilisateur.
const objectifSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    objectif: { type: Number, default: 12, min: [0, "L'objectif doit être positif."], max: [365, "Objectif maximum : 365 livres."] },
    rappelActif: { type: Boolean, default: false },
    rappelHeure: { type: String, default: "20:00", match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide (HH:MM)."] },
  },
  { timestamps: true },
);

export default mongoose.model("Objectif", objectifSchema);
