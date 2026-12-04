import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";
import { ah } from "../middleware/errorHandler.js";

const router = Router();

// Le payload du JWT ne contient que l'id (jamais le mot de passe ni d'infos sensibles)
const signer = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
const publicUser = (u) => ({ id: u._id, nom: u.nom, email: u.email });

router.post(
  "/register",
  ah(async (req, res) => {
    const { nom, email, motDePasse } = req.body;
    if (typeof motDePasse !== "string" || motDePasse.length < 8) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    }
    // 409 explicite si l'e-mail est déjà pris (l'index unique reste le filet de sécurité)
    if (typeof email === "string" && (await User.exists({ email: email.trim().toLowerCase() }))) {
      return res.status(409).json({ message: "Un compte existe déjà avec cet e-mail." });
    }
    const hash = await bcrypt.hash(motDePasse, 10); // hachage + sel automatique
    const user = await User.create({ nom, email, password: hash });
    res.status(201).json({ token: signer(user), user: publicUser(user) });
  }),
);

router.post(
  "/login",
  ah(async (req, res) => {
    const { email, motDePasse } = req.body;
    const user = await User.findOne({ email: String(email ?? "").toLowerCase() }).select("+password");
    const ok = user && typeof motDePasse === "string" && (await bcrypt.compare(motDePasse, user.password));
    if (!ok) return res.status(401).json({ message: "E-mail ou mot de passe incorrect." });
    res.json({ token: signer(user), user: publicUser(user) });
  }),
);

router.get(
  "/me",
  auth,
  ah(async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ message: "Utilisateur introuvable" });
    res.json({ user: publicUser(user) });
  }),
);

export default router;
