// Anneau de progression (SVG) : `valeur` sur `total`, la valeur est affichée au centre
export default function ProgressRing({ valeur, total, size = 84, label }) {
  const epaisseur = 10;
  const rayon = (size - epaisseur) / 2;
  const circonference = 2 * Math.PI * rayon;
  const part = total > 0 ? Math.min(1, valeur / total) : 0;
  const c = size / 2;

  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <circle cx={c} cy={c} r={rayon} fill="none" stroke="var(--green-soft)" strokeWidth={epaisseur} />
      <circle
        cx={c}
        cy={c}
        r={rayon}
        fill="none"
        stroke="var(--ring)"
        strokeWidth={epaisseur}
        strokeLinecap="round"
        strokeDasharray={`${circonference * part} ${circonference}`}
        transform={`rotate(-90 ${c} ${c})`}
        style={{ transition: "stroke-dasharray 0.6s ease" }}
      />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="ring-text">
        {valeur}
      </text>
    </svg>
  );
}
