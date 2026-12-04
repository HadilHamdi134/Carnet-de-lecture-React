import { today } from "./helpers";

// Statistiques de lecture (calculées avec filter / reduce, mémoïsées par useMemo)
export function calculerStats(livres, objectif, annee = new Date().getFullYear()) {
  const termines = livres.filter((l) => l.statut === "termine");
  const terminesAnnee = termines.filter((l) => (l.dateFin || "").startsWith(String(annee)));
  const enCours = livres.filter((l) => l.statut === "en-cours");
  const aLire = livres.filter((l) => l.statut === "a-lire");

  const pagesLues = livres.reduce((somme, l) => somme + l.pagesLues, 0);

  const notes = livres.filter((l) => l.note > 0);
  const noteMoyenne = notes.length
    ? notes.reduce((somme, l) => somme + l.note, 0) / notes.length
    : 0;

  const parGenre = termines.reduce((acc, l) => {
    acc[l.genre] = (acc[l.genre] || 0) + 1;
    return acc;
  }, {});
  const genres = Object.entries(parGenre)
    .map(([genre, nombre]) => ({ genre, nombre }))
    .sort((a, b) => b.nombre - a.nombre);

  return {
    total: livres.length,
    termines: termines.length,
    terminesAnnee: terminesAnnee.length,
    enCours,
    aLire: aLire.length,
    pagesLues,
    noteMoyenne,
    nbNotes: notes.length,
    genres,
    nbGenres: genres.length,
    objectif,
    objectifAtteint: objectif > 0 && terminesAnnee.length >= objectif,
    progressionObjectif: objectif > 0 ? Math.min(100, Math.round((terminesAnnee.length / objectif) * 100)) : 0,
    date: today(),
  };
}
