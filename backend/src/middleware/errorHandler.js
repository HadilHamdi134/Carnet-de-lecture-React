// Enveloppe les handlers async : toute erreur est transmise à next()
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const notFound = (_req, res) => res.status(404).json({ message: "Route introuvable" });

// Gestionnaire d'erreurs central
export function errorHandler(err, _req, res, _next) {
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(" ") });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Identifiant invalide" });
  if (err.code === 11000) {
    const champ = Object.keys(err.keyPattern ?? {})[0];
    return res.status(409).json({ message: champ === "email" ? "Un compte existe déjà avec cet e-mail." : "Cette valeur existe déjà" });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "JSON invalide" });

  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? "Erreur serveur" : err.message });
}
