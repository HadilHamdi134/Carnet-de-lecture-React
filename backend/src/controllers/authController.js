import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { journaliser } from "../services/historique.js";
import { dureeSession } from "../config/env.js";
import { nombreAdmins, supprimerCompte } from "../services/comptes.js";

// Le payload du JWT ne contient que l'id (jamais le mot de passe ni le rôle)
const signer = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: dureeSession() });
export const vueUser = (u) => ({ id: u._id, nom: u.nom, email: u.email, role: u.role, createdAt: u.createdAt });

const MDP_COURT = { message: "Le mot de passe doit contenir au moins 8 caractères." };
const mdpValide = (m) => typeof m === "string" && m.length >= 8;

export async function register(req, res) {
  const { nom, email, motDePasse } = req.body;
  if (!mdpValide(motDePasse)) return res.status(400).json(MDP_COURT);
  // 409 explicite si l'e-mail est déjà pris (l'index unique reste le filet de sécurité)
  if (typeof email === "string" && (await User.exists({ email: email.trim().toLowerCase() }))) {
    return res.status(409).json({ message: "Un compte existe déjà avec cet e-mail." });
  }
  const hash = await bcrypt.hash(motDePasse, 10); // hachage + sel automatique
  // Le rôle n'est JAMAIS lu dans le corps de la requête : une inscription crée toujours un lecteur.
  const user = await User.create({ nom, email, password: hash });
  await journaliser(user._id, "inscription", "compte", { id: user._id, libelle: user.nom });
  res.status(201).json({ token: signer(user), user: vueUser(user) });
}

export async function login(req, res) {
  const { email, motDePasse } = req.body;
  const user = await User.findOne({ email: String(email ?? "").trim().toLowerCase() }).select("+password");
  const ok = user && typeof motDePasse === "string" && (await bcrypt.compare(motDePasse, user.password));
  if (!ok) return res.status(401).json({ message: "E-mail ou mot de passe incorrect." });
  await journaliser(user._id, "connexion", "compte", { id: user._id, libelle: user.nom });
  res.json({ token: signer(user), user: vueUser(user) });
}

export async function me(req, res) {
  res.json({ user: vueUser(req.user) });
}

// Modifier son profil : nom et/ou mot de passe (l'ancien est exigé pour en changer)
export async function updateMe(req, res) {
  const user = await User.findById(req.userId).select("+password");
  const { nom, motDePasse, ancienMotDePasse } = req.body;
  const modifs = [];
  if (nom !== undefined) {
    user.nom = nom;
    modifs.push("nom");
  }
  if (motDePasse !== undefined) {
    if (!mdpValide(motDePasse)) return res.status(400).json(MDP_COURT);
    if (typeof ancienMotDePasse !== "string" || !(await bcrypt.compare(ancienMotDePasse, user.password))) {
      return res.status(401).json({ message: "Ancien mot de passe incorrect." });
    }
    user.password = await bcrypt.hash(motDePasse, 10);
    modifs.push("mot de passe");
  }
  await user.save();
  await journaliser(user._id, "modification", "compte", { id: user._id, libelle: user.nom, detail: modifs.join(", ") });
  res.json({ user: vueUser(user) });
}

// Supprimer son propre compte (confirmation par mot de passe) : tout est effacé en cascade
export async function deleteMe(req, res) {
  const user = await User.findById(req.userId).select("+password");
  if (typeof req.body?.motDePasse !== "string" || !(await bcrypt.compare(req.body.motDePasse, user.password))) {
    return res.status(401).json({ message: "Mot de passe incorrect." });
  }
  if (user.role === "admin" && (await nombreAdmins()) <= 1) {
    return res.status(409).json({ message: "Impossible de supprimer le dernier administrateur." });
  }
  await supprimerCompte(user._id);
  res.status(204).end();
}
