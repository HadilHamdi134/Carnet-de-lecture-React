import mongoose from "mongoose";

export const ACTIONS = ["inscription", "connexion", "creation", "modification", "suppression"];
export const ENTITES = ["compte", "livre", "citation", "club", "objectif", "historique"];

// Journal d'activité : une ligne par action importante d'un utilisateur.
const historiqueSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    action: { type: String, enum: ACTIONS, required: true },
    entite: { type: String, enum: ENTITES, required: true },
    entiteId: { type: mongoose.Schema.Types.ObjectId, default: null },
    libelle: { type: String, default: "", maxlength: 200 }, // ex. titre du livre
    detail: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

historiqueSchema.index({ createdAt: -1 });

export default mongoose.model("Historique", historiqueSchema);
