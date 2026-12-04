export default function ProgressBar({ valeur, couleur, label }) {
  const v = Math.max(0, Math.min(100, valeur));
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="progress-fill" style={{ width: `${v}%`, background: couleur }} />
    </div>
  );
}
