import { memo, useState } from "react";
import { partagerCarte, telechargerCarte } from "../utils/quoteCard";

// Utilisée pour mes citations (actions) et pour celles de la communauté (lecture seule).
// `titre` : petit libellé en capitales au-dessus de la citation (ex. « Citation du jour »).
function CitationCard({ citation, livreTitre, titre, onDelete, onTogglePartage, onToggleFavorite, lecteur }) {
  const { texte, auteur, theme, partagee, favorite } = citation;
  const [info, setInfo] = useState("");

  const donnees = { texte, auteur, livre: livreTitre };

  const handlePartage = async () => {
    try {
      const res = await partagerCarte(donnees);
      setInfo(res === "partage" ? "Partagé !" : "Texte copié dans le presse-papiers.");
    } catch {
      setInfo("Partage annulé.");
    }
    setTimeout(() => setInfo(""), 2500);
  };

  return (
    <figure className="citation-card">
      {titre && <p className="eyebrow eyebrow-peach">{titre}</p>}
      <blockquote>« {texte} »</blockquote>
      <figcaption>
        <strong>{auteur || "Anonyme"}</strong>
        {livreTitre && <span className="muted"> — {livreTitre}</span>}
      </figcaption>

      <div className="row gap-s wrap">
        {theme && <span className="tag">{theme}</span>}
        {partagee && <span className="tag tag-ok">Partagée</span>}
        {lecteur && <span className="tag tag-en-cours">par {lecteur}</span>}
      </div>

      <div className="row gap-s wrap">
        {onToggleFavorite && (
          <button
            type="button"
            className={favorite ? "btn btn-small btn-fav on" : "btn btn-small btn-fav"}
            onClick={() => onToggleFavorite(citation.id)}
            aria-pressed={favorite}
          >
            {favorite ? "♥ Favorite" : "♡ Favorite"}
          </button>
        )}
        {onTogglePartage && (
          <button type="button" className="btn btn-small" onClick={() => onTogglePartage(citation.id)}>
            {partagee ? "Ne plus partager" : "Partager"}
          </button>
        )}
        <button type="button" className="btn btn-small" onClick={() => telechargerCarte(donnees)}>
          ⬇ Image
        </button>
        <button type="button" className="btn btn-small" onClick={handlePartage}>
          ↗ Envoyer
        </button>
        {onDelete && (
          <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(citation.id)}>
            Supprimer
          </button>
        )}
      </div>
      {info && <small className="muted" role="status">{info}</small>}
    </figure>
  );
}

export default memo(CitationCard);
