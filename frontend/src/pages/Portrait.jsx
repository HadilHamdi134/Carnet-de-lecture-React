import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useReadingData } from "../hooks/useReadingData";
import ProgressBar from "../components/ProgressBar";
import { partagerCarte, telechargerCarte } from "../utils/quoteCard";
import { citationsCandidates } from "../utils/portrait";

export default function Portrait() {
  const { user } = useAuth();
  const { livres, citations, portrait, stats } = useReadingData();
  const [choix, setChoix] = useState(0);
  const [info, setInfo] = useState("");

  // Citations candidates pour la carte : favorites + citation favorite de chaque livre
  const candidates = useMemo(() => citationsCandidates(livres, citations), [livres, citations]);

  const carte = candidates[Math.min(choix, candidates.length - 1)];
  const maxTheme = portrait.themes[0]?.nombre ?? 1;
  const maxMot = portrait.mots[0]?.nombre ?? 1;

  const partager = async () => {
    try {
      const r = await partagerCarte(carte);
      setInfo(r === "partage" ? "Partagé !" : "Texte copié dans le presse-papiers.");
    } catch {
      setInfo("Partage annulé.");
    }
    setTimeout(() => setInfo(""), 2500);
  };

  if (livres.length === 0 && citations.length === 0) {
    return (
      <section className="card center">
        <h1>Portrait de lecteur</h1>
        <p>Ajoutez des livres et des citations : votre portrait se dessinera tout seul.</p>
        <Link className="btn btn-primary" to="/livres">Ajouter un livre</Link>
      </section>
    );
  }

  return (
    <>
      <h1>Portrait de lecteur</h1>

      <section className="card portrait-head">
        <span className="portrait-emoji" aria-hidden="true">🪞</span>
        <div>
          <h2>{user.nom}, {portrait.titre}</h2>
          <p className="muted">
            {stats.termines} livre{stats.termines > 1 ? "s" : ""} terminé{stats.termines > 1 ? "s" : ""} · {stats.pagesLues.toLocaleString("fr-FR")} pages · {citations.length} citation{citations.length > 1 ? "s" : ""}
          </p>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Thèmes récurrents</h2>
          {portrait.themes.length === 0 ? (
            <p className="muted">Enregistrez des citations avec un thème.</p>
          ) : (
            <ul className="bars">
              {portrait.themes.map(({ theme, nombre }) => (
                <li key={theme}>
                  <span className="bar-label">{theme}</span>
                  <ProgressBar valeur={(nombre / maxTheme) * 100} label={theme} />
                  <span className="bar-value">{nombre}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Auteurs favoris</h2>
          {portrait.auteurs.length === 0 ? (
            <p className="muted">Pas encore d'auteur favori.</p>
          ) : (
            <ol className="ranking">
              {portrait.auteurs.map(({ auteur, score }) => (
                <li key={auteur}>
                  <strong>{auteur}</strong> <span className="muted small">({score} pt{score > 1 ? "s" : ""})</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Mots favoris</h2>
        {portrait.mots.length === 0 ? (
          <p className="muted">Vos citations révéleront vos mots préférés.</p>
        ) : (
          <p className="word-cloud">
            {portrait.mots.map(({ mot, nombre }) => (
              <span key={mot} style={{ fontSize: `${1 + (nombre / maxMot) * 1.4}rem`, opacity: 0.6 + (nombre / maxMot) * 0.4 }}>
                {mot}
              </span>
            ))}
          </p>
        )}
      </section>

      <section className="card">
        <h2>Carte de ma citation favorite</h2>
        {candidates.length === 0 ? (
          <p className="muted">
            Marquez une citation « ♥ Favorite » dans <Link to="/citations">Citations</Link>, ou renseignez la citation favorite d'un livre.
          </p>
        ) : (
          <>
            {candidates.length > 1 && (
              <label>
                Choisir la citation
                <select value={choix} onChange={(e) => setChoix(Number(e.target.value))}>
                  {candidates.map((c, i) => (
                    <option key={i} value={i}>{c.texte.slice(0, 70)}{c.texte.length > 70 ? "…" : ""}</option>
                  ))}
                </select>
              </label>
            )}
            <figure className="quote-preview">
              <blockquote>« {carte.texte} »</blockquote>
              <figcaption>— {carte.auteur || "Anonyme"}{carte.livre && `, ${carte.livre}`}</figcaption>
            </figure>
            <div className="row gap-s wrap">
              <button type="button" className="btn btn-primary" onClick={() => telechargerCarte(carte)}>⬇ Télécharger l'image</button>
              <button type="button" className="btn" onClick={partager}>↗ Partager</button>
              {info && <span className="muted small" role="status">{info}</span>}
            </div>
          </>
        )}
      </section>
    </>
  );
}
