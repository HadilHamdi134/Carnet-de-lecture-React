# 📚 Carnet de lecture

Application React (Vite) de suivi de lectures : statuts, progression, notes, citations, défi annuel et badges, clubs de lecture, étagère 3D (Three.js) et portrait de lecteur.

## Lancer le projet

Deux modes, choisis par la variable `VITE_API_URL` du frontend :

**Mode local** (par défaut) : aucune installation de base de données, tout est stocké dans le navigateur.

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

**Mode API** : comptes (bcrypt + JWT), livres et citations stockés dans MongoDB.

```bash
# 1) Backend
cd backend
npm install
cp .env.example .env   # renseigner MONGO_URI et JWT_SECRET
npm run dev            # http://localhost:5000

# 2) Frontend
cd frontend
cp .env.example .env.local   # contient VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                  # http://localhost:5173
```

Pour revenir au mode local, supprimez `frontend/.env.local` et relancez `npm run dev`.

## Où se trouve chaque notion du cours

| Notion | Fichier |
|---|---|
| Composants / props | `components/LivreCard`, `Badge`, `CitationCard`, `StatCard`, `ProgressBar`, `StarRating` |
| `useState`, formulaires contrôlés | `LivreForm`, `CitationForm`, `Login`, `Register` |
| Rendu conditionnel, listes (`map`/`filter`/`reduce`, `key`) | `Livres`, `Dashboard`, `Citations` |
| `useEffect` (+ cleanup) | `context/LibraryContext` (sauvegarde), `hooks/useDailyReminder` (rappel), `hooks/useLocalStorage` |
| `useRef` | `LivreForm` (focus), `useDailyReminder` |
| `useReducer` + `useContext` | `context/libraryReducer.js`, `context/LibraryContext.jsx` (état et actions dans 2 contextes séparés) |
| `useMemo` / `useCallback` / `React.memo` | `hooks/useReadingData` (stats, badges, portrait), `Livres`, `LivreCard` |
| Hooks personnalisés | `useLocalStorage`, `useToggle`, `useReadingData`, `useDailyReminder` |
| React Router | `App.jsx` (routes imbriquées, `Outlet`, `NavLink`, `useParams`, `useNavigate`, `Navigate`, route `*`), `ProtectedRoute` |
| Hachage du mot de passe | Front : `utils/security.js` (PBKDF2 + sel, Web Crypto). Back : `routes/auth.js` (bcrypt) |
| JWT | `backend/src/routes/auth.js`, `middleware/auth.js` |
| Node / Express / Mongoose | `backend/src` (`app.js` / `server.js`, modèles, routes, gestionnaire d'erreurs central, helmet, cors) |
| 3D | `components/Etagere3D.jsx` (@react-three/fiber + drei) |
| Carte image d'une citation | `utils/quoteCard.js` (Canvas : téléchargement / partage) |

## Architecture des données

- `frontend/src/services/api.js` : `fetch` + en-tête `Authorization: Bearer <JWT>`, conversion `_id` ↔ `id`, déconnexion automatique sur 401 (token expiré après 1 h).
- `context/AuthContext.jsx` : deux fournisseurs (local / API) qui exposent la même interface.
- `context/libraryActions.js` : actions locales (synchrones) ou API (appel serveur puis `dispatch` de la réponse). Le reducer reste identique dans les deux modes.
- En mode API, l'objectif annuel, le rappel quotidien et les **clubs** restent stockés localement (pas d'API correspondante pour l'instant).
- L'onglet « Communauté » lit `/api/citations/communaute` en mode API (uniquement les citations réellement partagées par les lecteurs, sans leur identité) ; en mode local il affiche des exemples.
