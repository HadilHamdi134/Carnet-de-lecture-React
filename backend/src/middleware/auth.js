import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Lit « Authorization: Bearer <token> », vérifie le JWT, puis charge le compte :
// un compte supprimé ou rétrogradé perd immédiatement ses droits (le rôle n'est pas lu dans le token).
// Place req.userId et req.user ({ nom, email, role }) pour les contrôleurs.
export async function auth(req, res, next) {
  const [type, token] = (req.headers.authorization ?? "").split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentification requise" });
  }
  let id;
  try {
    id = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }
  const user = await User.findById(id).select("nom email role");
  if (!user) return res.status(401).json({ message: "Compte introuvable ou supprimé" });
  req.userId = user._id;
  req.user = user;
  next();
}

// À placer après `auth` : n'autorise que les rôles indiqués (403 sinon).
export const exigerRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: "Accès réservé aux administrateurs." });
