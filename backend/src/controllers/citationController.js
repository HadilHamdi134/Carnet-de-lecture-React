import Citation from "../models/Citation.js";
import Livre from "../models/Livre.js";
import { journaliser } from "../services/historique.js";

const CHAMPS = ["texte", "auteur", "theme", "livre", "partagee", "favorite"];
const extraire = (body) => Object.fromEntries(CHAMPS.filter((k) => k in body).map((k) => [k, body[k]]));
const apercu = (texte) => (texte.length > 60 ? `${texte.slice(0, 57)}…` : texte);

// Une citation ne peut être liée qu'à un livre du lecteur lui-même
const livreEtranger = async (req) => Boolean(req.body.livre) && !(await Livre.exists({ _id: req.body.livre, owner: req.userId }));
const livreIntrouvable = (res) => res.status(404).json({ message: "Livre introuvable" });

// Citations partagées par la communauté (lecture publique, sans identité de l'auteur)
export async function communaute(_req, res) {
  res.json(await Citation.find({ partagee: true }).select("texte auteur theme createdAt").sort({ createdAt: -1 }).limit(100));
}

export async function lister(req, res) {
  const filtre = { owner: req.userId };
  if (req.query.theme) filtre.theme = String(req.query.theme);
  res.json(await Citation.find(filtre).sort({ createdAt: -1 }));
}

export async function lire(req, res) {
  const citation = await Citation.findOne({ _id: req.params.id, owner: req.userId });
  if (!citation) return res.status(404).json({ message: "Citation introuvable" });
  res.json(citation);
}

export async function creer(req, res) {
  if (await livreEtranger(req)) return livreIntrouvable(res);
  const citation = await Citation.create({ ...extraire(req.body), owner: req.userId });
  await journaliser(req.userId, "creation", "citation", { id: citation._id, libelle: apercu(citation.texte), detail: citation.partagee ? "partagée" : "" });
  res.status(201).json(citation);
}

export async function modifier(req, res) {
  if (await livreEtranger(req)) return livreIntrouvable(res);
  const citation = await Citation.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId },
    extraire(req.body),
    { returnDocument: "after", runValidators: true },
  );
  if (!citation) return res.status(404).json({ message: "Citation introuvable" });
  await journaliser(req.userId, "modification", "citation", { id: citation._id, libelle: apercu(citation.texte), detail: Object.keys(extraire(req.body)).join(", ") });
  res.json(citation);
}

export async function supprimer(req, res) {
  const citation = await Citation.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!citation) return res.status(404).json({ message: "Citation introuvable" });
  await journaliser(req.userId, "suppression", "citation", { id: citation._id, libelle: apercu(citation.texte) });
  res.status(204).end();
}
