import { Router } from "express";
import { auth } from "../middleware/auth.js";
import * as c from "../controllers/authController.js";

const router = Router();
router.post("/register", c.register);
router.post("/login", c.login);
router.get("/me", auth, c.me);
router.put("/me", auth, c.updateMe);
router.delete("/me", auth, c.deleteMe);
export default router;
