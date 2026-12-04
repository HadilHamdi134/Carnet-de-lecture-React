export default function StatCard({ icone, valeur, label }) {
  return (
    <div className="stat-card">
      <span className="stat-icon" aria-hidden="true">{icone}</span>
      <strong className="stat-value">{valeur}</strong>
      <span className="stat-label">{label}</span>
    </div>
  );
}
