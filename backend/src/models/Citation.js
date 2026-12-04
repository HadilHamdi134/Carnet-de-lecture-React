import mongoose from "mongoose";

const citationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    livre: { type: mongoose.Schema.Types.ObjectId, ref: "Livre", default: null },
    texte: { type: String, required: [true, "Le texte est obligatoire."], trim: true, maxlength: 600 },
    auteur: { type: String, default: "", trim: true },
    theme: { type: String, default: "Autre", trim: true },
    partagee: { type: Boolean, default: false },
    favorite: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Citation", citationSchema);
