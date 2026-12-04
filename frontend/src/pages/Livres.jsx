import { useCallback, useMemo, useState } from "react";
import { useLibrary, useLibraryActions } from "../context/LibraryContext";
import { useToggle } from "../hooks/useToggle";
import LivreCard from "../components/LivreCard";
import LivreForm from "../components/LivreForm";
import { GENRES, STATUT_LABELS } from "../utils/constants";

export default function Livres() {
  const { livres } = useLibrary();
  const { addLivre, deleteLivre } = useLibraryActions();
  const [formOuvert, toggleForm, setFormOuvert] = useToggle(false);

  const [filtres, setFiltres] = useState({ recherche: "", statut: "tous", genre: "tous", tri: "recent" });
  const handleFiltre = (e) => setFiltres((p) => ({ ...p, [e.target.name]: e.target.value }));

  // useCallback : référence stable => React.memo de LivreCard reste efficace
  const handleDelete = useCallback(
    (id) => {
      if (window.confirm("Supprimer ce livre de votre carnet ?")) deleteLivre(id);
    },
    [deleteLivre],
  );

  const handleAdd = async (data) => {
    const ok = await addLivre(data); // Promise<boolean> en mode API, undefined en mode local
    if (ok !== false) setFormOuvert(false);
    return ok;
  };

  // filter + sort mémoïsés
  const visibles = useMemo(() => {
    const q = filtres.recherche.trim().toLowerCase();
    const liste = livres.filter(
      (l) =>
        (filtres.statut === "tous" || l.statut === filtres.statut) &&
        (filtres.genre === "tous" || l.genre === filtres.genre) &&
        (!q || l.titre.toLowerCase().includes(q) || l.auteur.toLowerCase().includes(q)),
    );
    const tris = {
      recent: (a, b) => b.dateAjout.localeCompare(a.dateAjout),
      titre: (a, b) => a.titre.localeCompare(b.titre, "fr"),
      note: (a, b) => b.note - a.note,
    };
    return [...liste].sort(tris[filtres.tri]);
  }, [livres, filtres]);

  return (
    <>
      <div className="row between wrap">
        <h1>Mes livres <span className="muted">({livres.length})</span></h1>
        <button type="button" className="btn btn-primary" onClick={toggleForm}>
          {formOuvert ? "Fermer" : "+ Ajouter un livre"}
        </button>
      </div>

      {formOuvert && <LivreForm onSubmit={handleAdd} onCancel={() => setFormOuvert(false)} />}

      <div className="card filters">
        <input
          type="search"
          name="recherche"
          placeholder="Rechercher un titre, un auteur…"
          value={filtres.recherche}
          onChange={handleFiltre}
          aria-label="Rechercher"
        />
        <select name="statut" value={filtres.statut} onChange={handleFiltre} aria-label="Filtrer par statut">
          <option value="tous">Tous les statuts</option>
          {Object.entries(STATUT_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <select name="genre" value={filtres.genre} onChange={handleFiltre} aria-label="Filtrer par genre">
          <option value="tous">Tous les genres</option>
          {Object.keys(GENRES).map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <select name="tri" value={filtres.tri} onChange={handleFiltre} aria-label="Trier">
          <option value="recent">Plus récents</option>
          <option value="titre">Titre (A–Z)</option>
          <option value="note">Mieux notés</option>
        </select>
      </div>

      {visibles.length === 0 ? (
        <p className="card muted center">
          {livres.length === 0 ? "Aucun livre pour l'instant. Ajoutez votre première lecture !" : "Aucun livre ne correspond à vos filtres."}
        </p>
      ) : (
        <div className="cards-grid">
          {visibles.map((livre) => (
            <LivreCard key={livre.id} livre={livre} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </>
  );
}
