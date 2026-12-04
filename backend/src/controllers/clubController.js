import Club from "../models/Club.js";
import { journaliser } from "../services/historique.js";

const MAX_REUNIONS = 100;

// Ce que voit un lecteur : jamais la liste des membres, seulement leur nombre et son appartenance.
export const vueClub = (club, userId) => ({
  _id: club._id,
  nom: club.nom,
  description: club.description,
  livreDuMois: club.livreDuMois,
  reunions: [...club.reunions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({ _id: r._id, date: r.date, lieu: r.lieu, sujet: r.sujet })),
  nbMembres: club.membres.length,
  joined: club.membres.some((m) => m.equals(userId)),
  estCreateur: club.createur.equals(userId),
});

// Charge le club ou répond 404 (renvoie null dans ce cas : le contrôleur doit alors s'arrêter)
async function charger(req, res) {
  const club = await Club.findById(req.params.id);
  if (!club) res.status(404).json({ message: "Club introuvable" });
  return club;
}
const refuser = (res, message) => res.status(403).json({ message });
const estMembre = (club, userId) => club.membres.some((m) => m.equals(userId));

export async function lister(req, res) {
  const clubs = await Club.find().sort({ createdAt: -1 }).limit(200);
  res.json(clubs.map((c) => vueClub(c, req.userId)));
}

export async function lire(req, res) {
  const club = await charger(req, res);
  if (club) res.json(vueClub(club, req.userId));
}

// Le créateur devient le premier membre
export async function creer(req, res) {
  const { nom, description, livreDuMois } = req.body;
  const club = await Club.create({ nom, description, livreDuMois, createur: req.userId, membres: [req.userId] });
  await journaliser(req.userId, "creation", "club", { id: club._id, libelle: club.nom });
  res.status(201).json(vueClub(club, req.userId));
}

export async function modifier(req, res) {
  const club = await charger(req, res);
  if (!club) return;
  if (!club.createur.equals(req.userId)) return refuser(res, "Seul le créateur peut modifier le club.");
  for (const k of ["nom", "description"]) if (k in req.body) club[k] = req.body[k];
  await club.save();
  await journaliser(req.userId, "modification", "club", { id: club._id, libelle: club.nom, detail: "nom / description" });
  res.json(vueClub(club, req.userId));
}

export async function supprimer(req, res) {
  const club = await charger(req, res);
  if (!club) return;
  if (!club.createur.equals(req.userId)) return refuser(res, "Seul le créateur peut supprimer le club.");
  await club.deleteOne();
  await journaliser(req.userId, "suppression", "club", { id: club._id, libelle: club.nom });
  res.status(204).end();
}

// Rejoindre / quitter : idempotent ($addToSet / $pull)
export async function rejoindre(req, res) {
  const club = await Club.findByIdAndUpdate(req.params.id, { $addToSet: { membres: req.userId } }, { returnDocument: "after" });
  if (!club) return res.status(404).json({ message: "Club introuvable" });
  await journaliser(req.userId, "modification", "club", { id: club._id, libelle: club.nom, detail: "a rejoint le club" });
  res.json(vueClub(club, req.userId));
}

export async function quitter(req, res) {
  const club = await Club.findByIdAndUpdate(req.params.id, { $pull: { membres: req.userId } }, { returnDocument: "after" });
  if (!club) return res.status(404).json({ message: "Club introuvable" });
  await journaliser(req.userId, "modification", "club", { id: club._id, libelle: club.nom, detail: "a quitté le club" });
  res.json(vueClub(club, req.userId));
}

// Livre du mois : tout membre peut le définir
export async function definirLivreDuMois(req, res) {
  const club = await charger(req, res);
  if (!club) return;
  if (!estMembre(club, req.userId)) return refuser(res, "Rejoignez le club pour modifier le livre du mois.");
  club.livreDuMois = req.body.livreDuMois ?? "";
  await club.save();
  await journaliser(req.userId, "modification", "club", { id: club._id, libelle: club.nom, detail: `livre du mois : ${club.livreDuMois || "aucun"}` });
  res.json(vueClub(club, req.userId));
}

// Calendrier : tout membre ajoute une réunion ; la supprime son auteur ou le créateur du club
export async function ajouterReunion(req, res) {
  const club = await charger(req, res);
  if (!club) return;
  if (!estMembre(club, req.userId)) return refuser(res, "Rejoignez le club pour planifier une réunion.");
  if (club.reunions.length >= MAX_REUNIONS) return res.status(400).json({ message: "Trop de réunions planifiées pour ce club." });
  const { date, lieu, sujet } = req.body;
  club.reunions.push({ date, lieu, sujet, creePar: req.userId });
  await club.save();
  await journaliser(req.userId, "creation", "club", { id: club._id, libelle: club.nom, detail: `réunion le ${date}` });
  res.status(201).json(vueClub(club, req.userId));
}

export async function supprimerReunion(req, res) {
  const club = await charger(req, res);
  if (!club) return;
  const reunion = club.reunions.id(req.params.reunionId);
  if (!reunion) return res.status(404).json({ message: "Réunion introuvable" });
  if (!reunion.creePar.equals(req.userId) && !club.createur.equals(req.userId)) {
    return refuser(res, "Seul l'auteur de la réunion ou le créateur du club peut la supprimer.");
  }
  const date = reunion.date;
  reunion.deleteOne();
  await club.save();
  await journaliser(req.userId, "suppression", "club", { id: club._id, libelle: club.nom, detail: `réunion du ${date}` });
  res.json(vueClub(club, req.userId));
}
