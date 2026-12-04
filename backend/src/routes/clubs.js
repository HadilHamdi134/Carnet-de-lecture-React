import { Router } from "express";
import Club from "../models/Club.js";
import { auth } from "../middleware/auth.js";
import { ah } from "../middleware/errorHandler.js";

const router = Router();
router.use(auth);

const MAX_REUNIONS = 100;

// Ce que voit un lecteur : jamais la liste des membres, seulement leur nombre et son appartenance.
const vue = (club, userId) => ({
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

// Charge le club ou répond 404 (renvoie null dans ce cas : le handler doit alors s'arrêter)
async function charger(req, res) {
  const club = await Club.findById(req.params.id);
  if (!club) res.status(404).json({ message: "Club introuvable" });
  return club;
}
const refuser = (res, message) => res.status(403).json({ message });

// Tous les clubs (pour découvrir et rejoindre), les plus récents d'abord
router.get("/", ah(async (req, res) => {
  const clubs = await Club.find().sort({ createdAt: -1 }).limit(200);
  res.json(clubs.map((c) => vue(c, req.userId)));
}));

router.get("/:id", ah(async (req, res) => {
  const club = await charger(req, res);
  if (club) res.json(vue(club, req.userId));
}));

// Créer un club : le créateur en devient le premier membre
router.post("/", ah(async (req, res) => {
  const { nom, description, livreDuMois } = req.body;
  const club = await Club.create({ nom, description, livreDuMois, createur: req.userId, membres: [req.userId] });
  res.status(201).json(vue(club, req.userId));
}));

// Modifier nom / description : créateur uniquement
router.put("/:id", ah(async (req, res) => {
  const club = await charger(req, res);
  if (!club) return;
  if (!club.createur.equals(req.userId)) return refuser(res, "Seul le créateur peut modifier le club.");
  for (const k of ["nom", "description"]) if (k in req.body) club[k] = req.body[k];
  await club.save();
  res.json(vue(club, req.userId));
}));

router.delete("/:id", ah(async (req, res) => {
  const club = await charger(req, res);
  if (!club) return;
  if (!club.createur.equals(req.userId)) return refuser(res, "Seul le créateur peut supprimer le club.");
  await club.deleteOne();
  res.status(204).end();
}));

// Rejoindre / quitter : idempotent ($addToSet / $pull)
router.post("/:id/rejoindre", ah(async (req, res) => {
  const club = await Club.findByIdAndUpdate(req.params.id, { $addToSet: { membres: req.userId } }, { returnDocument: "after" });
  if (!club) return res.status(404).json({ message: "Club introuvable" });
  res.json(vue(club, req.userId));
}));

router.post("/:id/quitter", ah(async (req, res) => {
  const club = await Club.findByIdAndUpdate(req.params.id, { $pull: { membres: req.userId } }, { returnDocument: "after" });
  if (!club) return res.status(404).json({ message: "Club introuvable" });
  res.json(vue(club, req.userId));
}));

// Livre du mois : tout membre peut le définir
router.put("/:id/livre-du-mois", ah(async (req, res) => {
  const club = await charger(req, res);
  if (!club) return;
  if (!club.membres.some((m) => m.equals(req.userId))) return refuser(res, "Rejoignez le club pour modifier le livre du mois.");
  club.livreDuMois = req.body.livreDuMois ?? "";
  await club.save();
  res.json(vue(club, req.userId));
}));

// Calendrier : tout membre ajoute une réunion ; la supprime son auteur ou le créateur du club
router.post("/:id/reunions", ah(async (req, res) => {
  const club = await charger(req, res);
  if (!club) return;
  if (!club.membres.some((m) => m.equals(req.userId))) return refuser(res, "Rejoignez le club pour planifier une réunion.");
  if (club.reunions.length >= MAX_REUNIONS) return res.status(400).json({ message: "Trop de réunions planifiées pour ce club." });
  const { date, lieu, sujet } = req.body;
  club.reunions.push({ date, lieu, sujet, creePar: req.userId });
  await club.save();
  res.status(201).json(vue(club, req.userId));
}));

router.delete("/:id/reunions/:reunionId", ah(async (req, res) => {
  const club = await charger(req, res);
  if (!club) return;
  const reunion = club.reunions.id(req.params.reunionId);
  if (!reunion) return res.status(404).json({ message: "Réunion introuvable" });
  if (!reunion.creePar.equals(req.userId) && !club.createur.equals(req.userId)) {
    return refuser(res, "Seul l'auteur de la réunion ou le créateur du club peut la supprimer.");
  }
  reunion.deleteOne();
  await club.save();
  res.json(vue(club, req.userId));
}));

export default router;
