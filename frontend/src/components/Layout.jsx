import { NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useDailyReminder } from "../hooks/useDailyReminder";
import { useLibraryStatus } from "../context/LibraryContext";

// Navigation complète (bureau) et barre d'onglets du bas (mobile)
const LIENS = [
  { to: "/", label: "Accueil", end: true, icone: "🏠", onglet: true },
  { to: "/livres", label: "Livres", icone: "📖", onglet: true },
  { to: "/etagere", label: "Étagère", icone: "📚", onglet: true },
  { to: "/citations", label: "Citations", icone: "💬", onglet: true },
  { to: "/clubs", label: "Club", icone: "👥", onglet: true },
  { to: "/defi", label: "Défi", icone: "🏆" },
  { to: "/portrait", label: "Portrait", icone: "🪞" },
];

const classeLien = ({ isActive }) => (isActive ? "nav-link active" : "nav-link");
const classeOnglet = ({ isActive }) => (isActive ? "tab-link active" : "tab-link");

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { message, fermer } = useDailyReminder();
  const { erreur, effacerErreur } = useLibraryStatus();

  const handleLogout = () => {
    logout();
    navigate("/connexion");
  };

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">📚 Carnet de lecture</NavLink>
        <nav className="topnav" aria-label="Navigation principale">
          {LIENS.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={classeLien}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="user-box">
          <span className="avatar" aria-hidden="true">{user.nom.trim().charAt(0).toUpperCase()}</span>
          <span className="user-name">{user.nom}</span>
          <button type="button" className="btn btn-small" onClick={handleLogout}>Déconnexion</button>
        </div>
      </header>

      {erreur && (
        <div className="toast toast-error" role="alert">
          <span>⚠️ {erreur}</span>
          <button type="button" className="btn btn-small" onClick={effacerErreur}>Fermer</button>
        </div>
      )}

      {message && (
        <div className="toast" role="alert">
          <span>⏰ {message}</span>
          <button type="button" className="btn btn-small" onClick={fermer}>OK</button>
        </div>
      )}

      <main className="container">
        <Outlet />
      </main>

      <nav className="tabbar" aria-label="Navigation mobile">
        {LIENS.filter((l) => l.onglet).map(({ to, label, end, icone }) => (
          <NavLink key={to} to={to} end={end} className={classeOnglet}>
            <span aria-hidden="true">{icone}</span>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
