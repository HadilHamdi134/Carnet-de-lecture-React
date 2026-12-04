// Petit histogramme en CSS (aucune bibliothèque) : data = [{ jour: "2026-12-04", n: 3 }, …]
export default function MiniBars({ data, titre }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <figure className="minibars">
      <figcaption className="small muted">{titre}</figcaption>
      <div className="mb-cols" role="img" aria-label={`${titre} : ${data.map((d) => `${d.jour} ${d.n}`).join(", ")}`}>
        {data.map((d) => (
          <div key={d.jour} className="mb-col" title={`${d.jour} : ${d.n}`}>
            <span className="mb-n">{d.n}</span>
            <span className="mb-bar" style={{ height: `${(d.n / max) * 100}%` }} />
            <span className="mb-jour">{d.jour.slice(8)}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
