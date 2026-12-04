import { Router } from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/objectifController.js";

const router = Router();
router.use(auth);
router.route("/").get(c.lire).put(c.modifier).delete(c.reinitialiser);
export default router;
