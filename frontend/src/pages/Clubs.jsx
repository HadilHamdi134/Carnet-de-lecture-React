import { useEffect, useMemo, useState } from "react";
import { useLibrary, useLibraryActions } from "../context/LibraryContext";
import { formatDate, today } from "../utils/helpers";

function ReunionForm({ onSubmit }) {
  const [form, setForm] = useState({ date: "", lieu: "", sujet: "" });
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.date) return;
    // En mode API, l'action renvoie false si le serveur a refusé : on garde alors la saisie
    if ((await onSubmit(form)) !== false) setForm({ date: "", lieu: "", sujet: "" });
  };
  return (
    <form className="row gap-s wrap" onSubmit={handleSubmit}>
      <input type="date" name="date" min={today()} value={form.date} onChange={handleChange} required aria-label="Date de la réunion" />
      <input name="lieu" placeholder="Lieu" value={form.lieu} onChange={handleChange} aria-label="Lieu" />
      <input name="sujet" placeholder="Sujet" value={form.sujet} onChange={handleChange} aria-label="Sujet" />
      <button type="submit" className="btn btn-small">+ Réunion</button>
    </form>
  );
}

function ClubCard({ club, livres, actions }) {
  const [livreDuMois, setLivreDuMois] = useState(club.livreDuMois);
  // Resynchronise le champ si le livre du mois change côté serveur (autre membre)
  useEffect(() => setLivreDuMois(club.livreDuMois), [club.livreDuMois]);

  // Réunions triées par date ; passées / à venir
  const reunions = useMemo(
    () => [...club.reunions].sort((a, b) => a.date.localeCompare(b.date)),
    [club.reunions],
  );
  const aujourdhui = today();

  return (
    <article className="card club">
      <header className="row between wrap">
        <div>
          <h2>{club.nom}</h2>
          <p className="muted">{club.description}</p>
          <span className="tag">👥 {club.membres} membre{club.membres > 1 ? "s" : ""}</span>
        </div>
        <div className="row gap-s wrap">
          <button
            type="button"
            className={club.joined ? "btn" : "btn btn-primary"}
            onClick={() => actions.toggleClub(club.id)}
          >
            {club.joined ? "Quitter le club" : "Rejoindre"}
          </button>
          {club.estCreateur && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => window.confirm(`Supprimer le club « ${club.nom} » pour tous ses membres ?`) && actions.deleteClub(club.id)}
            >
              Supprimer le club
            </button>
          )}
        </div>
      </header>

      <div className="book-month">
        <strong>📖 Livre du mois :</strong>{" "}
        {club.joined ? (
          <span className="row gap-s wrap">
            <input
              list={`livres-${club.id}`}
              value={livreDuMois}
              onChange={(e) => setLivreDuMois(e.target.value)}
              onBlur={() => livreDuMois.trim() !== club.livreDuMois && actions.setLivreDuMois(club.id, livreDuMois.trim())}
              placeholder="Titre — Auteur"
              aria-label="Livre du mois"
            />
            <datalist id={`livres-${club.id}`}>
              {livres.map((l) => (
                <option key={l.id} value={`${l.titre} — ${l.auteur}`} />
              ))}
            </datalist>
          </span>
        ) : (
          <span>{club.livreDuMois || "À définir"}</span>
        )}
      </div>

      <h3>Calendrier des réunions</h3>
      {reunions.length === 0 ? (
        <p className="muted small">Aucune réunion planifiée.</p>
      ) : (
        <ul className="plain meetings">
          {reunions.map((r) => (
            <li key={r.id} className={r.date < aujourdhui ? "past" : ""}>
              <span className="meeting-date">📅 {formatDate(r.date)}</span>
              <span>{r.sujet || "Réunion"}{r.lieu && ` · ${r.lieu}`}</span>
              {r.date < aujourdhui && <span className="tag">Passée</span>}
              {club.joined && (
                <button type="button" className="btn btn-small btn-danger" onClick={() => actions.deleteReunion(club.id, r.id)} aria-label="Supprimer la réunion">✕</button>
              )}
            </li>
          ))}
        </ul>
      )}

      {club.joined && <ReunionForm onSubmit={(data) => actions.addReunion(club.id, data)} />}
    </article>
  );
}

export default function Clubs() {
  const { clubs, livres } = useLibrary();
  const actions = useLibraryActions();
  const [form, setForm] = useState({ nom: "", description: "" });

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  // Mode API : les clubs sont partagés, on récupère les changements faits par les autres membres
  useEffect(() => {
    actions.chargerClubs?.();
  }, [actions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nom.trim()) return;
    const ok = await actions.addClub({ nom: form.nom.trim(), description: form.description.trim() });
    if (ok !== false) setForm({ nom: "", description: "" });
  };

  const mesClubs = clubs.filter((c) => c.joined);
  const autres = clubs.filter((c) => !c.joined);

  return (
    <>
      <h1>Clubs de lecture</h1>

      <form className="card form" onSubmit={handleSubmit}>
        <h2>Créer un club</h2>
        <div className="grid-2">
          <label>
            Nom du club
            <input name="nom" value={form.nom} onChange={handleChange} required />
          </label>
          <label>
            Description
            <input name="description" value={form.description} onChange={handleChange} />
          </label>
        </div>
        <div><button type="submit" className="btn btn-primary">Créer le club</button></div>
      </form>

      <h2>Mes clubs ({mesClubs.length})</h2>
      {mesClubs.length === 0 ? (
        <p className="card muted center">Vous n'avez rejoint aucun club.</p>
      ) : (
        mesClubs.map((c) => <ClubCard key={c.id} club={c} livres={livres} actions={actions} />)
      )}

      <h2>Clubs à découvrir</h2>
      {autres.length === 0 ? (
        <p className="card muted center">Vous avez rejoint tous les clubs disponibles.</p>
      ) : (
        autres.map((c) => <ClubCard key={c.id} club={c} livres={livres} actions={actions} />)
      )}
    </>
  );
}
