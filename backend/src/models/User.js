import mongoose from "mongoose";

export const ROLES = ["user", "admin"];

const userSchema = new mongoose.Schema(
  {
    nom: { type: String, required: [true, "Le nom est obligatoire."], trim: true, minlength: [2, "Le nom est trop court."], maxlength: 60 },
    email: {
      type: String,
      required: [true, "L'e-mail est obligatoire."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "E-mail invalide."],
    },
    // Hash bcrypt : jamais renvoyé par défaut
    password: { type: String, required: true, select: false },
    // Rôle : « user » (lecteur) ou « admin ». Jamais modifiable via l'inscription.
    role: { type: String, enum: ROLES, default: "user" },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
