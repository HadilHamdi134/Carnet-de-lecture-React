import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import JournalListe from "../components/JournalListe";
import Pagination from "../components/Pagination";

const ENTITES = ["livre", "citation", "club", "objectif", "compte"];
const ACTIONS = ["creation", "modification", "suppression", "connexion", "inscription"];

// Historique personnel : ce que j'ai fait dans l'application (données du serveur)
export default function Historique() {
  const [filtres, setFiltres] = useState({ entite: "", action: "" });
  const [page, setPage] = useState(1);
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");

  const charger = useCallback(() => {
    return api.historique
      .list({ ...filtres, page, limit: 15 })
      .then((d) => {
        setDonnees(d);
        setErreur("");
      })
      .catch((e) => setErreur(e.message));
  }, [filtres, page]);

  useEffect(() => {
    // Chargement asynchrone : la mise à jour d'état arrive après la réponse du serveur
    charger();
  }, [charger]);

  const changerFiltre = (e) => {
    setFiltres((p) => ({ ...p, [e.target.name]: e.target.value }));
    setPage(1);
  };

  const supprimer = async (id) => {
    await api.historique.remove(id).catch((e) => setErreur(e.message));
    charger();
  };
  const vider = async () => {
    if (!window.confirm("Effacer tout votre historique d'activité ?")) return;
    await api.historique.clear().catch((e) => setErreur(e.message));
    setPage(1);
    charger();
  };

  return (
    <>
      <header>
        <h1>Mon historique</h1>
        <p className="muted">Toutes vos actions dans le carnet : ajouts, modifications, suppressions et connexions.</p>
      </header>

      <div className="card row gap-m wrap">
        <label className="row gap-s inline-label">
          Type
          <select name="entite" value={filtres.entite} onChange={changerFiltre} aria-label="Filtrer par type">
            <option value="">Tous</option>
            {ENTITES.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </label>
        <label className="row gap-s inline-label">
          Action
          <select name="action" value={filtres.action} onChange={changerFiltre} aria-label="Filtrer par action">
            <option value="">Toutes</option>
            {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-danger btn-small" onClick={vider} disabled={!donnees?.total}>Vider l'historique</button>
      </div>

      {erreur && <p className="error" role="alert">{erreur}</p>}
      {!donnees ? (
        <p className="muted" role="status">Chargement…</p>
      ) : (
        <>
          <JournalListe items={donnees.items} onDelete={supprimer} />
          {donnees.total > 0 && <Pagination page={donnees.page} pages={donnees.pages} total={donnees.total} onChange={setPage} />}
        </>
      )}
    </>
  );
}
