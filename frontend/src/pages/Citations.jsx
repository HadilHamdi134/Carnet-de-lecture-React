import { useEffect, useMemo, useState } from "react";
import { api, modeApi } from "../services/api";
import { useLibrary, useLibraryActions } from "../context/LibraryContext";
import { useAuth } from "../context/AuthContext";
import CitationForm from "../components/CitationForm";
import CitationCard from "../components/CitationCard";
import { CITATIONS_COMMUNAUTE } from "../data/seed";
import { THEMES } from "../utils/constants";

const CLASSEMENTS = { livre: "Par livre", auteur: "Par auteur", theme: "Par thème" };

export default function Citations() {
  const { user } = useAuth();
  const { livres, citations } = useLibrary();
  const actions = useLibraryActions();

  const [onglet, setOnglet] = useState("mes");
  const [classement, setClassement] = useState("livre");
  const [theme, setTheme] = useState("tous");
  const [recherche, setRecherche] = useState("");

  const titreDuLivre = (id) => livres.find((l) => l.id === id)?.titre;

  // Regroupement des citations (reduce) selon le classement choisi
  const groupes = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const filtrees = citations.filter(
      (c) =>
        (theme === "tous" || c.theme === theme) &&
        (!q || c.texte.toLowerCase().includes(q) || c.auteur.toLowerCase().includes(q)),
    );
    const cle = (c) =>
      classement === "livre"
        ? (livres.find((l) => l.id === c.livreId)?.titre ?? "Sans livre")
        : classement === "auteur"
          ? c.auteur || "Auteur inconnu"
          : c.theme || "Autre";
    const map = filtrees.reduce((acc, c) => {
      const k = cle(c);
      (acc[k] ??= []).push(c);
      return acc;
    }, {});
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b, "fr"));
  }, [citations, livres, classement, theme, recherche]);

  // Mode API : citations partagées par tous les lecteurs, chargées depuis le serveur
  const [serveur, setServeur] = useState({ items: [], chargement: false, erreur: "" });
  useEffect(() => {
    if (!modeApi || onglet !== "communaute") return undefined;
    let annule = false;
    setServeur((s) => ({ ...s, chargement: true, erreur: "" }));
    api.citations
      .communaute()
      .then((items) => !annule && setServeur({ items, chargement: false, erreur: "" }))
      .catch((e) => !annule && setServeur({ items: [], chargement: false, erreur: e.message }));
    return () => {
      annule = true;
    };
  }, [onglet, citations]);

  // Communauté : serveur (mode API) ou exemples + mes citations partagées (mode local)
  const communaute = useMemo(() => {
    if (modeApi) {
      const miens = new Set(citations.map((c) => c.id));
      return serveur.items
        .filter((d) => theme === "tous" || d.theme === theme)
        .map((d) => ({
          id: d._id,
          texte: d.texte,
          auteur: d.auteur,
          theme: d.theme,
          lecteur: miens.has(d._id) ? `${user.nom} (vous)` : "Un lecteur",
        }));
    }
    const miennes = citations
      .filter((c) => c.partagee)
      .map((c) => ({ ...c, livre: titreDuLivre(c.livreId), lecteur: `${user.nom} (vous)` }));
    return [...miennes, ...CITATIONS_COMMUNAUTE].filter((c) => theme === "tous" || c.theme === theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citations, livres, theme, user.nom, serveur.items]);

  return (
    <>
      <h1>Citations</h1>

      <div className="tabs" role="tablist">
        {[["mes", `Mes citations (${citations.length})`], ["communaute", "Communauté"]].map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={onglet === id}
            className={onglet === id ? "tab active" : "tab"}
            onClick={() => setOnglet(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card filters">
        {onglet === "mes" && (
          <>
            <input type="search" placeholder="Rechercher dans mes citations…" value={recherche} onChange={(e) => setRecherche(e.target.value)} aria-label="Rechercher" />
            <select value={classement} onChange={(e) => setClassement(e.target.value)} aria-label="Classer">
              {Object.entries(CLASSEMENTS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </>
        )}
        <select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Filtrer par thème">
          <option value="tous">Tous les thèmes</option>
          {THEMES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {onglet === "mes" ? (
        <>
          <CitationForm livres={livres} onSubmit={actions.addCitation} />
          {groupes.length === 0 ? (
            <p className="card muted center">Aucune citation pour l'instant.</p>
          ) : (
            groupes.map(([titre, liste]) => (
              <section key={titre}>
                <h2>{titre} <span className="muted">({liste.length})</span></h2>
                <div className="cards-grid">
                  {liste.map((c) => (
                    <CitationCard
                      key={c.id}
                      citation={c}
                      livreTitre={titreDuLivre(c.livreId)}
                      onDelete={actions.deleteCitation}
                      onTogglePartage={actions.togglePartage}
                      onToggleFavorite={actions.toggleFavorite}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      ) : (
        <div className="cards-grid">
          {serveur.erreur && <p className="card error">{serveur.erreur}</p>}
          {serveur.chargement && <p className="card muted center">Chargement…</p>}
          {communaute.length === 0 && !serveur.chargement ? (
            <p className="card muted center">Aucune citation partagée pour ce thème.</p>
          ) : (
            communaute.map((c) => (
              <CitationCard key={c.id} citation={c} livreTitre={c.livre} lecteur={c.lecteur} />
            ))
          )}
        </div>
      )}
    </>
  );
}
