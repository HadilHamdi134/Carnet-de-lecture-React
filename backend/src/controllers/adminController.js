import bcrypt from "bcrypt";
import User, { ROLES } from "../models/User.js";
import Livre from "../models/Livre.js";
import Citation from "../models/Citation.js";
import Club from "../models/Club.js";
import Historique from "../models/Historique.js";
import { vueUser } from "./authController.js";
import { construireRequete, paginer } from "./historiqueController.js";
import { journaliser } from "../services/historique.js";
import { nombreAdmins, supprimerCompte } from "../services/comptes.js";

const JOURS = 7;

// Les 7 derniers jours (AAAA-MM-JJ), du plus ancien au plus récent, avec 0 pour les jours vides
function derniersJours() {
  return Array.from({ length: JOURS }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (JOURS - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}
const parJour = (modele, champDate = "createdAt") =>
  modele.aggregate([
    { $match: { [champDate]: { $gte: new Date(Date.now() - JOURS * 86400000) } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: `$${champDate}` } }, n: { $sum: 1 } } },
  ]);
const completer = (jours, lignes) => jours.map((jour) => ({ jour, n: lignes.find((l) => l._id === jour)?.n ?? 0 }));

// Tableau de bord administrateur : chiffres globaux de la plateforme
export async function stats(_req, res) {
  const jours = derniersJours();
  const [
    utilisateurs, admins, livres, parStatut, parGenre, pages, citations, partagees, clubs, membres,
    inscriptions, activite, top, recents,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "admin" }),
    Livre.countDocuments(),
    Livre.aggregate([{ $group: { _id: "$statut", n: { $sum: 1 } } }]),
    Livre.aggregate([{ $group: { _id: "$genre", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]),
    Livre.aggregate([{ $group: { _id: null, total: { $sum: "$pagesLues" } } }]),
    Citation.countDocuments(),
    Citation.countDocuments({ partagee: true }),
    Club.countDocuments(),
    Club.aggregate([{ $project: { n: { $size: "$membres" } } }, { $group: { _id: null, total: { $sum: "$n" } } }]),
    parJour(User),
    parJour(Historique),
    Livre.aggregate([
      { $match: { statut: "termine" } },
      { $group: { _id: "$owner", termines: { $sum: 1 } } },
      { $sort: { termines: -1 } },
      { $limit: 5 },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "u" } },
      { $unwind: "$u" },
      { $project: { _id: 0, nom: "$u.nom", termines: 1 } },
    ]),
    Historique.find().sort({ createdAt: -1, _id: -1 }).limit(8).populate("user", "nom email"),
  ]);
  res.json({
    utilisateurs: { total: utilisateurs, admins, lecteurs: utilisateurs - admins },
    livres: {
      total: livres,
      parStatut: Object.fromEntries(parStatut.map((s) => [s._id, s.n])),
      parGenre: parGenre.map((g) => ({ genre: g._id, n: g.n })),
      pagesLues: pages[0]?.total ?? 0,
    },
    citations: { total: citations, partagees },
    clubs: { total: clubs, membres: membres[0]?.total ?? 0 },
    inscriptions: completer(jours, inscriptions),
    activite: completer(jours, activite),
    topLecteurs: top,
    recents,
  });
}

// ---------- Utilisateurs (CRUD complet) ----------

// Liste avec le nombre de livres / citations de chacun
export async function listerUtilisateurs(req, res) {
  const recherche = String(req.query.q ?? "").trim();
  const filtre = recherche
    ? { $or: [{ nom: new RegExp(recherche.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { email: new RegExp(recherche.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }] }
    : {};
  const users = await User.find(filtre).sort({ createdAt: -1 }).limit(200);
  const ids = users.map((u) => u._id);
  const [livres, citations] = await Promise.all([
    Livre.aggregate([{ $match: { owner: { $in: ids } } }, { $group: { _id: "$owner", n: { $sum: 1 } } }]),
    Citation.aggregate([{ $match: { owner: { $in: ids } } }, { $group: { _id: "$owner", n: { $sum: 1 } } }]),
  ]);
  const compte = (lignes, id) => lignes.find((l) => l._id.equals(id))?.n ?? 0;
  res.json(users.map((u) => ({ ...vueUser(u), nbLivres: compte(livres, u._id), nbCitations: compte(citations, u._id) })));
}

export async function lireUtilisateur(req, res) {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "Utilisateur introuvable" });
  const [nbLivres, nbCitations] = await Promise.all([Livre.countDocuments({ owner: u._id }), Citation.countDocuments({ owner: u._id })]);
  res.json({ ...vueUser(u), nbLivres, nbCitations });
}

export async function creerUtilisateur(req, res) {
  const { nom, email, motDePasse, role = "user" } = req.body;
  if (typeof motDePasse !== "string" || motDePasse.length < 8) {
    return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
  }
  if (!ROLES.includes(role)) return res.status(400).json({ message: "Rôle invalide." });
  if (typeof email === "string" && (await User.exists({ email: email.trim().toLowerCase() }))) {
    return res.status(409).json({ message: "Un compte existe déjà avec cet e-mail." });
  }
  const u = await User.create({ nom, email, role, password: await bcrypt.hash(motDePasse, 10) });
  await journaliser(req.userId, "creation", "compte", { id: u._id, libelle: u.nom, detail: `créé par un administrateur (${role})` });
  res.status(201).json(vueUser(u));
}

// Modifier nom, e-mail, rôle ou réinitialiser le mot de passe
export async function modifierUtilisateur(req, res) {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "Utilisateur introuvable" });
  const { nom, email, role, motDePasse } = req.body;
  const modifs = [];

  if (role !== undefined && role !== u.role) {
    if (!ROLES.includes(role)) return res.status(400).json({ message: "Rôle invalide." });
    if (u._id.equals(req.userId)) return res.status(409).json({ message: "Vous ne pouvez pas modifier votre propre rôle." });
    if (u.role === "admin" && (await nombreAdmins()) <= 1) {
      return res.status(409).json({ message: "Il doit toujours rester un administrateur." });
    }
    u.role = role;
    modifs.push(`rôle → ${role}`);
  }
  if (nom !== undefined) {
    u.nom = nom;
    modifs.push("nom");
  }
  if (email !== undefined) {
    u.email = email;
    modifs.push("e-mail");
  }
  if (motDePasse !== undefined) {
    if (typeof motDePasse !== "string" || motDePasse.length < 8) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    }
    u.password = await bcrypt.hash(motDePasse, 10);
    modifs.push("mot de passe réinitialisé");
  }
  await u.save();
  await journaliser(req.userId, "modification", "compte", { id: u._id, libelle: u.nom, detail: `par un administrateur : ${modifs.join(", ")}` });
  res.json(vueUser(u));
}

export async function supprimerUtilisateur(req, res) {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "Utilisateur introuvable" });
  if (u._id.equals(req.userId)) return res.status(409).json({ message: "Vous ne pouvez pas supprimer votre propre compte ici." });
  if (u.role === "admin" && (await nombreAdmins()) <= 1) {
    return res.status(409).json({ message: "Il doit toujours rester un administrateur." });
  }
  await supprimerCompte(u._id);
  // La trace reste dans le journal, attribuée à l'administrateur
  await journaliser(req.userId, "suppression", "compte", { libelle: u.nom, detail: `${u.email} supprimé par un administrateur` });
  res.status(204).end();
}

// ---------- Journal global ----------
export async function historique(req, res) {
  const base = {};
  if (req.query.user) base.user = req.query.user;
  const { filtre, limit, page } = construireRequete(req.query, base);
  res.json(await paginer(filtre, { limit, page }, true));
}

// ---------- Modération des contenus ----------
export async function listerCitations(_req, res) {
  const citations = await Citation.find({ partagee: true }).sort({ createdAt: -1 }).limit(200).populate("owner", "nom email");
  res.json(citations);
}

export async function supprimerCitation(req, res) {
  const c = await Citation.findByIdAndDelete(req.params.id);
  if (!c) return res.status(404).json({ message: "Citation introuvable" });
  await journaliser(req.userId, "suppression", "citation", { id: c._id, libelle: c.texte.slice(0, 60), detail: "modération" });
  res.status(204).end();
}

export async function listerClubs(_req, res) {
  const clubs = await Club.find().sort({ createdAt: -1 }).limit(200).populate("createur", "nom email");
  res.json(clubs.map((c) => ({ _id: c._id, nom: c.nom, description: c.description, nbMembres: c.membres.length, nbReunions: c.reunions.length, createur: c.createur, createdAt: c.createdAt })));
}

export async function supprimerClub(req, res) {
  const c = await Club.findByIdAndDelete(req.params.id);
  if (!c) return res.status(404).json({ message: "Club introuvable" });
  await journaliser(req.userId, "suppression", "club", { id: c._id, libelle: c.nom, detail: "modération" });
  res.status(204).end();
}
