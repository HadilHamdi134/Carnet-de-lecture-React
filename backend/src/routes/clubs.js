import { Router } from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/clubController.js";

const router = Router();
router.use(auth);
router.route("/").get(c.lister).post(c.creer);
router.route("/:id").get(c.lire).put(c.modifier).delete(c.supprimer);
router.post("/:id/rejoindre", c.rejoindre);
router.post("/:id/quitter", c.quitter);
router.put("/:id/livre-du-mois", c.definirLivreDuMois);
router.post("/:id/reunions", c.ajouterReunion);
router.delete("/:id/reunions/:reunionId", c.supprimerReunion);
export default router;
