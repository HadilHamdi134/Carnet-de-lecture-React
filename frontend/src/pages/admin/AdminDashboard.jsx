import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../../services/api";
import { STATUT_LABELS, couleurGenre } from "../../utils/constants";
import StatCard from "../../components/StatCard";
import MiniBars from "../../components/MiniBars";
import ProgressBar from "../../components/ProgressBar";
import JournalListe from "../../components/JournalListe";

// Tableau de bord administrateur : vue d'ensemble de la plateforme
export default function AdminDashboard() {
  const [s, setS] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    api.admin.stats().then(setS).catch((e) => setErreur(e.message));
  }, []);

  if (erreur) return <p className="error" role="alert">{erreur}</p>;
  if (!s) return <p className="muted" role="status">Chargement des statistiques…</p>;

  const totalLivres = s.livres.total || 1;
  return (
    <>
      <header>
        <p className="eyebrow">Administration</p>
        <h1>Tableau de bord</h1>
        <p className="muted">Vue d'ensemble de la plateforme.</p>
      </header>

      <section className="stats-grid" aria-label="Chiffres clés">
        <StatCard icone="👥" valeur={s.utilisateurs.total} label={`Utilisateurs (${s.utilisateurs.admins} admin)`} />
        <StatCard icone="📖" valeur={s.livres.total} label="Livres" />
        <StatCard icone="📄" valeur={s.livres.pagesLues.toLocaleString("fr-FR")} label="Pages lues" />
        <StatCard icone="💬" valeur={`${s.citations.total}`} label={`Citations (${s.citations.partagees} partagées)`} />
        <StatCard icone="🎭" valeur={s.clubs.total} label={`Clubs (${s.clubs.membres} adhésions)`} />
      </section>

      <div className="grid-2">
        <section className="card"><MiniBars data={s.inscriptions} titre="Inscriptions — 7 derniers jours" /></section>
        <section className="card"><MiniBars data={s.activite} titre="Actions enregistrées — 7 derniers jours" /></section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Livres par statut</h2>
          {Object.keys(STATUT_LABELS).map((st) => (
            <div key={st} className="stat-line">
              <span>{STATUT_LABELS[st]} <strong>{s.livres.parStatut[st] ?? 0}</strong></span>
              <ProgressBar valeur={((s.livres.parStatut[st] ?? 0) / totalLivres) * 100} label={STATUT_LABELS[st]} />
            </div>
          ))}
        </section>
        <section className="card">
          <h2>Genres les plus lus</h2>
          {s.livres.parGenre.length === 0 ? (
            <p className="muted">Aucun livre.</p>
          ) : (
            s.livres.parGenre.map((g) => (
              <div key={g.genre} className="stat-line">
                <span>{g.genre} <strong>{g.n}</strong></span>
                <ProgressBar valeur={(g.n / totalLivres) * 100} couleur={couleurGenre(g.genre)} label={g.genre} />
              </div>
            ))
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Meilleurs lecteurs</h2>
          {s.topLecteurs.length === 0 ? (
            <p className="muted">Aucun livre terminé.</p>
          ) : (
            <ul className="plain">
              {s.topLecteurs.map((t, i) => (
                <li key={t.nom + i} className="row between">
                  <span>{i + 1}. {t.nom}</span>
                  <strong>{t.termines} terminé{t.termines > 1 ? "s" : ""}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="row between">
            <h2>Activité récente</h2>
            <Link className="btn btn-small" to="/admin/historique">Tout voir</Link>
          </div>
          <JournalListe items={s.recents} afficherUser />
        </section>
      </div>
    </>
  );
}
