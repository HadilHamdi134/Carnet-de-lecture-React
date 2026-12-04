import { Link, Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import ProgressRing from "../components/ProgressRing";
import ProgressBar from "../components/ProgressBar";

const ATOUTS = [
  { label: "Étagère en 3D", classe: "pill-green" },
  { label: "Défi annuel", classe: "pill-peach" },
  { label: "Citations partagées", classe: "pill-lav" },
  { label: "Club de lecture", classe: "pill-yellow" },
];

const COULEURS = { roman: "#9b8bc9", sf: "#8fb1d6", poesie: "#e8a58c", essai: "#8fb89a", policier: "#e8d27a" };
// Livres des deux étagères d'aperçu : [couleur, hauteur en %, largeur en px]
const RANGEE_1 = [["roman", 78, 20], ["poesie", 92, 24], ["essai", 62, 16], ["roman", 84, 22], ["policier", 66, 16], ["sf", 90, 26]];
const RANGEE_2 = [["essai", 76, 22], ["sf", 90, 18], ["policier", 66, 26], ["roman", 80, 20]];

function Onglets({ actif }) {
  return (
    <p className="phone-tabs" aria-hidden="true">
      {["Accueil", "Étagère", "Citations", "Club"].map((o) => (
        <span key={o} className={o === actif ? "on" : ""}>{o}</span>
      ))}
    </p>
  );
}

function Rangee({ livres, penche, ajout }) {
  return (
    <div className="mini-rangee">
      {livres.map(([c, h, l], i) => (
        <span key={i} className="mini-livre" style={{ background: COULEURS[c], height: `${h}%`, width: l }} />
      ))}
      {penche && <span className="mini-livre penche" style={{ background: COULEURS.poesie, height: "70%", width: 18 }} />}
      {ajout && <span className="mini-ajout">+</span>}
    </div>
  );
}

// Page de présentation (publique) : reprend la maquette, avec deux aperçus de l'application
export default function Bienvenue() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;

  return (
    <div className="landing">
      <section className="landing-hero">
        <p className="eyebrow">Application web · React</p>
        <h1 className="hero-title">Carnet<br />de lecture</h1>
        <p className="hero-text">
          Suivez vos lectures, gardez vos plus belles citations et regardez votre étagère grandir, un livre après l'autre.
        </p>
        <ul className="pills" aria-label="Fonctionnalités">
          {ATOUTS.map(({ label, classe }) => (
            <li key={label} className={`pill ${classe}`}>{label}</li>
          ))}
        </ul>
        <div className="row gap-m wrap landing-actions">
          <Link className="btn btn-primary btn-large" to="/inscription">Commencer mon carnet</Link>
          <Link className="landing-lien" to="/connexion">J'ai déjà un compte</Link>
        </div>
      </section>

      <div className="phones" aria-hidden="true">
        <div className="phone">
          <div className="phone-screen">
            <p className="date">Vendredi 4 décembre</p>
            <h2 className="phone-titre">Bonjour Hadil</h2>
            <div className="hero-card reading">
              <span className="book-cover" style={{ "--cover": COULEURS.roman }} />
              <div className="hero-body">
                <p className="eyebrow">En cours</p>
                <h3>Le Jardin des heures</h3>
                <p className="muted">Page 186 / 290</p>
                <ProgressBar valeur={64} label="Progression" />
                <p className="small muted">Encore 104 pages, vous y êtes presque</p>
              </div>
            </div>
            <div className="hero-card defi">
              <ProgressRing valeur={18} total={30} size={64} label="18 livres sur 30" />
              <div className="hero-body">
                <p className="eyebrow eyebrow-green">Défi 2026</p>
                <h3>18 livres sur 30</h3>
                <p className="small muted">5 420 pages lues · note moy. 4,3</p>
              </div>
            </div>
            <p className="phone-sous-titre">Badges débloqués</p>
            <ul className="badge-pills">
              <li className="pill pill-peach">7 jours d'affilée</li>
              <li className="pill pill-yellow">10 livres terminés</li>
              <li className="pill pill-grey">Poète à venir</li>
            </ul>
            <p className="reminder">Rappel : 20 minutes de lecture ce soir ?</p>
            <Onglets actif="Accueil" />
          </div>
        </div>

        <div className="phone">
          <div className="phone-screen">
            <h2 className="phone-titre">Mon étagère</h2>
            <div className="mini-etagere">
              <Rangee livres={RANGEE_1} penche />
              <Rangee livres={RANGEE_2} ajout />
            </div>
            <ul className="legend">
              {[["Roman", "roman"], ["Science-fiction", "sf"], ["Poésie", "poesie"], ["Essai", "essai"], ["Policier", "policier"]].map(([nom, c]) => (
                <li key={nom}><span className="swatch" style={{ background: COULEURS[c] }} /> {nom}</li>
              ))}
            </ul>
            <div className="fav-quote">
              <p className="eyebrow eyebrow-peach">Ma citation préférée</p>
              <blockquote>« Chaque page tournée est un pas de plus vers la personne que l'on devient. »</blockquote>
              <div className="row between">
                <span className="muted small">Le Jardin des heures</span>
                <span className="btn btn-white btn-small">Partager</span>
              </div>
            </div>
            <Onglets actif="Étagère" />
          </div>
        </div>
      </div>
    </div>
  );
}
