import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";
import JournalListe from "../../components/JournalListe";
import Pagination from "../../components/Pagination";

const ENTITES = ["livre", "citation", "club", "objectif", "compte"];
const ACTIONS = ["creation", "modification", "suppression", "connexion", "inscription"];

// Journal global : toutes les actions de tous les utilisateurs
export default function AdminHistorique() {
  const [users, setUsers] = useState([]);
  const [filtres, setFiltres] = useState({ user: "", entite: "", action: "" });
  const [page, setPage] = useState(1);
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    api.admin.utilisateurs().then(setUsers).catch(() => {});
  }, []);

  const charger = useCallback(
    () => api.admin.historique({ ...filtres, page, limit: 20 }).then((d) => { setDonnees(d); setErreur(""); }).catch((e) => setErreur(e.message)),
    [filtres, page],
  );
  useEffect(() => {
    charger();
  }, [charger]);

  const changer = (e) => {
    setFiltres((p) => ({ ...p, [e.target.name]: e.target.value }));
    setPage(1);
  };

  return (
    <>
      <header>
        <p className="eyebrow">Administration</p>
        <h1>Journal d'activité</h1>
        <p className="muted">Toutes les actions des utilisateurs de la plateforme.</p>
      </header>

      <div className="card row gap-m wrap">
        <label className="row gap-s inline-label">
          Utilisateur
          <select name="user" value={filtres.user} onChange={changer} aria-label="Filtrer par utilisateur">
            <option value="">Tous</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.nom}</option>)}
          </select>
        </label>
        <label className="row gap-s inline-label">
          Type
          <select name="entite" value={filtres.entite} onChange={changer} aria-label="Filtrer par type">
            <option value="">Tous</option>
            {ENTITES.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </label>
        <label className="row gap-s inline-label">
          Action
          <select name="action" value={filtres.action} onChange={changer} aria-label="Filtrer par action">
            <option value="">Toutes</option>
            {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
      </div>

      {erreur && <p className="error" role="alert">{erreur}</p>}
      {!donnees ? (
        <p className="muted" role="status">Chargement…</p>
      ) : (
        <>
          <JournalListe items={donnees.items} afficherUser />
          {donnees.total > 0 && <Pagination page={donnees.page} pages={donnees.pages} total={donnees.total} onChange={setPage} />}
        </>
      )}
    </>
  );
}
