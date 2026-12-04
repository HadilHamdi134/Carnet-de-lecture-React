import User from "../models/User.js";
import Livre from "../models/Livre.js";
import Citation from "../models/Citation.js";
import Club from "../models/Club.js";
import Objectif from "../models/Objectif.js";
import Historique from "../models/Historique.js";

// Migration légère : les comptes créés avant l'ajout des rôles reçoivent explicitement role: "user".
// Idempotent, lancé à chaque démarrage de l'API. Renvoie le nombre de comptes corrigés.
export async function completerRoles() {
  const r = await User.updateMany({ role: { $exists: false } }, { $set: { role: "user" } });
  return r.modifiedCount;
}

export const nombreAdmins = () => User.countDocuments({ role: "admin" });

// Supprime un compte et tout ce qui lui appartient.
// Les clubs qu'il a créés passent à un autre membre s'il y en a, sinon ils sont supprimés.
export async function supprimerCompte(userId) {
  await Promise.all([
    Livre.deleteMany({ owner: userId }),
    Citation.deleteMany({ owner: userId }),
    Objectif.deleteMany({ owner: userId }),
    Historique.deleteMany({ user: userId }),
  ]);
  await Club.updateMany({}, { $pull: { membres: userId } });
  const clubs = await Club.find({ createur: userId });
  for (const club of clubs) {
    if (club.membres.length === 0) await club.deleteOne();
    else await Club.updateOne({ _id: club._id }, { createur: club.membres[0] });
  }
  await User.deleteOne({ _id: userId });
}
