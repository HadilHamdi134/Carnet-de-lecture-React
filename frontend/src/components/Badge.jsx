import ProgressBar from "./ProgressBar";

export default function Badge({ badge }) {
  const { emoji, nom, description, debloque, valeur, cible } = badge;
  return (
    <article className={debloque ? "badge unlocked" : "badge locked"}>
      <span className="badge-emoji" aria-hidden="true">{debloque ? emoji : "🔒"}</span>
      <h3>{nom}</h3>
      <p>{description}</p>
      {debloque ? (
        <span className="tag tag-ok">Débloqué ✓</span>
      ) : (
        <>
          <ProgressBar valeur={(valeur / cible) * 100} label={`Progression du badge ${nom}`} />
          <small>{valeur} / {cible}</small>
        </>
      )}
    </article>
  );
}
