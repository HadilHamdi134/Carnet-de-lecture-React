import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Register() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nom: "", email: "", motDePasse: "", confirmation: "" });
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.nom.trim().length < 2) return setErreur("Le nom doit contenir au moins 2 caractères.");
    if (form.motDePasse.length < 8) return setErreur("Le mot de passe doit contenir au moins 8 caractères.");
    if (form.motDePasse !== form.confirmation) return setErreur("Les mots de passe ne correspondent pas.");

    setErreur("");
    setChargement(true);
    try {
      await register(form); // le mot de passe est haché (PBKDF2 + sel, ou bcrypt côté API) avant stockage
      navigate("/", { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  };

  return (
    <AuthLayout>
      <form className="card form auth-card" onSubmit={handleSubmit}>
        <h2>Commencer mon carnet</h2>
        <label>
          Nom
          <input name="nom" value={form.nom} onChange={handleChange} required autoComplete="name" />
        </label>
        <label>
          E-mail
          <input type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" />
        </label>
        <label>
          Mot de passe (8 caractères min.)
          <input type="password" name="motDePasse" value={form.motDePasse} onChange={handleChange} required autoComplete="new-password" />
        </label>
        <label>
          Confirmer le mot de passe
          <input type="password" name="confirmation" value={form.confirmation} onChange={handleChange} required autoComplete="new-password" />
        </label>
        {erreur && <p className="error" role="alert">{erreur}</p>}
        <button type="submit" className="btn btn-primary" disabled={chargement}>
          {chargement ? "Création…" : "Créer mon compte"}
        </button>
        <p className="small">
          Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
