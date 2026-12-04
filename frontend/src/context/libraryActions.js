import { CITATIONS_DEMO, LIVRES_DEMO } from "../data/seed";
import { api, corpsCitation, corpsLivre, fromCitation, fromClub, fromLivre } from "../services/api";
import { clamp, today, uid } from "../utils/helpers";

// Mode local : objectif annuel, rappel quotidien et clubs sont stockés dans le navigateur.
// (En mode API, ces trois éléments sont enregistrés sur le serveur.)
export const creerActionsLocalesCommunes = (dispatch) => ({
  setObjectif: (objectif) => dispatch({ type: "SET_OBJECTIF", objectif }),
  setRappel: (payload) => dispatch({ type: "SET_RAPPEL", payload }),
  addClub: (data) =>
    dispatch({
      type: "ADD_CLUB",
      payload: { livreDuMois: "", reunions: [], membres: 1, joined: true, estCreateur: true, ...data, id: uid() },
    }),
  deleteClub: (id) => dispatch({ type: "DELETE_CLUB", id }),
  toggleClub: (id) => dispatch({ type: "TOGGLE_CLUB", id }),
  setLivreDuMois: (id, livre) => dispatch({ type: "SET_LIVRE_DU_MOIS", id, livre }),
  addReunion: (id, data) => dispatch({ type: "ADD_REUNION", id, payload: { ...data, id: uid() } }),
  deleteReunion: (id, reunionId) => dispatch({ type: "DELETE_REUNION", id, reunionId }),
});

// Mode local : les valeurs impures (id, date) sont générées ici, pas dans le reducer
export const creerActionsLocales = (dispatch) => ({
  ...creerActionsLocalesCommunes(dispatch),
  addLivre: (data) =>
    dispatch({
      type: "ADD_LIVRE",
      payload: { citationFavorite: "", note: 0, pagesLues: 0, dateFin: "", ...data, id: uid(), dateAjout: today() },
    }),
  updateLivre: (id, data) => dispatch({ type: "UPDATE_LIVRE", payload: { ...data, id } }),
  deleteLivre: (id) => dispatch({ type: "DELETE_LIVRE", id }),
  setPages: (id, pages) => dispatch({ type: "SET_PAGES", id, pages }),
  setStatut: (id, statut) => dispatch({ type: "SET_STATUT", id, statut, date: today() }),
  setNote: (id, note) => dispatch({ type: "SET_NOTE", id, note }),
  addCitation: (data) =>
    dispatch({
      type: "ADD_CITATION",
      payload: { partagee: false, favorite: false, ...data, id: uid(), date: today() },
    }),
  deleteCitation: (id) => dispatch({ type: "DELETE_CITATION", id }),
  togglePartage: (id) => dispatch({ type: "TOGGLE_PARTAGE", id }),
  toggleFavorite: (id) => dispatch({ type: "TOGGLE_FAVORITE", id }),
  chargerExemples: () =>
    dispatch({ type: "LOAD_DEMO", livres: LIVRES_DEMO, citations: CITATIONS_DEMO }),
});

// Mode API : chaque action appelle le serveur, puis met à jour l'état avec la réponse.
// Elles renvoient une Promise<boolean> (false = échec, message dans setErreur).
export function creerActionsApi(dispatch, getState, setErreur) {
  const run = async (fn) => {
    try {
      setErreur(null);
      await fn();
      return true;
    } catch (e) {
      setErreur(e.message);
      return false;
    }
  };
  const livre = (id) => getState().livres.find((l) => l.id === id);
  const citation = (id) => getState().citations.find((c) => c.id === id);

  const majLivre = (id, patch) =>
    run(async () => {
      const maj = fromLivre(await api.livres.update(id, patch));
      dispatch({ type: "UPDATE_LIVRE", payload: maj });
    });

  const basculer = (id, champ, type) => {
    const c = citation(id);
    if (!c) return Promise.resolve(false);
    return run(async () => {
      await api.citations.update(id, { [champ]: !c[champ] });
      dispatch({ type, id });
    });
  };

  const club = (id) => getState().clubs.find((c) => c.id === id);

  // Tape-t-on « 1 » puis « 12 » dans le champ objectif ? Un seul appel serveur, 500 ms après la dernière modification.
  let minuteur = null;
  const planifierSauvegarde = () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      const { objectif, rappel } = getState();
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(rappel.heure)) return; // champ heure vide en cours de saisie
      run(() => api.objectif.update({ objectif, rappelActif: rappel.actif, rappelHeure: rappel.heure }));
    }, 500);
  };
  // Le serveur renvoie le club à jour : on remplace l'ancien dans l'état
  const majClub = (appel) =>
    run(async () => dispatch({ type: "UPDATE_CLUB", payload: fromClub(await appel()) }));

  return {
    // Objectif et rappel : mise à jour immédiate de l'écran, puis sauvegarde groupée sur le serveur
    setObjectif: (objectif) => {
      dispatch({ type: "SET_OBJECTIF", objectif });
      planifierSauvegarde();
    },
    setRappel: (payload) => {
      dispatch({ type: "SET_RAPPEL", payload });
      if ("actif" in payload || "heure" in payload) planifierSauvegarde();
    },

    chargerClubs: () =>
      run(async () => dispatch({ type: "SET_CLUBS", clubs: (await api.clubs.list()).map(fromClub) })),
    addClub: (data) =>
      run(async () => dispatch({ type: "ADD_CLUB", payload: fromClub(await api.clubs.create(data)) })),
    deleteClub: (id) =>
      run(async () => {
        await api.clubs.remove(id);
        dispatch({ type: "DELETE_CLUB", id });
      }),
    toggleClub: (id) => {
      const c = club(id);
      if (!c) return Promise.resolve(false);
      return majClub(() => (c.joined ? api.clubs.quitter(id) : api.clubs.rejoindre(id)));
    },
    setLivreDuMois: (id, livre) => majClub(() => api.clubs.livreDuMois(id, livre)),
    addReunion: (id, data) => majClub(() => api.clubs.addReunion(id, data)),
    deleteReunion: (id, reunionId) => majClub(() => api.clubs.removeReunion(id, reunionId)),

    addLivre: (data) =>
      run(async () => {
        const l = fromLivre(await api.livres.create(corpsLivre(data)));
        dispatch({ type: "ADD_LIVRE", payload: l });
      }),
    updateLivre: (id, data) => majLivre(id, corpsLivre(data)),
    deleteLivre: (id) =>
      run(async () => {
        await api.livres.remove(id);
        dispatch({ type: "DELETE_LIVRE", id });
      }),
    setPages: (id, pages) => {
      const l = livre(id);
      if (!l) return Promise.resolve(false);
      const p = clamp(pages, 0, l.totalPages);
      // Un livre terminé dont on recule la page repasse « en cours »
      const patch = { pagesLues: p };
      if (l.statut === "termine" && p < l.totalPages) patch.statut = "en-cours";
      return majLivre(id, patch);
    },
    setStatut: (id, statut) => {
      const l = livre(id);
      if (!l) return Promise.resolve(false);
      const patch = { statut };
      if (statut === "a-lire") patch.pagesLues = 0;
      if (statut === "en-cours") patch.pagesLues = Math.min(l.pagesLues, l.totalPages - 1);
      return majLivre(id, patch);
    },
    setNote: (id, note) => majLivre(id, { note }),

    addCitation: (data) =>
      run(async () => {
        const c = fromCitation(await api.citations.create(corpsCitation(data)));
        dispatch({ type: "ADD_CITATION", payload: c });
      }),
    deleteCitation: (id) =>
      run(async () => {
        await api.citations.remove(id);
        dispatch({ type: "DELETE_CITATION", id });
      }),
    togglePartage: (id) => basculer(id, "partagee", "TOGGLE_PARTAGE"),
    toggleFavorite: (id) => basculer(id, "favorite", "TOGGLE_FAVORITE"),

    // Crée les exemples sur le serveur (les ids de démo ne sont pas des ObjectId valides)
    chargerExemples: () =>
      run(async () => {
        const ids = {};
        for (const demo of LIVRES_DEMO) {
          const cree = fromLivre(await api.livres.create(corpsLivre(demo)));
          ids[demo.id] = cree.id;
          dispatch({ type: "ADD_LIVRE", payload: cree });
        }
        for (const demo of CITATIONS_DEMO) {
          const body = corpsCitation({ ...demo, livreId: ids[demo.livreId] ?? null });
          const cree = fromCitation(await api.citations.create(body));
          dispatch({ type: "ADD_CITATION", payload: cree });
        }
      }),
  };
}
