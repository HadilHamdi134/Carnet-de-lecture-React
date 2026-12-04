import { useState } from "react";
import { useLibraryActions } from "../context/LibraryContext";
import { useLibrary } from "../context/LibraryContext";
import { useReadingData } from "../hooks/useReadingData";
import Badge from "../components/Badge";
import ProgressBar from "../components/ProgressBar";

export default function Defi() {
  const { rappel } = useLibrary();
  const { setObjectif, setRappel } = useLibraryActions();
  const { stats, badges } = useReadingData();
  const [permission, setPermission] = useState(
    typeof Notification === "undefined" ? "indisponible" : Notification.permission,
  );

  const debloques = badges.filter((b) => b.debloque).length;
  const annee = new Date().getFullYear();

  const activerNotifications = async () => {
    if (typeof Notification === "undefined") return;
    setPermission(await Notification.requestPermission());
  };

  return (
    <>
      <h1>Défi {annee}</h1>

      <section className="card">
        <h2>Objectif annuel</h2>
        <label className="row gap-s inline-label">
          Je veux lire
          <input
            type="number"
            min="0"
            max="365"
            className="input-small"
            value={stats.objectif}
            onChange={(e) => setObjectif(e.target.value)}
          />
          livres en {annee}
        </label>
        <ProgressBar valeur={stats.progressionObjectif} label="Progression du défi" />
        <p>
          <strong>{stats.terminesAnnee}</strong> terminé{stats.terminesAnnee > 1 ? "s" : ""} sur {stats.objectif} ({stats.progressionObjectif} %)
          {stats.objectif > stats.terminesAnnee && (
            <span className="muted"> — encore {stats.objectif - stats.terminesAnnee} à lire</span>
          )}
        </p>
      </section>

      <section className="card">
        <h2>Rappel quotidien</h2>
        <div className="row gap-m wrap">
          <label className="check">
            <input
              type="checkbox"
              checked={rappel.actif}
              onChange={(e) => setRappel({ actif: e.target.checked, dernier: null })}
            />
            Activer le rappel de lecture
          </label>
          <label className="row gap-s inline-label">
            à
            <input
              type="time"
              value={rappel.heure}
              disabled={!rappel.actif}
              onChange={(e) => setRappel({ heure: e.target.value, dernier: null })}
            />
          </label>
        </div>
        <p className="small muted">
          Le rappel s'affiche dans l'application (ouverte) à l'heure choisie.
          {permission === "default" && (
            <> <button type="button" className="btn btn-small" onClick={activerNotifications}>Autoriser aussi les notifications du navigateur</button></>
          )}
          {permission === "granted" && " Notifications du navigateur activées ✓"}
          {permission === "denied" && " Notifications du navigateur bloquées."}
        </p>
      </section>

      <section>
        <h2>Badges <span className="muted">({debloques} / {badges.length})</span></h2>
        <div className="badges-grid">
          {badges.map((b) => (
            <Badge key={b.id} badge={b} />
          ))}
        </div>
      </section>
    </>
  );
}
