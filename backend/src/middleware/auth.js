import jwt from "jsonwebtoken";

// Lit « Authorization: Bearer <token> », vérifie le JWT, place l'id dans req.userId
export function auth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [type, token] = header.split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentification requise" });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.id;
    next();
  } catch {
    res.status(401).json({ message: "Token invalide ou expiré" });
  }
}
