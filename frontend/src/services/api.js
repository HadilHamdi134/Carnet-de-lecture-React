import { dateLocale } from "../utils/helpers";

// Mode API : activé uniquement si VITE_API_URL est défini (ex. http://localhost:5000/api).
// Sinon l'application reste 100 % locale (localStorage).
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
export const modeApi = API_URL !== "";

const TOKEN_KEY = "carnet:token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

// Appelé quand le serveur répond 401 alors qu'un token était envoyé (expiré / invalide)
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

async function request(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Serveur injoignable. Vérifiez que l'API est démarrée.");
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    const err = new Error(data?.message ?? `Erreur ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// --- Conversion API (MongoDB : _id, createdAt…) <-> modèle du frontend (id, date…) ---
export const fromLivre = (d) => ({
  id: d._id,
  titre: d.titre,
  auteur: d.auteur,
  genre: d.genre ?? "Autre",
  totalPages: d.totalPages,
  pagesLues: d.pagesLues ?? 0,
  statut: d.statut,
  note: d.note ?? 0,
  citationFavorite: d.citationFavorite ?? "",
  dateAjout: dateLocale(d.createdAt),
  dateFin: dateLocale(d.dateFin),
});

export const fromCitation = (d) => ({
  id: d._id,
  texte: d.texte,
  livreId: d.livre ?? null,
  auteur: d.auteur ?? "",
  theme: d.theme ?? "Autre",
  partagee: Boolean(d.partagee),
  favorite: Boolean(d.favorite),
  date: dateLocale(d.createdAt),
});

export const fromClub = (d) => ({
  id: d._id,
  nom: d.nom,
  description: d.description ?? "",
  livreDuMois: d.livreDuMois ?? "",
  membres: d.nbMembres,
  joined: Boolean(d.joined),
  estCreateur: Boolean(d.estCreateur),
  reunions: (d.reunions ?? []).map((r) => ({ id: r._id, date: r.date, lieu: r.lieu ?? "", sujet: r.sujet ?? "" })),
});

const pick = (obj, cles) =>
  Object.fromEntries(cles.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

export const corpsLivre = (l) =>
  pick(l, ["titre", "auteur", "genre", "totalPages", "pagesLues", "statut", "note", "citationFavorite"]);

export const corpsCitation = (c) => ({
  ...pick(c, ["texte", "auteur", "theme", "partagee", "favorite"]),
  ...("livreId" in c ? { livre: c.livreId || null } : {}),
});

const clubUrl = (id, suite = "") => `/clubs/${id}${suite}`;

export const api = {
  auth: {
    register: (body) => request("/auth/register", { method: "POST", body }),
    login: (body) => request("/auth/login", { method: "POST", body }),
    me: () => request("/auth/me"),
  },
  livres: {
    list: () => request("/livres"),
    create: (body) => request("/livres", { method: "POST", body }),
    update: (id, body) => request(`/livres/${id}`, { method: "PUT", body }),
    remove: (id) => request(`/livres/${id}`, { method: "DELETE" }),
  },
  citations: {
    list: () => request("/citations"),
    communaute: () => request("/citations/communaute"),
    create: (body) => request("/citations", { method: "POST", body }),
    update: (id, body) => request(`/citations/${id}`, { method: "PUT", body }),
    remove: (id) => request(`/citations/${id}`, { method: "DELETE" }),
  },
  clubs: {
    list: () => request("/clubs"),
    create: (body) => request("/clubs", { method: "POST", body }),
    remove: (id) => request(clubUrl(id), { method: "DELETE" }),
    rejoindre: (id) => request(clubUrl(id, "/rejoindre"), { method: "POST" }),
    quitter: (id) => request(clubUrl(id, "/quitter"), { method: "POST" }),
    livreDuMois: (id, livreDuMois) => request(clubUrl(id, "/livre-du-mois"), { method: "PUT", body: { livreDuMois } }),
    addReunion: (id, body) => request(clubUrl(id, "/reunions"), { method: "POST", body }),
    removeReunion: (id, reunionId) => request(clubUrl(id, `/reunions/${reunionId}`), { method: "DELETE" }),
  },
};
