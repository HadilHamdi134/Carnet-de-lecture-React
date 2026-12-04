import Historique, { ACTIONS, ENTITES } from "../models/Historique.js";

// Filtres et pagination partagés avec la vue administrateur
export function construireRequete(query, base = {}) {
  const filtre = { ...base };
  if (ENTITES.includes(query.entite)) filtre.entite = query.entite;
  if (ACTIONS.includes(query.action)) filtre.action = query.action;
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  return { filtre, limit, page };
}

export async function paginer(filtre, { limit, page }, populateUser = false) {
  let q = Historique.find(filtre).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit);
  if (populateUser) q = q.populate("user", "nom email");
  const [items, total] = await Promise.all([q, Historique.countDocuments(filtre)]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

// Mon historique (le plus récent d'abord) : ?entite=livre&action=creation&page=1&limit=20
export async function lister(req, res) {
  const { filtre, limit, page } = construireRequete(req.query, { user: req.userId });
  res.json(await paginer(filtre, { limit, page }));
}

export async function supprimer(req, res) {
  const h = await Historique.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!h) return res.status(404).json({ message: "Entrée introuvable" });
  res.status(204).end();
}

// Vider tout mon historique
export async function vider(req, res) {
  const r = await Historique.deleteMany({ user: req.userId });
  res.json({ supprimees: r.deletedCount });
}
