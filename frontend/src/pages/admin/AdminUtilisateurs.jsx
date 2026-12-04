import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/helpers";

const VIDE = { nom: "", email: "", motDePasse: "", role: "user" };

// Gestion des comptes : créer, lister/rechercher, modifier (nom, e-mail, rôle, mot de passe), supprimer
export default function AdminUtilisateurs() {
  const { user: moi } = useAuth();
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState("");
  const [form, setForm] = useState(VIDE);
  const [edition, setEdition] = useState(null); // { id, nom, email, motDePasse }
  const [erreur, setErreur] = useState("");
  const [info, setInfo] = useState("");

  const charger = useCallback(
    () => api.admin.utilisateurs(q.trim()).then(setUsers).catch((e) => setErreur(e.message)),
    [q],
  );
  useEffect(() => {
    // Recherche différée : on attend 250 ms après la dernière frappe
    const t = setTimeout(charger, 250);
    return () => clearTimeout(t);
  }, [charger]);

  const agir = async (fn, ok) => {
    setErreur("");
    setInfo("");
    try {
      await fn();
      if (ok) setInfo(ok);
      await charger();
      return true;
    } catch (e) {
      setErreur(e.message);
      return false;
    }
  };

  const creer = async (e) => {
    e.preventDefault();
    if (await agir(() => api.admin.creerUtilisateur(form), "Compte créé ✓")) setForm(VIDE);
  };
  const changerRole = (u, role) => agir(() => api.admin.modifierUtilisateur(u.id, { role }), `${u.nom} est maintenant ${role === "admin" ? "administrateur" : "lecteur"}.`);
  const enregistrer = async (e) => {
    e.preventDefault();
    const { id, nom, email, motDePasse } = edition;
    const corps = { nom, email, ...(motDePasse ? { motDePasse } : {}) };
    if (await agir(() => api.admin.modifierUtilisateur(id, corps), "Compte modifié ✓")) setEdition(null);
  };
  const supprimer = (u) => {
    if (!window.confirm(`Supprimer le compte de ${u.nom} et toutes ses données ?`)) return;
    agir(() => api.admin.supprimerUtilisateur(u.id), "Compte supprimé.");
  };

  return (
    <>
      <header>
        <p className="eyebrow">Administration</p>
        <h1>Utilisateurs</h1>
      </header>

      {erreur && <p className="error" role="alert">{erreur}</p>}
      {info && <p className="small" role="status">{info}</p>}

      <form className="card form" onSubmit={creer}>
        <h2>Créer un compte</h2>
        <div className="grid-2">
          <label>Nom<input value={form.nom} onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))} required minLength={2} /></label>
          <label>E-mail<input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required /></label>
          <label>Mot de passe<input type="password" autoComplete="new-password" value={form.motDePasse} onChange={(e) => setForm((p) => ({ ...p, motDePasse: e.target.value }))} required minLength={8} /></label>
          <label>
            Rôle
            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
              <option value="user">Lecteur</option>
              <option value="admin">Administrateur</option>
            </select>
          </label>
        </div>
        <div><button type="submit" className="btn btn-primary">Créer le compte</button></div>
      </form>

      <section className="card">
        <div className="row between wrap gap-s">
          <h2>Comptes {users && `(${users.length})`}</h2>
          <input type="search" placeholder="Rechercher un nom ou un e-mail" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un utilisateur" />
        </div>

        {!users ? (
          <p className="muted" role="status">Chargement…</p>
        ) : users.length === 0 ? (
          <p className="muted">Aucun compte ne correspond.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Livres</th><th>Citations</th><th>Inscrit le</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const moiMeme = u.id === moi.id;
                  return edition?.id === u.id ? (
                    <tr key={u.id}>
                      <td colSpan={7}>
                        <form className="row gap-s wrap" onSubmit={enregistrer}>
                          <input aria-label="Nom" value={edition.nom} onChange={(e) => setEdition((p) => ({ ...p, nom: e.target.value }))} required minLength={2} />
                          <input aria-label="E-mail" type="email" value={edition.email} onChange={(e) => setEdition((p) => ({ ...p, email: e.target.value }))} required />
                          <input aria-label="Nouveau mot de passe" type="password" autoComplete="new-password" placeholder="Nouveau mot de passe (facultatif)" value={edition.motDePasse} onChange={(e) => setEdition((p) => ({ ...p, motDePasse: e.target.value }))} minLength={8} />
                          <button type="submit" className="btn btn-small btn-primary">Enregistrer</button>
                          <button type="button" className="btn btn-small" onClick={() => setEdition(null)}>Annuler</button>
                        </form>
                      </td>
                    </tr>
                  ) : (
                    <tr key={u.id}>
                      <td><strong>{u.nom}</strong>{moiMeme && <span className="tag"> vous</span>}</td>
                      <td>{u.email}</td>
                      <td>
                        <select value={u.role} disabled={moiMeme} onChange={(e) => changerRole(u, e.target.value)} aria-label={`Rôle de ${u.nom}`}>
                          <option value="user">Lecteur</option>
                          <option value="admin">Administrateur</option>
                        </select>
                      </td>
                      <td>{u.nbLivres}</td>
                      <td>{u.nbCitations}</td>
                      <td>{formatDate(u.createdAt.slice(0, 10))}</td>
                      <td className="row gap-s">
                        <button type="button" className="btn btn-small" onClick={() => setEdition({ id: u.id, nom: u.nom, email: u.email, motDePasse: "" })}>Modifier</button>
                        {!moiMeme && <button type="button" className="btn btn-small btn-danger" onClick={() => supprimer(u)} aria-label={`Supprimer ${u.nom}`}>Supprimer</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
