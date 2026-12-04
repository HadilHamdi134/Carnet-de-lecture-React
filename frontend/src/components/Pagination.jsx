export default function Pagination({ page, pages, total, onChange }) {
  return (
    <nav className="row between wrap gap-s" aria-label="Pagination">
      <span className="small muted">{total} entrée{total > 1 ? "s" : ""}</span>
      <span className="row gap-s">
        <button type="button" className="btn btn-small" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Précédent</button>
        <span className="small">Page {page} / {pages}</span>
        <button type="button" className="btn btn-small" disabled={page >= pages} onClick={() => onChange(page + 1)}>Suivant →</button>
      </span>
    </nav>
  );
}
