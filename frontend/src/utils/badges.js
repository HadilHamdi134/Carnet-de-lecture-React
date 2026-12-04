// Défi annuel : badges à débloquer.
// Chaque badge a une cible et une fonction qui donne la valeur courante.
export const BADGES = [
  { id: "premier", emoji: "🌱", nom: "Premier chapitre", description: "Terminer un premier livre", cible: 1, valeur: ({ stats }) => stats.termines },
  { id: "assidu", emoji: "📖", nom: "Lecteur assidu", description: "Terminer 5 livres", cible: 5, valeur: ({ stats }) => stats.termines },
  { id: "devoreur", emoji: "🔥", nom: "Dévoreur de livres", description: "Terminer 10 livres", cible: 10, valeur: ({ stats }) => stats.termines },
  { id: "mille", emoji: "📚", nom: "Mille pages", description: "Lire 1 000 pages", cible: 1000, valeur: ({ stats }) => stats.pagesLues },
  { id: "marathon", emoji: "🏃", nom: "Marathonien", description: "Lire 5 000 pages", cible: 5000, valeur: ({ stats }) => stats.pagesLues },
  { id: "explorateur", emoji: "🧭", nom: "Explorateur", description: "Terminer des livres de 4 genres différents", cible: 4, valeur: ({ stats }) => stats.nbGenres },
  { id: "critique", emoji: "⭐", nom: "Critique littéraire", description: "Noter 5 livres", cible: 5, valeur: ({ stats }) => stats.nbNotes },
  { id: "citateur", emoji: "💬", nom: "Collectionneur de mots", description: "Enregistrer 10 citations", cible: 10, valeur: ({ citations }) => citations.length },
  { id: "partageur", emoji: "🤝", nom: "Passeur de mots", description: "Partager 3 citations avec la communauté", cible: 3, valeur: ({ citations }) => citations.filter((c) => c.partagee).length },
  { id: "club", emoji: "🎭", nom: "Esprit de club", description: "Rejoindre un club de lecture", cible: 1, valeur: ({ clubs }) => clubs.filter((c) => c.joined).length },
  { id: "objectif", emoji: "🏆", nom: "Objectif de l'année", description: "Atteindre votre objectif annuel", cible: 1, valeur: ({ stats }) => (stats.objectifAtteint ? 1 : 0) },
];

export function evaluerBadges(contexte) {
  return BADGES.map((badge) => {
    const valeur = badge.valeur(contexte);
    return {
      ...badge,
      valeur: Math.min(valeur, badge.cible),
      debloque: valeur >= badge.cible,
    };
  });
}
