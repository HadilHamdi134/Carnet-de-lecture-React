import { useMemo } from "react";
import { Link } from "react-router";
import { useLibrary, useLibraryActions } from "../context/LibraryContext";
import { useReadingData } from "../hooks/useReadingData";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/StatCard";
import ProgressBar from "../components/ProgressBar";
import ProgressRing from "../components/ProgressRing";
import CitationCard from "../components/CitationCard";
import { couleurGenre } from "../utils/constants";
import { jourDeLAnnee, pourcentage } from "../utils/helpers";

const CLASSES_PILULES = ["pill-peach", "pill-yellow", "pill-lav"];
const virgule = (n) => n.toFixed(1).replace(".", ",");
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Badges à afficher : les derniers débloqués, complétés par les plus proches à débloquer
function choisirBadges(badges, nombre = 3) {
  const debloques = badges.filter((b) => b.debloque).slice(-nombre);
  const aVenir = badges
    .filter((b) => !b.debloque)
    .sort((a, b) => b.valeur / b.cible - a.valeur / a.cible)
    .slice(0, nombre - debloques.length);
  return [...debloques, ...aVenir];
}

export default function Dashboard() {
  const { user } = useAuth();
  const { rappel } = useLibrary();
  const { chargerExemples } = useLibraryActions();
  const { livres, citations, stats, badges } = useReadingData();

  const prenom = user.nom.trim().split(/\s+/)[0];
  const dateDuJour = majuscule(
    new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }),
  );

  // Citation du jour : change chaque jour, stable pendant la journée
  const citationDuJour = useMemo(
    () => (citations.length ? citations[jourDeLAnnee() % citations.length] : null),
    [citations],
  );
  const badgesAffiches = useMemo(() => choisirBadges(badges), [badges]);

  if (livres.length === 0 && citations.length === 0) {
    return (
      <>
        <header>
          <p className="date">{dateDuJour}</p>
          <h1>Bonjour {prenom}</h1>
        </header>
        <section className="card center">
          <h2>Votre carnet est vide</h2>
          <p className="muted">Ajoutez votre premier livre ou chargez quelques exemples pour explorer l'application.</p>
          <div className="row gap-s center-row">
            <Link className="btn btn-primary" to="/livres">Ajouter un livre</Link>
            <button type="button" className="btn" onClick={chargerExemples}>Charger des exemples</button>
          </div>
        </section>
      </>
    );
  }

  const enCours = stats.enCours[0];
  const restant = enCours ? enCours.totalPages - enCours.pagesLues : 0;
  const maxGenre = stats.genres[0]?.nombre ?? 1;

  return (
    <>
      <header>
        <p className="date">{dateDuJour}</p>
        <h1>Bonjour {prenom}</h1>
      </header>

      <div className="hero-grid">
        {enCours ? (
          <Link to={`/livres/${enCours.id}`} className="hero-card reading">
            <span className="book-cover" style={{ "--cover": couleurGenre(enCours.genre) }} aria-hidden="true" />
            <div className="hero-body">
              <p className="eyebrow">En cours</p>
              <h2>{enCours.titre}</h2>
              <p className="muted">Page {enCours.pagesLues} / {enCours.totalPages}</p>
              <ProgressBar valeur={pourcentage(enCours.pagesLues, enCours.totalPages)} label={`Progression de ${enCours.titre}`} />
              <p className="small muted">
                Encore {restant} page{restant > 1 ? "s" : ""},{" "}
                {pourcentage(enCours.pagesLues, enCours.totalPages) >= 60
                  ? "vous y êtes presque"
                  : "une page à la fois"}
                {stats.enCours.length > 1 && ` · +${stats.enCours.length - 1} autre${stats.enCours.length > 2 ? "s" : ""} lecture${stats.enCours.length > 2 ? "s" : ""}`}
              </p>
            </div>
          </Link>
        ) : (
          <Link to="/livres" className="hero-card reading">
            <span className="book-cover empty" aria-hidden="true" />
            <div className="hero-body">
              <p className="eyebrow">En cours</p>
              <h2>Aucune lecture en cours</h2>
              <p className="muted">Choisissez votre prochain livre.</p>
            </div>
          </Link>
        )}

        <Link to="/defi" className="hero-card defi">
          <ProgressRing valeur={stats.terminesAnnee} total={stats.objectif} label={`${stats.terminesAnnee} livres terminés sur ${stats.objectif}`} />
          <div className="hero-body">
            <p className="eyebrow eyebrow-green">Défi {new Date().getFullYear()}</p>
            <h2>{stats.terminesAnnee} livre{stats.terminesAnnee > 1 ? "s" : ""} sur {stats.objectif}</h2>
            <p className="small muted">
              {stats.pagesLues.toLocaleString("fr-FR")} pages lues
              {stats.nbNotes > 0 && ` · note moy. ${virgule(stats.noteMoyenne)}`}
            </p>
          </div>
        </Link>
      </div>

      <section aria-labelledby="titre-badges">
        <div className="row between">
          <h3 id="titre-badges">Badges débloqués</h3>
          <Link className="small" to="/defi">Tout voir</Link>
        </div>
        <ul className="badge-pills">
          {badgesAffiches.map((b, i) => (
            <li key={b.id} className={b.debloque ? `pill ${CLASSES_PILULES[i % 3]}` : "pill pill-grey"}>
              {b.nom}
              {!b.debloque && <small> · à venir</small>}
            </li>
          ))}
        </ul>
      </section>

      <Link to="/defi" className="reminder">
        {rappel.actif
          ? `Rappel : lecture chaque jour à ${rappel.heure}`
          : "Activer un rappel de lecture quotidien"}
      </Link>

      <div className="grid-2">
        <section className="card">
          <h3>Répartition par genre</h3>
          {stats.genres.length === 0 ? (
            <p className="muted">Terminez un livre pour voir vos genres.</p>
          ) : (
            <ul className="bars">
              {stats.genres.map(({ genre, nombre }) => (
                <li key={genre}>
                  <span className="bar-label">{genre}</span>
                  <ProgressBar valeur={(nombre / maxGenre) * 100} couleur={couleurGenre(genre)} label={genre} />
                  <span className="bar-value">{nombre}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="stats-grid mini">
            <StatCard icone="✅" valeur={stats.termines} label="Terminés" />
            <StatCard icone="⭐" valeur={stats.nbNotes ? virgule(stats.noteMoyenne) : "—"} label="Note moy." />
            <StatCard icone="💬" valeur={citations.length} label="Citations" />
          </div>
        </section>

        {citationDuJour && (
          <section>
            <CitationCard
              citation={citationDuJour}
              titre="Citation du jour"
              livreTitre={livres.find((l) => l.id === citationDuJour.livreId)?.titre}
            />
          </section>
        )}
      </div>
    </>
  );
}
