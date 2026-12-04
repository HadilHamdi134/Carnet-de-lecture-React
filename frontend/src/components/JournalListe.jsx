import { memo } from "react";

const ICONES = { compte: "👤", livre: "📖", citation: "💬", club: "👥", objectif: "🎯", historique: "🗂️" };
const VERBES = { inscription: "Inscription", connexion: "Connexion", creation: "Création", modification: "Modification", suppression: "Suppression" };
const CLASSES = { creation: "tag-ok", inscription: "tag-ok", suppression: "tag-danger", connexion: "tag-a-lire" };

export const formatHeure = (iso) =>
  new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

// Liste d'activité, utilisée par l'historique du lecteur et par le journal de l'administrateur.
// `onDelete` : affiche un bouton de suppression ; `afficherUser` : montre l'auteur de l'action.
function JournalListe({ items, afficherUser = false, onDelete }) {
  if (items.length === 0) return <p className="card muted center">Aucune activité pour l'instant.</p>;
  return (
    <ul className="plain journal" aria-label="Journal d'activité">
      {items.map((h) => (
        <li key={h._id} className="journal-item">
          <span className="journal-icone" aria-hidden="true">{ICONES[h.entite] ?? "•"}</span>
          <div className="journal-corps">
            <div className="row gap-s wrap">
              <span className={`tag ${CLASSES[h.action] ?? ""}`}>{VERBES[h.action] ?? h.action}</span>
              <strong>{h.libelle || h.entite}</strong>
              {afficherUser && h.user && <span className="tag tag-en-cours">{h.user.nom}</span>}
            </div>
            <p className="small muted">
              {h.entite}
              {h.detail && ` · ${h.detail}`}
              {" · "}
              <time dateTime={h.createdAt}>{formatHeure(h.createdAt)}</time>
            </p>
          </div>
          {onDelete && (
            <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(h._id)} aria-label="Supprimer cette entrée">✕</button>
          )}
        </li>
      ))}
    </ul>
  );
}

export default memo(JournalListe);
