import Livre from "../models/Livre.js";
import Citation from "../models/Citation.js";
import { journaliser } from "../services/historique.js";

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

const trouver = (req) => Livre.findOne({ _id: req.params.id, owner: req.userId });

export async function lister(req, res) {
  const filtre = { owner: req.userId };
  if (req.query.statut) filtre.statut = String(req.query.statut);
  res.json(await Livre.find(filtre).sort({ createdAt: -1 }));
}

export async function creer(req, res) {
  const livre = await Livre.create({ ...normaliser(extraire(req.body)), owner: req.userId });
  await journaliser(req.userId, "creation", "livre", { id: livre._id, libelle: livre.titre, detail: `${livre.auteur} · ${livre.totalPages} pages` });
  res.status(201).json(livre);
}

export async function lire(req, res) {
  const livre = await trouver(req);
  if (!livre) return res.status(404).json({ message: "Livre introuvable" });
  res.json(livre);
}

export async function modifier(req, res) {
  const existant = await trouver(req);
  if (!existant) return res.status(404).json({ message: "Livre introuvable" });
  const avant = existant.statut;
  existant.set(normaliser(extraire(req.body), existant));
  await existant.save(); // exécute aussi les validateurs
  const changes = Object.keys(extraire(req.body));
  const detail = avant !== existant.statut ? `statut : ${avant} → ${existant.statut}` : changes.join(", ");
  await journaliser(req.userId, "modification", "livre", { id: existant._id, libelle: existant.titre, detail });
  res.json(existant);
}

export async function supprimer(req, res) {
  const livre = await Livre.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!livre) return res.status(404).json({ message: "Livre introuvable" });
  // Les citations restent, mais ne pointent plus vers le livre supprimé
  await Citation.updateMany({ owner: req.userId, livre: livre._id }, { livre: null });
  await journaliser(req.userId, "suppression", "livre", { id: livre._id, libelle: livre.titre });
  res.status(204).end();
}
