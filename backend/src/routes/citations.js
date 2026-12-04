import { Router } from "express";
import Citation from "../models/Citation.js";
import { auth } from "../middleware/auth.js";
import { ah } from "../middleware/errorHandler.js";

const router = Router();

const CHAMPS = ["texte", "auteur", "theme", "livre", "partagee", "favorite"];
const extraire = (body) => Object.fromEntries(CHAMPS.filter((k) => k in body).map((k) => [k, body[k]]));

// Citations partagées par la communauté (lecture publique, sans identité de l'auteur)
router.get("/communaute", ah(async (_req, res) => {
  res.json(await Citation.find({ partagee: true }).select("texte auteur theme createdAt").sort({ createdAt: -1 }).limit(100));
}));

router.use(auth);

router.get("/", ah(async (req, res) => {
  const filtre = { owner: req.userId };
  if (req.query.theme) filtre.theme = String(req.query.theme);
  res.json(await Citation.find(filtre).sort({ createdAt: -1 }));
}));

router.post("/", ah(async (req, res) => {
  res.status(201).json(await Citation.create({ ...extraire(req.body), owner: req.userId }));
}));

router.put("/:id", ah(async (req, res) => {
  const citation = await Citation.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId },
    extraire(req.body),
    { returnDocument: "after", runValidators: true },
  );
  if (!citation) return res.status(404).json({ message: "Citation introuvable" });
  res.json(citation);
}));

router.delete("/:id", ah(async (req, res) => {
  const citation = await Citation.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!citation) return res.status(404).json({ message: "Citation introuvable" });
  res.status(204).end();
}));

export default router;
