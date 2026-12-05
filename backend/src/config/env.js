// Vérifie la configuration au démarrage : on refuse de lancer l'API avec un secret faible.
export const JWT_SECRET_MIN = 32;
// Durée de la session : au bout de 7 jours le jeton expire et le compte est déconnecté (modifiable avec JWT_EXPIRES_IN)
export const SESSION_DEFAUT = "7d";
export const dureeSession = (env = process.env) => env.JWT_EXPIRES_IN?.trim() || SESSION_DEFAUT;
const FORMAT_DUREE = /^[1-9]\d*(s|m|h|d)$/;
const SECRETS_INTERDITS = ["remplacez-moi-par-une-longue-chaine-aleatoire", "secret", "changeme"];

export function verifierConfig(env = process.env) {
  const erreurs = [];
  if (!env.MONGO_URI) erreurs.push("MONGO_URI est obligatoire.");
  if (!env.JWT_SECRET) {
    erreurs.push("JWT_SECRET est obligatoire.");
  } else if (env.JWT_SECRET.length < JWT_SECRET_MIN) {
    erreurs.push(`JWT_SECRET est trop court (${env.JWT_SECRET.length} caractères, ${JWT_SECRET_MIN} minimum).`);
  } else if (SECRETS_INTERDITS.includes(env.JWT_SECRET)) {
    erreurs.push("JWT_SECRET utilise la valeur d'exemple : remplacez-la par une chaîne aléatoire.");
  }
  if (!FORMAT_DUREE.test(dureeSession(env))) {
    erreurs.push(`JWT_EXPIRES_IN est invalide (« ${env.JWT_EXPIRES_IN} ») : utilisez par exemple 7d, 12h ou 30m.`);
  }
  return erreurs;
}
