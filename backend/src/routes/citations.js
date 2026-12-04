import { Router } from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/citationController.js";

const router = Router();
router.get("/communaute", c.communaute); // public : avant le middleware auth
router.use(auth);
router.route("/").get(c.lister).post(c.creer);
router.route("/:id").get(c.lire).put(c.modifier).delete(c.supprimer);
export default router;
