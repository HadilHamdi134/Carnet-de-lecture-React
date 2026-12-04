import { clamp, today } from "../utils/helpers";
import { CLUBS_INITIAUX } from "../data/seed";

export const etatInitial = () => ({
  livres: [],
  citations: [],
  clubs: CLUBS_INITIAUX,
  objectif: 12,
  rappel: { actif: false, heure: "20:00", dernier: null },
});

// Garde la cohérence statut / pages / date de fin
function normaliser(livre) {
  const total = Math.max(1, Number(livre.totalPages) || 1);
  let pagesLues = clamp(Number(livre.pagesLues) || 0, 0, total);
  let { statut, dateFin } = livre;

  if (statut === "termine") {
    pagesLues = total;
    dateFin = dateFin || today();
  } else {
    dateFin = "";
    if (statut === "a-lire" && pagesLues > 0) statut = "en-cours";
    if (statut === "en-cours" && pagesLues >= total) {
      statut = "termine";
      pagesLues = total;
      dateFin = today();
    }
  }
  return { ...livre, totalPages: total, pagesLues, statut, dateFin };
}

const majLivre = (state, id, fn) => ({
  ...state,
  livres: state.livres.map((l) => (l.id === id ? normaliser(fn(l)) : l)),
});

// Reducer PUR : mêmes entrées -> même sortie (ids/dates fournis par les actions)
export function libraryReducer(state, action) {
  switch (action.type) {
    case "ADD_LIVRE":
      return { ...state, livres: [normaliser(action.payload), ...state.livres] };

    case "UPDATE_LIVRE":
      return majLivre(state, action.payload.id, (l) => ({ ...l, ...action.payload }));

    case "DELETE_LIVRE":
      return {
        ...state,
        livres: state.livres.filter((l) => l.id !== action.id),
        citations: state.citations.map((c) =>
          c.livreId === action.id ? { ...c, livreId: null } : c,
        ),
      };

    case "SET_PAGES":
      return majLivre(state, action.id, (l) => ({
        ...l,
        pagesLues: action.pages,
        statut: l.statut === "termine" && action.pages < l.totalPages ? "en-cours" : l.statut,
      }));

    case "SET_STATUT":
      return majLivre(state, action.id, (l) => ({
        ...l,
        statut: action.statut,
        pagesLues:
          action.statut === "a-lire"
            ? 0
            : action.statut === "en-cours"
              ? Math.min(l.pagesLues, l.totalPages - 1)
              : l.pagesLues,
        dateFin: action.statut === "termine" ? l.dateFin || action.date : "",
      }));

    case "SET_NOTE":
      return majLivre(state, action.id, (l) => ({ ...l, note: action.note }));

    case "ADD_CITATION":
      return { ...state, citations: [action.payload, ...state.citations] };

    case "DELETE_CITATION":
      return { ...state, citations: state.citations.filter((c) => c.id !== action.id) };

    case "TOGGLE_PARTAGE":
      return {
        ...state,
        citations: state.citations.map((c) =>
          c.id === action.id ? { ...c, partagee: !c.partagee } : c,
        ),
      };

    case "TOGGLE_FAVORITE":
      return {
        ...state,
        citations: state.citations.map((c) =>
          c.id === action.id ? { ...c, favorite: !c.favorite } : c,
        ),
      };

    case "SET_OBJECTIF":
      return { ...state, objectif: clamp(Number(action.objectif) || 0, 0, 365) };

    case "SET_RAPPEL":
      return { ...state, rappel: { ...state.rappel, ...action.payload } };

    case "ADD_CLUB":
      return { ...state, clubs: [...state.clubs, action.payload] };

    // Mode API : le serveur renvoie le club complet, on remplace l'ancien
    case "UPDATE_CLUB":
      return { ...state, clubs: state.clubs.map((c) => (c.id === action.payload.id ? action.payload : c)) };

    case "DELETE_CLUB":
      return { ...state, clubs: state.clubs.filter((c) => c.id !== action.id) };

    case "TOGGLE_CLUB":
      return {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === action.id
            ? { ...c, joined: !c.joined, membres: Math.max(0, c.membres + (c.joined ? -1 : 1)) }
            : c,
        ),
      };

    case "SET_LIVRE_DU_MOIS":
      return {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === action.id ? { ...c, livreDuMois: action.livre } : c,
        ),
      };

    case "ADD_REUNION":
      return {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === action.id ? { ...c, reunions: [...c.reunions, action.payload] } : c,
        ),
      };

    case "DELETE_REUNION":
      return {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === action.id
            ? { ...c, reunions: c.reunions.filter((r) => r.id !== action.reunionId) }
            : c,
        ),
      };

    case "LOAD_DEMO": {
      const idsL = new Set(state.livres.map((l) => l.id));
      const idsC = new Set(state.citations.map((c) => c.id));
      return {
        ...state,
        livres: [...state.livres, ...action.livres.filter((l) => !idsL.has(l.id))],
        citations: [...state.citations, ...action.citations.filter((c) => !idsC.has(c.id))],
      };
    }

    // Mode API : remplace les données par celles du serveur
    case "SET_DATA":
      return {
        ...state,
        livres: action.livres,
        citations: action.citations,
        clubs: action.clubs,
        objectif: action.objectif ?? state.objectif,
        // actif / heure viennent du serveur ; « dernier » (rappel déjà affiché aujourd'hui) reste propre à cet appareil
        rappel: { ...state.rappel, ...action.rappel },
      };

    case "SET_CLUBS":
      return { ...state, clubs: action.clubs };

    default:
      return state;
  }
}
