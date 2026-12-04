import { useState } from "react";
import { THEMES } from "../utils/constants";

const VIDE = { texte: "", livreId: "", auteur: "", theme: "Sagesse", partagee: false };

export default function CitationForm({ livres, onSubmit, livreIdInitial = "" }) {
  const [form, setForm] = useState(() => {
    const livre = livres.find((l) => l.id === livreIdInitial);
    return { ...VIDE, livreId: livreIdInitial, auteur: livre?.auteur ?? "" };
  });
  const [erreur, setErreur] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: type === "checkbox" ? checked : value };
      // Choisir un livre pré-remplit l'auteur
      if (name === "livreId") {
        const livre = livres.find((l) => l.id === value);
        if (livre) next.auteur = livre.auteur;
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.texte.trim()) {
      setErreur("Écrivez le texte de la citation.");
      return;
    }
    setErreur("");
    // onSubmit peut être asynchrone (API) : false = échec, on garde la saisie
    const ok = await onSubmit({
      ...form,
      texte: form.texte.trim(),
      auteur: form.auteur.trim(),
      livreId: form.livreId || null,
    });
    if (ok !== false) setForm({ ...VIDE, livreId: form.livreId, auteur: form.auteur });
  };

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <label>
        Citation
        <textarea name="texte" rows="3" value={form.texte} onChange={handleChange} placeholder="« … »" />
        {erreur && <span className="error">{erreur}</span>}
      </label>
      <div className="grid-3">
        <label>
          Livre
          <select name="livreId" value={form.livreId} onChange={handleChange}>
            <option value="">— Aucun —</option>
            {livres.map((l) => (
              <option key={l.id} value={l.id}>{l.titre}</option>
            ))}
          </select>
        </label>
        <label>
          Auteur
          <input name="auteur" value={form.auteur} onChange={handleChange} />
        </label>
        <label>
          Thème
          <select name="theme" value={form.theme} onChange={handleChange}>
            {THEMES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="partagee" checked={form.partagee} onChange={handleChange} />
        Partager avec les autres lecteurs
      </label>
      <div>
        <button type="submit" className="btn btn-primary">Enregistrer la citation</button>
      </div>
    </form>
  );
}
