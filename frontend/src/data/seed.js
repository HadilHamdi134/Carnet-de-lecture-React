const annee = new Date().getFullYear();
const d = (mois, jour) =>
  `${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;

const aujourdhui = new Date();
const prochaine = (joursPlus) => {
  const x = new Date(aujourdhui);
  x.setDate(x.getDate() + joursPlus);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export const LIVRES_DEMO = [
  { id: "demo-l1", titre: "L'Étranger", auteur: "Albert Camus", genre: "Roman", totalPages: 186, pagesLues: 186, statut: "termine", note: 5, citationFavorite: "Aujourd'hui, maman est morte.", dateAjout: d(1, 3), dateFin: d(1, 20) },
  { id: "demo-l2", titre: "Le Petit Prince", auteur: "Antoine de Saint-Exupéry", genre: "Roman", totalPages: 96, pagesLues: 96, statut: "termine", note: 5, citationFavorite: "On ne voit bien qu'avec le cœur.", dateAjout: d(1, 22), dateFin: d(2, 2) },
  { id: "demo-l3", titre: "Dune", auteur: "Frank Herbert", genre: "Science-fiction", totalPages: 612, pagesLues: 612, statut: "termine", note: 4, citationFavorite: "La peur tue l'esprit.", dateAjout: d(2, 5), dateFin: d(3, 14) },
  { id: "demo-l4", titre: "Les Fleurs du mal", auteur: "Charles Baudelaire", genre: "Poésie", totalPages: 240, pagesLues: 240, statut: "termine", note: 4, citationFavorite: "", dateAjout: d(3, 16), dateFin: d(4, 1) },
  { id: "demo-l5", titre: "Le Meilleur des mondes", auteur: "Aldous Huxley", genre: "Science-fiction", totalPages: 288, pagesLues: 288, statut: "termine", note: 4, citationFavorite: "", dateAjout: d(4, 3), dateFin: d(4, 25) },
  { id: "demo-l6", titre: "Ainsi parlait Zarathoustra", auteur: "Friedrich Nietzsche", genre: "Philosophie", totalPages: 420, pagesLues: 150, statut: "en-cours", note: 0, citationFavorite: "", dateAjout: d(5, 2), dateFin: "" },
  { id: "demo-l7", titre: "Le Nom de la rose", auteur: "Umberto Eco", genre: "Policier", totalPages: 560, pagesLues: 0, statut: "a-lire", note: 0, citationFavorite: "", dateAjout: d(5, 10), dateFin: "" },
  { id: "demo-l8", titre: "Le Seigneur des anneaux", auteur: "J. R. R. Tolkien", genre: "Fantasy", totalPages: 1200, pagesLues: 0, statut: "a-lire", note: 0, citationFavorite: "", dateAjout: d(5, 11), dateFin: "" },
];

export const CITATIONS_DEMO = [
  { id: "demo-c1", texte: "On ne voit bien qu'avec le cœur. L'essentiel est invisible pour les yeux.", livreId: "demo-l2", auteur: "Antoine de Saint-Exupéry", theme: "Amour", partagee: true, favorite: true, date: d(2, 2) },
  { id: "demo-c2", texte: "La peur tue l'esprit. La peur est la petite mort qui conduit à l'oblitération totale.", livreId: "demo-l3", auteur: "Frank Herbert", theme: "Courage", partagee: false, favorite: false, date: d(3, 10) },
  { id: "demo-c3", texte: "Il faut imaginer Sisyphe heureux.", livreId: null, auteur: "Albert Camus", theme: "Sagesse", partagee: true, favorite: false, date: d(1, 18) },
  { id: "demo-c4", texte: "Le temps est un grand maître, dit-on. Le malheur est qu'il tue ses élèves.", livreId: null, auteur: "Hector Berlioz", theme: "Temps", partagee: false, favorite: false, date: d(4, 5) },
];

// Citations partagées par d'autres lecteurs (communauté)
export const CITATIONS_COMMUNAUTE = [
  { id: "com-1", texte: "Un lecteur vit mille vies avant de mourir. Celui qui ne lit jamais n'en vit qu'une.", auteur: "George R. R. Martin", livre: "Le Trône de fer", theme: "Sagesse", lecteur: "Sarra" },
  { id: "com-2", texte: "La liberté commence où l'ignorance finit.", auteur: "Victor Hugo", livre: "Les Misérables", theme: "Liberté", lecteur: "Yassine" },
  { id: "com-3", texte: "Aimer, ce n'est pas se regarder l'un l'autre, c'est regarder ensemble dans la même direction.", auteur: "Antoine de Saint-Exupéry", livre: "Terre des hommes", theme: "Amour", lecteur: "Meriem" },
  { id: "com-4", texte: "Le courage n'est pas l'absence de peur, mais la capacité de la vaincre.", auteur: "Nelson Mandela", livre: "Un long chemin vers la liberté", theme: "Courage", lecteur: "Anis" },
  { id: "com-5", texte: "L'amitié double les joies et réduit de moitié les peines.", auteur: "Francis Bacon", livre: "Essais", theme: "Amitié", lecteur: "Nour" },
];

export const CLUBS_INITIAUX = [
  {
    id: "club-1",
    nom: "Les Lecteurs du jeudi",
    description: "Un rendez-vous convivial pour discuter des grands classiques.",
    livreDuMois: "L'Étranger — Albert Camus",
    membres: 12,
    joined: false,
    estCreateur: false,
    reunions: [{ id: "r-1", date: prochaine(6), lieu: "Médiathèque de Sousse", sujet: "Le soleil et l'absurde" }],
  },
  {
    id: "club-2",
    nom: "Galaxie SF",
    description: "Science-fiction, fantasy et autres univers imaginaires.",
    livreDuMois: "Dune — Frank Herbert",
    membres: 8,
    joined: false,
    estCreateur: false,
    reunions: [{ id: "r-2", date: prochaine(13), lieu: "En ligne (visio)", sujet: "Écologie et pouvoir" }],
  },
];
