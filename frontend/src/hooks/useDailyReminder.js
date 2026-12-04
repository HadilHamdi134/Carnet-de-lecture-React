import { useEffect, useRef, useState } from "react";
import { useLibrary, useLibraryActions } from "../context/LibraryContext";
import { today } from "../utils/helpers";

// Rappel quotidien de lecture : useEffect + setInterval avec nettoyage (cleanup).
// Retourne le message à afficher (ou null) et une fonction pour le fermer.
export function useDailyReminder() {
  const { rappel, livres } = useLibrary();
  const { setRappel } = useLibraryActions();
  const [message, setMessage] = useState(null);

  // useRef : toujours la dernière version sans relancer l'intervalle
  const dernier = useRef(rappel);
  const livresRef = useRef(livres);
  useEffect(() => {
    dernier.current = rappel;
    livresRef.current = livres;
  });

  useEffect(() => {
    if (!rappel.actif) return undefined;

    const verifier = () => {
      const { actif, heure, dernier: dejaFait } = dernier.current;
      const maintenant = new Date();
      const hhmm = `${String(maintenant.getHours()).padStart(2, "0")}:${String(maintenant.getMinutes()).padStart(2, "0")}`;
      if (!actif || dejaFait === today() || hhmm < heure) return;

      const enCours = livresRef.current.find((l) => l.statut === "en-cours");
      const texte = enCours
        ? `C'est l'heure de lire ! Reprenez « ${enCours.titre} » (page ${enCours.pagesLues}/${enCours.totalPages}).`
        : "C'est l'heure de lire ! Choisissez un livre et lisez quelques pages.";

      setMessage(texte);
      setRappel({ dernier: today() });
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Carnet de lecture", { body: texte });
      }
    };

    verifier();
    const id = setInterval(verifier, 30_000);
    return () => clearInterval(id);
    // l'heure en dépendance : modifier l'heure relance aussitôt la vérification
  }, [rappel.actif, rappel.heure, setRappel]);

  return { message, fermer: () => setMessage(null) };
}
