import mongoose from "mongoose";

// Date de réunion au format AAAA-MM-JJ, et réellement existante (pas de 2026-02-30)
const dateValide = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);

const reunionSchema = new mongoose.Schema({
  date: { type: String, required: [true, "La date de la réunion est obligatoire."], validate: [dateValide, "Date invalide (AAAA-MM-JJ)."] },
  lieu: { type: String, default: "", trim: true, maxlength: 120 },
  sujet: { type: String, default: "", trim: true, maxlength: 160 },
  creePar: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

const clubSchema = new mongoose.Schema(
  {
    nom: { type: String, required: [true, "Le nom du club est obligatoire."], trim: true, minlength: [2, "Le nom du club est trop court."], maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    livreDuMois: { type: String, default: "", trim: true, maxlength: 160 },
    createur: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Membres = ids des utilisateurs ($addToSet évite les doublons)
    membres: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    reunions: [reunionSchema],
  },
  { timestamps: true },
);

clubSchema.index({ membres: 1 });

export default mongoose.model("Club", clubSchema);
