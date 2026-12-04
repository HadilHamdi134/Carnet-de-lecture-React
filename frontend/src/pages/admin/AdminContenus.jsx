import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";
import { formatDate } from "../../utils/helpers";

// Modération : citations partagées avec la communauté et clubs
export default function AdminContenus() {
  const [onglet, setOnglet] = useState("citations");
  const [citations, setCitations] = useState(null);
  const [clubs, setClubs] = useState(null);
  const [erreur, setErreur] = useState("");

  const charger = useCallback(() => {
    api.admin.citations().then(setCitations).catch((e) => setErreur(e.message));
    api.admin.clubs().then(setClubs).catch((e) => setErreur(e.message));
  }, []);
  useEffect(charger, [charger]);

  const retirer = async (fn, message) => {
    if (!window.confirm(message)) return;
    setErreur("");
    try {
      await fn();
      charger();
    } catch (e) {
      setErreur(e.message);
    }
  };

  return (
    <>
      <header>
        <p className="eyebrow">Administration</p>
        <h1>Modération</h1>
        <p className="muted">Retirez les contenus inappropriés partagés avec la communauté.</p>
      </header>

      <div className="tabs" role="tablist">
        {[["citations", `Citations partagées${citations ? ` (${citations.length})` : ""}`], ["clubs", `Clubs${clubs ? ` (${clubs.length})` : ""}`]].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={onglet === id} className={onglet === id ? "tab active" : "tab"} onClick={() => setOnglet(id)}>{label}</button>
        ))}
      </div>
      {erreur && <p className="error" role="alert">{erreur}</p>}

      {onglet === "citations" &&
        (!citations ? (
          <p className="muted" role="status">Chargement…</p>
        ) : citations.length === 0 ? (
          <p className="card muted center">Aucune citation partagée.</p>
        ) : (
          <div className="cards-grid">
            {citations.map((c) => (
              <figure key={c._id} className="citation-card">
                <blockquote>« {c.texte} »</blockquote>
                <figcaption>
                  <strong>{c.auteur || "Anonyme"}</strong>
                  <span className="muted"> — partagée par {c.owner?.nom ?? "compte supprimé"}{c.owner && ` (${c.owner.email})`}</span>
                </figcaption>
                <div>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => retirer(() => api.admin.supprimerCitation(c._id), "Supprimer cette citation ?")}>Supprimer</button>
                </div>
              </figure>
            ))}
          </div>
        ))}

      {onglet === "clubs" &&
        (!clubs ? (
          <p className="muted" role="status">Chargement…</p>
        ) : clubs.length === 0 ? (
          <p className="card muted center">Aucun club.</p>
        ) : (
          <div className="cards-grid">
            {clubs.map((c) => (
              <article key={c._id} className="card">
                <h2>{c.nom}</h2>
                <p className="muted">{c.description || "Pas de description."}</p>
                <p className="small">
                  👥 {c.nbMembres} membre{c.nbMembres > 1 ? "s" : ""} · 📅 {c.nbReunions} réunion{c.nbReunions > 1 ? "s" : ""}
                  <br />Créé par {c.createur?.nom ?? "—"} le {formatDate(c.createdAt.slice(0, 10))}
                </p>
                <div>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => retirer(() => api.admin.supprimerClub(c._id), `Supprimer le club « ${c.nom} » ?`)}>Supprimer</button>
                </div>
              </article>
            ))}
          </div>
        ))}
    </>
  );
}
