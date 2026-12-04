import { Router } from "express";
import Livre from "../models/Livre.js";
import Citation from "../models/Citation.js";
import { auth } from "../middleware/auth.js";
import { ah } from "../middleware/errorHandler.js";

const router = Router();
router.use(auth);

// Liste blanche des champs modifiables (évite le mass assignment, ex. owner)
const CHAMPS = ["titre", "auteur", "genre", "totalPages", "pagesLues", "statut", "note", "citationFavorite"];
const extraire = (body) => Object.fromEntries(CHAMPS.filter((k) => k in body).map((k) => [k, body[k]]));

// Cohérence statut / pages / date de fin (même logique que le frontend)
function normaliser(data, existant = {}) {
  const total = data.totalPages ?? existant.totalPages;
  let statut = data.statut ?? existant.statut ?? "a-lire";
  let pages = Number(data.pagesLues ?? existant.pagesLues ?? 0);

  if (total) pages = Math.min(Math.max(pages, 0), total);
  if (statut === "termine") {
    if (total) pages = total;
  } else {
    if (statut === "a-lire" && pages > 0) statut = "en-cours";
    if (statut === "en-cours" && total && pages >= total) {
      statut = "termine";
      pages = total;
    }
  }
  const dateFin = statut === "termine" ? (existant.dateFin ?? new Date()) : undefined;
  return { ...data, statut, pagesLues: pages, dateFin };
}

router.get("/", ah(async (req, res) => {
  const filtre = { owner: req.userId };
  if (req.query.statut) filtre.statut = String(req.query.statut);
  res.json(await Livre.find(filtre).sort({ createdAt: -1 }));
}));

router.post("/", ah(async (req, res) => {
  const livre = await Livre.create({ ...normaliser(extraire(req.body)), owner: req.userId });
  res.status(201).json(livre);
}));

router.get("/:id", ah(async (req, res) => {
  const livre = await Livre.findOne({ _id: req.params.id, owner: req.userId });
  if (!livre) return res.status(404).json({ message: "Livre introuvable" });
  res.json(livre);
}));

router.put("/:id", ah(async (req, res) => {
  const existant = await Livre.findOne({ _id: req.params.id, owner: req.userId });
  if (!existant) return res.status(404).json({ message: "Livre introuvable" });
  existant.set(normaliser(extraire(req.body), existant));
  await existant.save(); // exécute aussi les validateurs
  res.json(existant);
}));

router.delete("/:id", ah(async (req, res) => {
  const livre = await Livre.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!livre) return res.status(404).json({ message: "Livre introuvable" });
  // Les citations restent, mais ne pointent plus vers le livre supprimé
  await Citation.updateMany({ owner: req.userId, livre: livre._id }, { livre: null });
  res.status(204).end();
}));

export default router;
