import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", motDePasse: "" });
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  if (loading) return null;
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setChargement(true);
    try {
      const connecte = await login(form);
      navigate(location.state?.from ?? (connecte?.role === "admin" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  };

  return (
    <AuthLayout>
      <form className="card form auth-card" onSubmit={handleSubmit}>
        <h2>Connexion</h2>
        <p className="muted">Retrouvez votre carnet de lecture.</p>
        <label>
          E-mail
          <input type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" />
        </label>
        <label>
          Mot de passe
          <input type="password" name="motDePasse" value={form.motDePasse} onChange={handleChange} required autoComplete="current-password" />
        </label>
        {erreur && <p className="error" role="alert">{erreur}</p>}
        <button type="submit" className="btn btn-primary" disabled={chargement}>
          {chargement ? "Connexion…" : "Se connecter"}
        </button>
        <p className="small">
          Pas encore de compte ? <Link to="/inscription">Commencer mon carnet</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
