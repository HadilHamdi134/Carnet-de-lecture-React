import { useRef, useState } from "react";
import { GENRES, STATUT_LABELS } from "../utils/constants";

const VIDE = { titre: "", auteur: "", genre: "Roman", totalPages: "", statut: "a-lire" };

// Formulaire contrôlé : un seul objet d'état, mis à jour via [name]: value
// sansStatut : en édition, le statut se change dans la carte « Progression »
// (il est lié aux pages lues, le modifier ici créerait des incohérences).
export default function LivreForm({ initial = VIDE, onSubmit, onCancel, submitLabel = "Ajouter", sansStatut = false }) {
  const [form, setForm] = useState(initial);
  const [erreurs, setErreurs] = useState({});
  const titreRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const valider = () => {
    const err = {};
    if (!form.titre.trim()) err.titre = "Le titre est obligatoire.";
    if (!form.auteur.trim()) err.auteur = "L'auteur est obligatoire.";
    if (!(Number(form.totalPages) >= 1)) err.totalPages = "Indiquez un nombre de pages valide.";
    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = valider();
    setErreurs(err);
    if (Object.keys(err).length > 0) {
      titreRef.current?.focus();
      return;
    }
    // onSubmit peut être asynchrone (API) : false = échec, on garde la saisie
    const { statut, ...reste } = form;
    const ok = await onSubmit({
      ...reste,
      ...(sansStatut ? {} : { statut }),
      titre: form.titre.trim(),
      auteur: form.auteur.trim(),
      totalPages: Number(form.totalPages),
    });
    if (ok !== false) setForm(VIDE);
  };

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <div className="grid-2">
        <label>
          Titre
          <input ref={titreRef} name="titre" value={form.titre} onChange={handleChange} placeholder="Ex. L'Étranger" />
          {erreurs.titre && <span className="error">{erreurs.titre}</span>}
        </label>
        <label>
          Auteur
          <input name="auteur" value={form.auteur} onChange={handleChange} placeholder="Ex. Albert Camus" />
          {erreurs.auteur && <span className="error">{erreurs.auteur}</span>}
        </label>
        <label>
          Genre
          <select name="genre" value={form.genre} onChange={handleChange}>
            {Object.keys(GENRES).map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Nombre de pages
          <input type="number" min="1" name="totalPages" value={form.totalPages} onChange={handleChange} />
          {erreurs.totalPages && <span className="error">{erreurs.totalPages}</span>}
        </label>
        {!sansStatut && (
          <label>
            Statut
            <select name="statut" value={form.statut} onChange={handleChange}>
              {Object.entries(STATUT_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="row gap-s">
        <button type="submit" className="btn btn-primary">{submitLabel}</button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>Annuler</button>
        )}
      </div>
    </form>
  );
}
