import { Router } from "express";
import { auth, exigerRole } from "../middleware/auth.js";
import * as c from "../controllers/adminController.js";

// Toutes les routes /api/admin exigent un compte administrateur
const router = Router();
router.use(auth, exigerRole("admin"));

router.get("/stats", c.stats);
router.route("/utilisateurs").get(c.listerUtilisateurs).post(c.creerUtilisateur);
router.route("/utilisateurs/:id").get(c.lireUtilisateur).put(c.modifierUtilisateur).delete(c.supprimerUtilisateur);
router.get("/historique", c.historique);
router.get("/citations", c.listerCitations);
router.delete("/citations/:id", c.supprimerCitation);
router.get("/clubs", c.listerClubs);
router.delete("/clubs/:id", c.supprimerClub);
export default router;
