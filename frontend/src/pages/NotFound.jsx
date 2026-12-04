import { Link } from "react-router";

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="card auth-card center">
        <h1>404</h1>
        <p>Cette page n'existe pas dans le carnet.</p>
        <Link className="btn btn-primary" to="/">Retour à l'accueil</Link>
      </div>
    </div>
  );
}
