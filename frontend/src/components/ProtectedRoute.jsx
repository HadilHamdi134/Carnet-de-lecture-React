import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { LibraryProvider } from "../context/LibraryContext";

// Layout de route protégée : redirige vers /connexion si non connecté,
// sinon fournit l'état global de CET utilisateur (key => remontage au changement de compte).
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Mode API : vérification du token en cours
  if (loading) {
    return (
      <div className="auth-page">
        <p role="status">Chargement…</p>
      </div>
    );
  }

  if (!user) {
    // Visiteur sur la racine : page de présentation ; ailleurs : connexion
    if (location.pathname === "/") return <Navigate to="/bienvenue" replace />;
    return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  }

  return (
    <LibraryProvider key={user.id} userId={user.id}>
      <Outlet />
    </LibraryProvider>
  );
}
