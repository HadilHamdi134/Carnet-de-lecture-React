import Historique from "../models/Historique.js";

// Enregistre une action dans le journal. Ne fait jamais échouer la requête d'origine.
// journaliser(userId, "creation", "livre", { id, libelle, detail })
export async function journaliser(userId, action, entite, { id = null, libelle = "", detail = "" } = {}) {
  try {
    await Historique.create({ user: userId, action, entite, entiteId: id, libelle: String(libelle).slice(0, 200), detail: String(detail).slice(0, 300) });
  } catch (err) {
    console.error("Historique non enregistré :", err.message);
  }
}
