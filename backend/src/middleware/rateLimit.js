import { rateLimit } from "express-rate-limit";

// Limite les tentatives sur /auth/login et /auth/register (anti force brute).
// Réglable par variables d'environnement : AUTH_RATE_MAX (défaut 10) par AUTH_RATE_WINDOW_MIN minutes (défaut 15).
// Une instance par route : chaque route a son propre compteur par adresse IP.
export const creerLimiteAuth = () =>
  rateLimit({
    windowMs: Number(process.env.AUTH_RATE_WINDOW_MIN ?? 15) * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_MAX ?? 10),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Trop de tentatives, réessayez plus tard." },
  });
