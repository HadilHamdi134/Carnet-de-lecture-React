import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useLibrary, useLibraryActions } from "../context/LibraryContext";
import { useToggle } from "../hooks/useToggle";
import ProgressBar from "../components/ProgressBar";
import StarRating from "../components/StarRating";
import LivreForm from "../components/LivreForm";
import CitationForm from "../components/CitationForm";
import CitationCard from "../components/CitationCard";
import { STATUT_LABELS, couleurGenre } from "../utils/constants";
import { formatDate, pourcentage } from "../utils/helpers";

export default function LivreDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { livres, citations } = useLibrary();
  const actions = useLibraryActions();
  const livre = livres.find((l) => l.id === id);

  if (!livre) {
    return (
      <section className="card center">
        <h1>Livre introuvable</h1>
        <Link className="btn btn-primary" to="/livres">Retour à mes livres</Link>
      </section>
    );
  }

  // key={livre.id} garantit un état local propre par livre
  return (
    <Detail
      key={livre.id}
      livre={livre}
      citations={citations.filter((c) => c.livreId === livre.id)}
      actions={actions}
      navigate={navigate}
    />
  );
}

function Detail({ livre, citations, actions, navigate }) {
  const [edition, toggleEdition, setEdition] = useToggle(false);
  const couleur = couleurGenre(livre.genre);
  const [citationFav, setCitationFav] = useState(livre.citationFavorite);
  const [enregistre, setEnregistre] = useState(false);
  const [pagesInput, setPagesInput] = useState(String(livre.pagesLues));
  const [sync, setSync] = useState(livre.pagesLues);

  // Resynchronise le champ si les pages changent ailleurs (boutons +10, statut…)
  if (sync !== livre.pagesLues) {
    setSync(livre.pagesLues);
    setPagesInput(String(livre.pagesLues));
  }

  const changerPages = (valeur) => {
    const n = Math.max(0, Math.min(livre.totalPages, Number(valeur) || 0));
    actions.setPages(livre.id, n);
  };

  const sauverCitation = async () => {
    const ok = await actions.updateLivre(livre.id, { citationFavorite: citationFav.trim() });
    if (ok === false) return;
    setEnregistre(true);
    setTimeout(() => setEnregistre(false), 2000);
  };

  const supprimer = async () => {
    if (window.confirm(`Supprimer « ${livre.titre} » ?`)) {
      const ok = await actions.deleteLivre(livre.id);
      if (ok !== false) navigate("/livres");
    }
  };

  return (
    <>
      <Link to="/livres">← Mes livres</Link>

      <section className="card detail-head" style={{ borderLeft: `8px solid ${couleur}` }}>
        <div>
          <h1>{livre.titre}</h1>
          <p className="muted">{livre.auteur} · {livre.genre} · {livre.totalPages} pages</p>
          <p className="small muted">
            Ajouté le {formatDate(livre.dateAjout)}
            {livre.dateFin && ` · Terminé le ${formatDate(livre.dateFin)}`}
          </p>
        </div>
        <div className="row gap-s">
          <button type="button" className="btn btn-small" onClick={toggleEdition}>
            {edition ? "Fermer" : "Modifier"}
          </button>
          <button type="button" className="btn btn-small btn-danger" onClick={supprimer}>Supprimer</button>
        </div>
      </section>

      {edition && (
        <LivreForm
          initial={{ titre: livre.titre, auteur: livre.auteur, genre: livre.genre, totalPages: livre.totalPages, statut: livre.statut }}
          sansStatut
          submitLabel="Enregistrer"
          onCancel={() => setEdition(false)}
          onSubmit={async (data) => {
            const ok = await actions.updateLivre(livre.id, data);
            if (ok !== false) setEdition(false);
            return ok;
          }}
        />
      )}

      <div className="grid-2">
        <section className="card">
          <h2>Progression</h2>
          <label>
            Statut
            <select value={livre.statut} onChange={(e) => actions.setStatut(livre.id, e.target.value)}>
              {Object.entries(STATUT_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>

          <ProgressBar valeur={pourcentage(livre.pagesLues, livre.totalPages)} couleur={couleur} label="Progression" />
          <p>
            <strong>{livre.pagesLues}</strong> / {livre.totalPages} pages ({pourcentage(livre.pagesLues, livre.totalPages)} %)
          </p>

          {livre.statut !== "termine" && (
            <div className="row gap-s wrap">
              <input
                type="number"
                min="0"
                max={livre.totalPages}
                className="input-small"
                value={pagesInput}
                onChange={(e) => setPagesInput(e.target.value)}
                onBlur={() => changerPages(pagesInput)}
                onKeyDown={(e) => e.key === "Enter" && changerPages(pagesInput)}
                aria-label="Page actuelle"
              />
              <button type="button" className="btn btn-small" onClick={() => changerPages(livre.pagesLues + 10)}>+10</button>
              <button type="button" className="btn btn-small" onClick={() => changerPages(livre.pagesLues + 25)}>+25</button>
              <button type="button" className="btn btn-small" onClick={() => actions.setStatut(livre.id, "termine")}>Terminé ✓</button>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Ma note</h2>
          <StarRating value={livre.note} onChange={(n) => actions.setNote(livre.id, n)} size="1.8rem" />
          <h2>Citation favorite</h2>
          <textarea
            rows="3"
            value={citationFav}
            onChange={(e) => setCitationFav(e.target.value)}
            placeholder="La phrase qui vous a marqué dans ce livre…"
          />
          <div className="row gap-s">
            <button type="button" className="btn btn-small btn-primary" onClick={sauverCitation}>Enregistrer</button>
            {enregistre && <span className="tag tag-ok" role="status">Enregistré ✓</span>}
          </div>
        </section>
      </div>

      <section>
        <h2>Citations de ce livre ({citations.length})</h2>
        <CitationForm
          livres={[livre]}
          livreIdInitial={livre.id}
          onSubmit={(data) => actions.addCitation(data)}
        />
        <div className="cards-grid">
          {citations.map((c) => (
            <CitationCard
              key={c.id}
              citation={c}
              livreTitre={livre.titre}
              onDelete={actions.deleteCitation}
              onTogglePartage={actions.togglePartage}
              onToggleFavorite={actions.toggleFavorite}
            />
          ))}
        </div>
      </section>
    </>
  );
}
