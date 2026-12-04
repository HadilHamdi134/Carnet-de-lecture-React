// Page d'accueil / connexion : présentation à gauche, formulaire à droite
const ATOUTS = [
  { label: "Étagère en 3D", classe: "pill-green" },
  { label: "Défi annuel", classe: "pill-peach" },
  { label: "Citations partagées", classe: "pill-lav" },
  { label: "Club de lecture", classe: "pill-yellow" },
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <p className="eyebrow">Application web · React</p>
        <h1 className="hero-title">
          Carnet
          <br />
          de lecture
        </h1>
        <p className="hero-text">
          Suivez vos lectures, gardez vos plus belles citations et regardez votre étagère grandir, un livre après l'autre.
        </p>
        <ul className="pills" aria-label="Fonctionnalités">
          {ATOUTS.map(({ label, classe }) => (
            <li key={label} className={`pill ${classe}`}>{label}</li>
          ))}
        </ul>
      </section>
      <div className="auth-panel">{children}</div>
    </div>
  );
}
