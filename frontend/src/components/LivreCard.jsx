import { memo } from "react";
import { Link } from "react-router";
import ProgressBar from "./ProgressBar";
import StarRating from "./StarRating";
import { STATUT_LABELS, couleurGenre } from "../utils/constants";
import { pourcentage } from "../utils/helpers";

// React.memo : ne se re-rend que si ses props changent
function LivreCard({ livre, onDelete }) {
  const { id, titre, auteur, genre, statut, pagesLues, totalPages, note } = livre;
  const couleur = couleurGenre(genre);

  return (
    <article className="livre-card">
      <span className="book-cover small-cover" style={{ "--cover": couleur }} aria-hidden="true" />
      <div className="livre-body">
        <header>
          <h3>
            <Link to={`/livres/${id}`}>{titre}</Link>
          </h3>
          <p className="muted">{auteur}</p>
        </header>

        <div className="row gap-s wrap">
          <span className={`tag tag-${statut}`}>{STATUT_LABELS[statut]}</span>
          <span className="tag tag-genre" style={{ "--cover": couleur }}>{genre}</span>
        </div>

        {/* Rendu conditionnel selon le statut */}
        {statut === "a-lire" ? (
          <p className="muted small">{totalPages} pages</p>
        ) : (
          <div>
            <ProgressBar valeur={pourcentage(pagesLues, totalPages)} label={`Progression de ${titre}`} />
            <small className="muted">
              {pagesLues} / {totalPages} pages · {pourcentage(pagesLues, totalPages)} %
            </small>
          </div>
        )}

        {statut === "termine" && <StarRating value={note} readOnly />}

        <footer className="row gap-s">
          <Link className="btn btn-small" to={`/livres/${id}`}>Ouvrir</Link>
          <button
            type="button"
            className="btn btn-small btn-danger"
            onClick={() => onDelete(id)}
            aria-label={`Supprimer ${titre}`}
          >
            Supprimer
          </button>
        </footer>
      </div>
    </article>
  );
}

export default memo(LivreCard);
