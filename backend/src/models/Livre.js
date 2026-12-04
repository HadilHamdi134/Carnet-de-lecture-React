import mongoose from "mongoose";

const livreSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    titre: { type: String, required: [true, "Le titre est obligatoire."], trim: true, maxlength: 200 },
    auteur: { type: String, required: [true, "L'auteur est obligatoire."], trim: true, maxlength: 120 },
    genre: { type: String, default: "Autre", trim: true },
    totalPages: { type: Number, required: true, min: [1, "Au moins 1 page."] },
    pagesLues: { type: Number, default: 0, min: 0 },
    statut: { type: String, enum: ["a-lire", "en-cours", "termine"], default: "a-lire" },
    note: { type: Number, min: 0, max: 5, default: 0 },
    citationFavorite: { type: String, default: "", maxlength: 500 },
    dateFin: { type: Date },
  },
  { timestamps: true },
);

export default mongoose.model("Livre", livreSchema);
