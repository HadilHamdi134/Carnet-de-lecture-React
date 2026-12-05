export const STATUTS = {
  A_LIRE: "a-lire",
  EN_COURS: "en-cours",
  TERMINE: "termine",
};

export const STATUT_LABELS = {
  [STATUTS.A_LIRE]: "À lire",
  [STATUTS.EN_COURS]: "En cours",
  [STATUTS.TERMINE]: "Terminé",
};

// La couleur de la tranche du livre (étagère 3D) dépend du genre
export const GENRES = {
  Roman: "#9b8bc9",
  "Science-fiction": "#8fb3d9",
  Poésie: "#e8a58a",
  Essai: "#8fb89a",
  Policier: "#e8d27a",
  Fantasy: "#c79ad6",
  Histoire: "#c9a57a",
  Philosophie: "#7fb5a8",
  Biographie: "#e0b25c",
  "Développement personnel": "#f0a07a",
  Autre: "#b5b0c0",
};

export const THEMES = [
  "Amour",
  "Liberté",
  "Mort",
  "Temps",
  "Courage",
  "Sagesse",
  "Amitié",
  "Nature",
  "Justice",
  "Famille",
  "Autre",
];

export const couleurGenre = (genre) => GENRES[genre] ?? GENRES.Autre;

// Durée d'une session : au-delà, l'utilisateur est déconnecté automatiquement
export const SESSION_JOURS = 7;
export const SESSION_MS = SESSION_JOURS * 24 * 3600 * 1000;
