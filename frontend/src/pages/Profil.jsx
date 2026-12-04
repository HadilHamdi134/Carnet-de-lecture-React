import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { formatDate } from "../utils/helpers";

// Mon compte : modifier mon nom, changer mon mot de passe, supprimer mon compte
export default function Profil() {
  const { user, modifierProfil, supprimerCompte } = useAuth();
  const navigate = useNavigate();
  const [nom, setNom] = useState(user.nom);
  const [mdp, setMdp] = useState({ ancien: "", nouveau: "", confirmation: "" });
  const [suppression, setSuppression] = useState("");
  const [info, setInfo] = useState({ nom: "", mdp: "", sup: "" });
  const [erreur, setErreur] = useState({ nom: "", mdp: "", sup: "" });

  const message = (cle, ok, err) => {
    setInfo({ nom: "", mdp: "", sup: "", [cle]: ok });
    setErreur({ nom: "", mdp: "", sup: "", [cle]: err });
  };

  const enregistrerNom = async (e) => {
    e.preventDefault();
    try {
      await modifierProfil({ nom });
      message("nom", "Nom enregistré ✓", "");
    } catch (err) {
      message("nom", "", err.message);
    }
  };

  const changerMdp = async (e) => {
    e.preventDefault();
    if (mdp.nouveau.length < 8) return message("mdp", "", "Le nouveau mot de passe doit contenir au moins 8 caractères.");
    if (mdp.nouveau !== mdp.confirmation) return message("mdp", "", "Les deux mots de passe ne correspondent pas.");
    try {
      await modifierProfil({ motDePasse: mdp.nouveau, ancienMotDePasse: mdp.ancien });
      setMdp({ ancien: "", nouveau: "", confirmation: "" });
      message("mdp", "Mot de passe modifié ✓", "");
    } catch (err) {
      message("mdp", "", err.message);
    }
  };

  const supprimer = async (e) => {
    e.preventDefault();
    if (!window.confirm("Supprimer définitivement votre compte et toutes vos données ?")) return;
    try {
      await supprimerCompte(suppression);
      navigate("/inscription");
    } catch (err) {
      message("sup", "", err.message);
    }
  };

  return (
    <>
      <header>
        <h1>Mon compte</h1>
        <p className="muted">
          {user.email} · <span className={`tag ${user.role === "admin" ? "tag-ok" : ""}`}>{user.role === "admin" ? "Administrateur" : "Lecteur"}</span>
          {user.createdAt && <> · membre depuis le {formatDate(user.createdAt.slice(0, 10))}</>}
        </p>
      </header>

      <form className="card form" onSubmit={enregistrerNom}>
        <h2>Informations</h2>
        <label>
          Nom
          <input value={nom} onChange={(e) => setNom(e.target.value)} required minLength={2} maxLength={60} />
        </label>
        {erreur.nom && <p className="error" role="alert">{erreur.nom}</p>}
        {info.nom && <p className="small" role="status">{info.nom}</p>}
        <div><button type="submit" className="btn btn-primary">Enregistrer</button></div>
      </form>

      <form className="card form" onSubmit={changerMdp}>
        <h2>Mot de passe</h2>
        <label>
          Mot de passe actuel
          <input type="password" autoComplete="current-password" value={mdp.ancien} onChange={(e) => setMdp((p) => ({ ...p, ancien: e.target.value }))} required />
        </label>
        <div className="grid-2">
          <label>
            Nouveau mot de passe
            <input type="password" autoComplete="new-password" value={mdp.nouveau} onChange={(e) => setMdp((p) => ({ ...p, nouveau: e.target.value }))} required />
          </label>
          <label>
            Confirmation
            <input type="password" autoComplete="new-password" value={mdp.confirmation} onChange={(e) => setMdp((p) => ({ ...p, confirmation: e.target.value }))} required />
          </label>
        </div>
        {erreur.mdp && <p className="error" role="alert">{erreur.mdp}</p>}
        {info.mdp && <p className="small" role="status">{info.mdp}</p>}
        <div><button type="submit" className="btn btn-primary">Changer le mot de passe</button></div>
      </form>

      <form className="card form" onSubmit={supprimer}>
        <h2>Supprimer mon compte</h2>
        <p className="muted small">Vos livres, citations, objectif et historique seront effacés définitivement. Les clubs que vous avez créés passent à un autre membre.</p>
        <label>
          Confirmez avec votre mot de passe
          <input type="password" autoComplete="current-password" value={suppression} onChange={(e) => setSuppression(e.target.value)} required />
        </label>
        {erreur.sup && <p className="error" role="alert">{erreur.sup}</p>}
        <div><button type="submit" className="btn btn-danger">Supprimer mon compte</button></div>
      </form>
    </>
  );
}
