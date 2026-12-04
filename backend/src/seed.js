// Données de départ : `npm run seed`
// Crée un compte de démonstration avec des livres et des citations, quelques lecteurs
// (qui partagent des citations) et deux clubs à rejoindre.
// Relançable à volonté : ne supprime et recrée QUE les comptes de démonstration (et leurs données).
import "dotenv/config";
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import User from "./models/User.js";
import Livre from "./models/Livre.js";
import Citation from "./models/Citation.js";
import Club from "./models/Club.js";
import Objectif from "./models/Objectif.js";
import Historique from "./models/Historique.js";

export const DEMO = { nom: "Lectrice Démo", email: "demo@carnet.fr", motDePasse: "motdepasse123" };
export const ADMIN = { nom: "Administrateur", email: "admin@carnet.fr", motDePasse: "admin12345" };

const annee = new Date().getFullYear();
const date = (mois, jour) => new Date(Date.UTC(annee, mois - 1, jour, 12));
const dansJours = (n) => {
  const x = new Date();
  x.setDate(x.getDate() + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

const LIVRES = [
  { cle: "etranger", titre: "L'Étranger", auteur: "Albert Camus", genre: "Roman", totalPages: 186, pagesLues: 186, statut: "termine", note: 5, citationFavorite: "Aujourd'hui, maman est morte.", ajout: date(1, 3), fin: date(1, 20) },
  { cle: "prince", titre: "Le Petit Prince", auteur: "Antoine de Saint-Exupéry", genre: "Roman", totalPages: 96, pagesLues: 96, statut: "termine", note: 5, citationFavorite: "On ne voit bien qu'avec le cœur.", ajout: date(1, 22), fin: date(2, 2) },
  { cle: "dune", titre: "Dune", auteur: "Frank Herbert", genre: "Science-fiction", totalPages: 612, pagesLues: 612, statut: "termine", note: 4, citationFavorite: "La peur tue l'esprit.", ajout: date(2, 5), fin: date(3, 14) },
  { titre: "Les Fleurs du mal", auteur: "Charles Baudelaire", genre: "Poésie", totalPages: 240, pagesLues: 240, statut: "termine", note: 4, ajout: date(3, 16), fin: date(4, 1) },
  { titre: "Le Meilleur des mondes", auteur: "Aldous Huxley", genre: "Science-fiction", totalPages: 288, pagesLues: 288, statut: "termine", note: 4, ajout: date(4, 3), fin: date(4, 25) },
  { titre: "Le Crime de l'Orient-Express", auteur: "Agatha Christie", genre: "Policier", totalPages: 256, pagesLues: 256, statut: "termine", note: 4, ajout: date(4, 27), fin: date(5, 6) },
  { titre: "Le Hobbit", auteur: "J. R. R. Tolkien", genre: "Fantasy", totalPages: 310, pagesLues: 310, statut: "termine", note: 5, ajout: date(5, 7), fin: date(5, 24) },
  { titre: "Sapiens", auteur: "Yuval Noah Harari", genre: "Histoire", totalPages: 512, pagesLues: 512, statut: "termine", note: 4, ajout: date(5, 25), fin: date(6, 28) },
  { titre: "Un lieu pour vivre", auteur: "Virginia Woolf", genre: "Essai", totalPages: 120, pagesLues: 120, statut: "termine", note: 3, ajout: date(6, 29), fin: date(7, 8) },
  { titre: "Mémoires d'Hadrien", auteur: "Marguerite Yourcenar", genre: "Biographie", totalPages: 330, pagesLues: 330, statut: "termine", note: 5, ajout: date(7, 9), fin: date(8, 2) },
  { titre: "Les Misérables", auteur: "Victor Hugo", genre: "Roman", totalPages: 1488, pagesLues: 1488, statut: "termine", note: 5, ajout: date(8, 3), fin: date(10, 12) },
  { titre: "Ainsi parlait Zarathoustra", auteur: "Friedrich Nietzsche", genre: "Philosophie", totalPages: 420, pagesLues: 150, statut: "en-cours", ajout: date(10, 14) },
  { titre: "Le Nom de la rose", auteur: "Umberto Eco", genre: "Policier", totalPages: 560, pagesLues: 0, statut: "a-lire", ajout: date(10, 20) },
  { titre: "Le Seigneur des anneaux", auteur: "J. R. R. Tolkien", genre: "Fantasy", totalPages: 1200, pagesLues: 0, statut: "a-lire", ajout: date(10, 21) },
];

const CITATIONS = [
  { texte: "On ne voit bien qu'avec le cœur. L'essentiel est invisible pour les yeux.", livre: "prince", auteur: "Antoine de Saint-Exupéry", theme: "Amour", partagee: true, favorite: true, ajout: date(2, 2) },
  { texte: "La peur tue l'esprit. La peur est la petite mort qui conduit à l'oblitération totale.", livre: "dune", auteur: "Frank Herbert", theme: "Courage", ajout: date(3, 10) },
  { texte: "Il faut imaginer Sisyphe heureux.", auteur: "Albert Camus", theme: "Sagesse", partagee: true, ajout: date(1, 18) },
  { texte: "Le temps est un grand maître, dit-on. Le malheur est qu'il tue ses élèves.", auteur: "Hector Berlioz", theme: "Temps", ajout: date(4, 5) },
];

// Lecteurs de la communauté : ils ne peuvent pas se connecter (mot de passe aléatoire jamais affiché)
const LECTEURS = [
  { nom: "Sarra", email: "sarra@seed.carnet", citation: { texte: "Un lecteur vit mille vies avant de mourir. Celui qui ne lit jamais n'en vit qu'une.", auteur: "George R. R. Martin", theme: "Sagesse" } },
  { nom: "Yassine", email: "yassine@seed.carnet", citation: { texte: "La liberté commence où l'ignorance finit.", auteur: "Victor Hugo", theme: "Liberté" } },
  { nom: "Meriem", email: "meriem@seed.carnet", citation: { texte: "Aimer, ce n'est pas se regarder l'un l'autre, c'est regarder ensemble dans la même direction.", auteur: "Antoine de Saint-Exupéry", theme: "Amour" } },
  { nom: "Anis", email: "anis@seed.carnet", citation: { texte: "Le courage n'est pas l'absence de peur, mais la capacité de la vaincre.", auteur: "Nelson Mandela", theme: "Courage" } },
  { nom: "Nour", email: "nour@seed.carnet", citation: { texte: "L'amitié double les joies et réduit de moitié les peines.", auteur: "Francis Bacon", theme: "Amitié" } },
];

const CLUBS = [
  {
    nom: "Les Lecteurs du jeudi",
    description: "Un rendez-vous convivial pour discuter des grands classiques.",
    livreDuMois: "L'Étranger — Albert Camus",
    createur: "sarra@seed.carnet",
    membres: ["sarra@seed.carnet", "yassine@seed.carnet", "meriem@seed.carnet"],
    reunions: [{ jours: 6, lieu: "Médiathèque de Sousse", sujet: "Le soleil et l'absurde" }],
  },
  {
    nom: "Galaxie SF",
    description: "Science-fiction, fantasy et autres univers imaginaires.",
    livreDuMois: "Dune — Frank Herbert",
    createur: "anis@seed.carnet",
    membres: ["anis@seed.carnet", "nour@seed.carnet"],
    reunions: [{ jours: 13, lieu: "En ligne (visio)", sujet: "Écologie et pouvoir" }],
  },
];

const emailsSeed = [DEMO.email, ADMIN.email, ...LECTEURS.map((l) => l.email)];

// Supprime les anciennes données de démonstration, puis les recrée. Suppose la connexion déjà ouverte.
export async function peupler() {
  const anciens = await User.find({ email: { $in: emailsSeed } }).select("_id");
  const ids = anciens.map((u) => u._id);
  await Promise.all([
    Livre.deleteMany({ owner: { $in: ids } }),
    Citation.deleteMany({ owner: { $in: ids } }),
    Objectif.deleteMany({ owner: { $in: ids } }),
    Historique.deleteMany({ user: { $in: ids } }),
    Club.deleteMany({ createur: { $in: ids } }),
    Club.updateMany({}, { $pull: { membres: { $in: ids } } }),
  ]);
  await User.deleteMany({ _id: { $in: ids } });

  const hash = (mdp) => bcrypt.hash(mdp, 10);
  const demo = await User.create({ nom: DEMO.nom, email: DEMO.email, password: await hash(DEMO.motDePasse) });
  await User.create({ nom: ADMIN.nom, email: ADMIN.email, role: "admin", password: await hash(ADMIN.motDePasse) });
  const lecteurs = {};
  for (const l of LECTEURS) {
    lecteurs[l.email] = await User.create({ nom: l.nom, email: l.email, password: await hash(crypto.randomBytes(24).toString("hex")) });
  }

  // Livres et citations du compte de démo (dates de création réalistes)
  const livres = {};
  for (const { cle, ajout, fin, ...champs } of LIVRES) {
    const livre = await Livre.create({ ...champs, owner: demo._id, dateFin: fin, createdAt: ajout });
    if (cle) livres[cle] = livre._id;
  }
  for (const { livre, ajout, ...champs } of CITATIONS) {
    await Citation.create({ ...champs, livre: livre ? livres[livre] : null, owner: demo._id, createdAt: ajout });
  }

  await Objectif.create({ owner: demo._id, objectif: 10, rappelActif: true, rappelHeure: "20:00" });
  // Quelques lignes d'historique pour que les écrans ne soient pas vides au premier lancement
  const il = (n) => new Date(Date.now() - n * 3600000);
  await Historique.insertMany([
    { user: demo._id, action: "inscription", entite: "compte", libelle: demo.nom, createdAt: il(72) },
    { user: demo._id, action: "creation", entite: "livre", libelle: "Dune", detail: "Frank Herbert · 612 pages", createdAt: il(48) },
    { user: demo._id, action: "modification", entite: "livre", libelle: "Dune", detail: "statut : en-cours → termine", createdAt: il(30) },
    { user: demo._id, action: "creation", entite: "citation", libelle: "La peur tue l'esprit.", createdAt: il(24) },
    { user: demo._id, action: "connexion", entite: "compte", libelle: demo.nom, createdAt: il(2) },
  ]);

  // Citations partagées par les autres lecteurs (onglet « Communauté »)
  for (const l of LECTEURS) {
    await Citation.create({ ...l.citation, partagee: true, owner: lecteurs[l.email]._id });
  }

  // Clubs : la démo ne les a pas rejoints, pour pouvoir tester « Rejoindre »
  for (const c of CLUBS) {
    await Club.create({
      nom: c.nom,
      description: c.description,
      livreDuMois: c.livreDuMois,
      createur: lecteurs[c.createur]._id,
      membres: c.membres.map((e) => lecteurs[e]._id),
      reunions: c.reunions.map((r) => ({ date: dansJours(r.jours), lieu: r.lieu, sujet: r.sujet, creePar: lecteurs[c.createur]._id })),
    });
  }

  return { livres: LIVRES.length, citations: CITATIONS.length + LECTEURS.length, clubs: CLUBS.length, lecteurs: LECTEURS.length };
}

// Exécution en ligne de commande uniquement (pas à l'import)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { MONGO_URI, NODE_ENV } = process.env;
  if (!MONGO_URI) {
    console.error("MONGO_URI manquant (voir backend/.env.example).");
    process.exit(1);
  }
  if (NODE_ENV === "production" && !process.argv.includes("--force")) {
    console.error("Refusé en production (ajoutez --force si c'est voulu).");
    process.exit(1);
  }
  try {
    await mongoose.connect(MONGO_URI);
    const r = await peupler();
    console.log(`Données de départ créées : ${r.livres} livres, ${r.citations} citations, ${r.clubs} clubs, ${r.lecteurs} lecteurs.`);
    console.log(`Lecteur : ${DEMO.email} / ${DEMO.motDePasse}`);
    console.log(`Administrateur : ${ADMIN.email} / ${ADMIN.motDePasse}`);
  } catch (err) {
    console.error("Échec du seed :", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
