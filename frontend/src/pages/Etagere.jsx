import { lazy, Suspense, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useReadingData } from "../hooks/useReadingData";
import { GENRES } from "../utils/constants";
import { citationsCandidates } from "../utils/portrait";
import { partagerCarte } from "../utils/quoteCard";

// Chargement différé : Three.js n'est téléchargé que sur cette page
const Etagere3D = lazy(() => import("../components/Etagere3D"));

export default function Etagere() {
  const { livres, citations } = useReadingData();
  const navigate = useNavigate();
  const [info, setInfo] = useState("");

  const termines = useMemo(
    () => livres.filter((l) => l.statut === "termine").sort((a, b) => a.dateFin.localeCompare(b.dateFin)),
    [livres],
  );
  const genresPresents = useMemo(() => new Set(termines.map((l) => l.genre)), [termines]);
  const preferee = useMemo(() => citationsCandidates(livres, citations)[0], [livres, citations]);

  const partager = async () => {
    try {
      const r = await partagerCarte(preferee);
      setInfo(r === "partage" ? "Partagé !" : "Texte copié.");
    } catch {
      setInfo("Partage annulé.");
    }
    setTimeout(() => setInfo(""), 2500);
  };

  return (
    <>
      <header>
        <h1>Mon étagère</h1>
        <p className="muted">
          {termines.length === 0
            ? "Terminez un livre pour le voir apparaître ici."
            : `${termines.length} livre${termines.length > 1 ? "s" : ""} terminé${termines.length > 1 ? "s" : ""}. La couleur dépend du genre, l'épaisseur du nombre de pages. Survolez un livre pour voir son titre, cliquez pour l'ouvrir.`}
        </p>
      </header>

      <Suspense fallback={<div className="etagere-wrap center muted">Chargement de l'étagère…</div>}>
        <Etagere3D
          livres={termines}
          onSelect={(l) => navigate(`/livres/${l.id}`)}
          onAjouter={() => navigate("/livres")}
        />
      </Suspense>

      <ul className="legend" aria-label="Légende des couleurs">
        {Object.entries(GENRES).filter(([genre]) => genresPresents.has(genre)).map(([genre, couleur]) => (
          <li key={genre}>
            <span className="swatch" style={{ background: couleur }} /> {genre}
          </li>
        ))}
      </ul>

      <section className="fav-quote" aria-labelledby="titre-fav">
        <p className="eyebrow eyebrow-peach" id="titre-fav">Ma citation préférée</p>
        {preferee ? (
          <>
            <blockquote>« {preferee.texte} »</blockquote>
            <div className="row between wrap gap-s">
              <span className="muted">{preferee.livre ?? preferee.auteur}</span>
              <span className="row gap-s">
                {info && <small className="muted" role="status">{info}</small>}
                <button type="button" className="btn btn-white" onClick={partager}>Partager</button>
              </span>
            </div>
          </>
        ) : (
          <p className="muted">
            Marquez une citation « ♥ Favorite » dans <Link to="/citations">Citations</Link> pour la voir ici.
          </p>
        )}
      </section>
    </>
  );
}
