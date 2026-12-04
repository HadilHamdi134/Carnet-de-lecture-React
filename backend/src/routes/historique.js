import { Router } from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/historiqueController.js";

const router = Router();
router.use(auth);
router.route("/").get(c.lister).delete(c.vider);
router.delete("/:id", c.supprimer);
export default router;
