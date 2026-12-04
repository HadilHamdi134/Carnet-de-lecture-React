// Date locale au format AAAA-MM-JJ
export const today = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

// Date ISO complète (ex. 2026-05-02T10:00:00Z) -> AAAA-MM-JJ en heure locale
export const dateLocale = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export const pourcentage = (courant, total) =>
  total > 0 ? Math.round((clamp(courant, 0, total) / total) * 100) : 0;

export const formatDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export const jourDeLAnnee = () => {
  const now = new Date();
  const debut = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - debut) / 86400000);
};
