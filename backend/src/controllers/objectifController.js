import Objectif from "../models/Objectif.js";
import { journaliser } from "../services/historique.js";

const vue = (o) => ({ objectif: o.objectif, rappelActif: o.rappelActif, rappelHeure: o.rappelHeure });
const DEFAUT = { objectif: 12, rappelActif: false, rappelHeure: "20:00" };

// Lecture : si le lecteur n'a encore rien réglé, on renvoie les valeurs par défaut (sans rien créer)
export async function lire(req, res) {
  const o = await Objectif.findOne({ owner: req.userId });
  res.json(o ? vue(o) : DEFAUT);
}

export async function modifier(req, res) {
  const champs = Object.fromEntries(["objectif", "rappelActif", "rappelHeure"].filter((k) => k in req.body).map((k) => [k, req.body[k]]));
  const o = await Objectif.findOneAndUpdate(
    { owner: req.userId },
    { $set: champs, $setOnInsert: { owner: req.userId } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );
  await journaliser(req.userId, "modification", "objectif", { id: o._id, libelle: `Objectif ${o.objectif} livres`, detail: Object.keys(champs).join(", ") });
  res.json(vue(o));
}

// Remise à zéro : retour aux valeurs par défaut
export async function reinitialiser(req, res) {
  const o = await Objectif.findOneAndDelete({ owner: req.userId });
  if (o) await journaliser(req.userId, "suppression", "objectif", { id: o._id, libelle: "Objectif réinitialisé" });
  res.json(DEFAUT);
}
