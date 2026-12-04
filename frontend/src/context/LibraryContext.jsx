import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { etatInitial, libraryReducer } from "./libraryReducer";
import { creerActionsApi, creerActionsLocales } from "./libraryActions";
import { api, fromCitation, fromClub, fromLivre, modeApi } from "../services/api";

// Trois contextes : état (change souvent), actions (stable), statut réseau (mode API).
// Les composants qui ne font qu'agir ne se re-rendent pas à chaque changement d'état.
const LibraryStateContext = createContext(null);
const LibraryActionsContext = createContext(null);
const LibraryStatusContext = createContext(null);

const cleStockage = (userId) => `carnet:data:${userId}`;

// En mode API, livres et citations viennent du serveur : on ne garde en local
// que « dernier » (date du dernier rappel affiché sur cet appareil).
const sansDonneesServeur = (s) => (modeApi ? { ...s, livres: [], citations: [], clubs: [] } : s);

function charger(userId) {
  try {
    const raw = localStorage.getItem(cleStockage(userId));
    if (raw) return sansDonneesServeur({ ...etatInitial(), ...JSON.parse(raw) });
  } catch {
    /* données corrompues : on repart de zéro */
  }
  return etatInitial();
}

export function LibraryProvider({ userId, children }) {
  const [state, dispatch] = useReducer(libraryReducer, userId, charger);
  const [chargement, setChargement] = useState(modeApi);
  const [erreur, setErreur] = useState(null);

  // Persistance automatique (useEffect)
  useEffect(() => {
    localStorage.setItem(cleStockage(userId), JSON.stringify(sansDonneesServeur(state)));
  }, [state, userId]);

  // useRef : les actions API lisent toujours l'état le plus récent sans changer de référence
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  // Mode API : chargement initial des livres, citations et clubs
  useEffect(() => {
    if (!modeApi) return undefined;
    let annule = false;
    Promise.all([api.livres.list(), api.citations.list(), api.clubs.list(), api.objectif.get()])
      .then(([livres, citations, clubs, obj]) => {
        if (annule) return;
        dispatch({
          type: "SET_DATA",
          livres: livres.map(fromLivre),
          citations: citations.map(fromCitation),
          clubs: clubs.map(fromClub),
          objectif: obj.objectif,
          rappel: { actif: obj.rappelActif, heure: obj.rappelHeure },
        });
      })
      .catch((e) => !annule && setErreur(e.message))
      .finally(() => !annule && setChargement(false));
    return () => {
      annule = true;
    };
  }, []);

  const actions = useMemo(
    () =>
      modeApi
        ? creerActionsApi(dispatch, () => stateRef.current, setErreur)
        : creerActionsLocales(dispatch),
    [],
  );

  const statut = useMemo(
    () => ({ chargement, erreur, effacerErreur: () => setErreur(null) }),
    [chargement, erreur],
  );

  if (chargement) {
    return (
      <div className="auth-page">
        <p role="status">Chargement de votre carnet…</p>
      </div>
    );
  }

  return (
    <LibraryActionsContext value={actions}>
      <LibraryStatusContext value={statut}>
        <LibraryStateContext value={state}>{children}</LibraryStateContext>
      </LibraryStatusContext>
    </LibraryActionsContext>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryStateContext);
  if (!ctx) throw new Error("useLibrary doit être utilisé dans <LibraryProvider>");
  return ctx;
}

export function useLibraryActions() {
  const ctx = useContext(LibraryActionsContext);
  if (!ctx) throw new Error("useLibraryActions doit être utilisé dans <LibraryProvider>");
  return ctx;
}

export function useLibraryStatus() {
  const ctx = useContext(LibraryStatusContext);
  if (!ctx) throw new Error("useLibraryStatus doit être utilisé dans <LibraryProvider>");
  return ctx;
}
