// Portrait du lecteur : thèmes récurrents et auteurs favoris.
// Citations pouvant servir de « citation préférée » : favorites d'abord,
// puis la citation favorite saisie sur chaque livre.
export function citationsCandidates(livres, citations) {
  const favorites = citations
    .filter((c) => c.favorite)
    .map((c) => ({ texte: c.texte, auteur: c.auteur, livre: livres.find((l) => l.id === c.livreId)?.titre }));
  const parLivre = livres
    .filter((l) => l.citationFavorite)
    .map((l) => ({ texte: l.citationFavorite, auteur: l.auteur, livre: l.titre }));
  return [...favorites, ...parLivre];
}

export function calculerPortrait(livres, citations) {
  // Thèmes récurrents
  const themes = Object.entries(
    citations.reduce((acc, c) => {
      if (c.theme) acc[c.theme] = (acc[c.theme] || 0) + 1;
      return acc;
    }, {}),
  )
    .map(([theme, nombre]) => ({ theme, nombre }))
    .sort((a, b) => b.nombre - a.nombre)
    .slice(0, 5);

  // Auteurs favoris : livres terminés (+ bonus selon la note) et citations
  const scores = {};
  livres.forEach((l) => {
    if (!l.auteur) return;
    const points = l.statut === "termine" ? 2 + (l.note >= 4 ? 1 : 0) : l.statut === "en-cours" ? 1 : 0;
    if (points) scores[l.auteur] = (scores[l.auteur] || 0) + points;
  });
  citations.forEach((c) => {
    if (c.auteur) scores[c.auteur] = (scores[c.auteur] || 0) + 1;
  });
  const auteurs = Object.entries(scores)
    .map(([auteur, score]) => ({ auteur, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // Titre de lecteur selon le thème dominant
  const TITRES = {
    Amour: "Le Romantique",
    Liberté: "L'Esprit libre",
    Mort: "Le Contemplatif",
    Temps: "Le Voyageur du temps",
    Courage: "L'Aventurier",
    Sagesse: "Le Sage",
    Amitié: "Le Fidèle",
    Nature: "Le Rêveur des bois",
    Justice: "Le Juste",
    Famille: "Le Gardien du foyer",
  };
  const titre = themes[0] ? (TITRES[themes[0].theme] ?? "Le Curieux") : "Lecteur en devenir";

  return { themes, auteurs, titre };
}
