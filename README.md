# 📚 Carnet de lecture

Application React (Vite) de suivi de lectures : statuts, progression, notes, citations partagées, défi annuel et badges, clubs de lecture, étagère 3D (Three.js) et portrait de lecteur. Un backend Node/Express/MongoDB permet d'avoir de vrais comptes et des clubs partagés entre lecteurs.

```
Carnet de lecture-React/
├── frontend/   React 19 + Vite + React Router + Three.js
├── backend/    Express + Mongoose + JWT + bcrypt   (+ postman/, test/)
└── e2e/        Tests navigateur (Playwright)
```

## Prérequis

- Node.js 22 ou plus récent
- MongoDB en local (`mongod` démarré, par défaut sur `127.0.0.1:27017`) ou un cluster Atlas — seulement pour le mode API

## Démarrage rapide (mode API : comptes, MongoDB, clubs partagés)

```bash
# 1) Backend
cd backend
npm install
cp .env.example .env      # puis renseigner JWT_SECRET (voir ci-dessous)
npm run seed              # facultatif : données de démonstration
npm run dev               # API sur http://localhost:5000

# 2) Frontend (dans un autre terminal)
cd frontend
npm install
cp .env.example .env      # contient VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

**`JWT_SECRET`** doit faire au moins 32 caractères (l'API refuse de démarrer sinon). Pour en générer un :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Avec `npm run seed`, connectez-vous avec **`demo@carnet.fr` / `motdepasse123`** : 8 livres, 4 citations, des citations de la communauté et 2 clubs à rejoindre. Le seed est relançable : il ne recrée que les comptes de démonstration, jamais vos propres comptes.

## Mode local (sans base de données)

Supprimez (ou videz) `VITE_API_URL` dans `frontend/.env`, puis `npm run dev` dans `frontend/`. Tout est stocké dans le navigateur (mot de passe haché en PBKDF2 + sel). Les clubs y sont des exemples locaux : le partage entre deux comptes n'existe qu'en mode API.

## Routes de l'API

Base : `http://localhost:5000/api`. Sauf mention contraire, toutes les routes demandent `Authorization: Bearer <token>`.

| Méthode | Route | Description |
|---|---|---|
| GET | `/health` | Vérifier que l'API répond (public) |
| POST | `/auth/register` | Inscription : `nom`, `email`, `motDePasse` (8 caractères min.) → `{ token, user }`. 409 si l'e-mail existe (public) |
| POST | `/auth/login` | Connexion → `{ token, user }` (JWT valable 1 h) (public) |
| GET | `/auth/me` | Profil du compte connecté |
| GET, POST | `/livres` | Lister (filtre `?statut=`) / créer : `titre`, `auteur`, `totalPages` obligatoires ; `genre`, `statut`, `pagesLues`, `note` |
| GET, PUT, DELETE | `/livres/:id` | Détail / modifier / supprimer (les citations liées sont conservées, détachées) |
| GET, POST | `/citations` | Lister (filtre `?theme=`) / créer : `texte` obligatoire ; `auteur`, `theme`, `livre`, `partagee`, `favorite` |
| PUT, DELETE | `/citations/:id` | Modifier / supprimer |
| GET | `/citations/communaute` | Citations partagées par tous les lecteurs, sans leur identité (public) |
| GET, POST | `/clubs` | Tous les clubs / créer (`nom`, `description`) : le créateur en est le premier membre |
| GET | `/clubs/:id` | Détail d'un club |
| PUT, DELETE | `/clubs/:id` | Modifier `nom`/`description` / supprimer — créateur seulement |
| POST | `/clubs/:id/rejoindre` | Rejoindre (sans doublon si on rejoint deux fois) |
| POST | `/clubs/:id/quitter` | Quitter |
| PUT | `/clubs/:id/livre-du-mois` | Définir le livre du mois : `{ livreDuMois }` — membres seulement |
| POST | `/clubs/:id/reunions` | Ajouter au calendrier : `{ date: "AAAA-MM-JJ", lieu, sujet }` — membres seulement |
| DELETE | `/clubs/:id/reunions/:reunionId` | Retirer une réunion — son auteur ou le créateur du club |

Statuts d'un livre : `a-lire`, `en-cours`, `termine`. Un livre `termine` a toutes ses pages lues et une date de fin ; lire des pages fait passer `a-lire` en `en-cours`, et atteindre le total le fait passer en `termine`.

Erreurs : `400` données invalides ou identifiant mal formé, `401` token absent/invalide/expiré, `403` action réservée (créateur / membre), `404` introuvable, `409` e-mail déjà pris, `429` trop de tentatives de connexion.

## Tester à la main avec Postman

1. Importez `backend/postman/Carnet-de-lecture.postman_collection.json` et `Carnet-de-lecture.postman_environment.json`, puis choisissez l'environnement « Carnet de lecture (local) ».
2. Démarrez MongoDB et l'API (`npm run dev` dans `backend/`).
3. Lancez la collection avec le **Collection Runner** : 42 requêtes et 68 vérifications, dans l'ordre. L'inscription génère un e-mail unique et enregistre le token ; les identifiants créés (livre, citation, club…) sont réutilisés par les requêtes suivantes. On peut aussi lancer une requête seule : le token est ajouté automatiquement.

Limite de tentatives : 10 appels par 15 minutes et par adresse IP sur `/auth/login` et `/auth/register` (réglable avec `AUTH_RATE_MAX` et `AUTH_RATE_WINDOW_MIN` dans `backend/.env`). Si Postman répond 429, attendez ou augmentez la limite.

## Tests automatisés

```bash
npm run install:all   # une fois, à la racine : installe frontend, backend et e2e
npm test              # API puis navigateur
npm run test:api      # backend uniquement (node:test, environ 30 s)
npm run test:e2e      # navigateur uniquement (Playwright, environ 1 min 30)
```

- **API** (`backend/test/`) : authentification, 409, mot de passe haché, limite de tentatives, secret JWT, livres, citations, isolation entre comptes, clubs à deux comptes, seed. Chaque fichier utilise une base MongoDB temporaire (`carnet-test-xxxx`) créée puis supprimée : vos données ne sont pas touchées. `TEST_MONGO_URI` permet d'utiliser un autre serveur.
- **Navigateur** (`e2e/`) : parcours complet en mode local, parcours en mode API, clubs entre deux lecteurs. Le frontend est reconstruit dans un dossier temporaire à chaque test. Le navigateur utilisé est Edge ou Chrome déjà installé ; `E2E_BROWSER_PATH` permet d'indiquer un exécutable.

## Où se trouve chaque notion du cours

| Notion | Fichier |
|---|---|
| Composants / props | `components/LivreCard`, `Badge`, `CitationCard`, `StatCard`, `ProgressBar`, `StarRating` |
| `useState`, formulaires contrôlés | `LivreForm`, `CitationForm`, `Login`, `Register`, `Clubs` |
| Rendu conditionnel, listes (`map`/`filter`/`reduce`, `key`) | `Livres`, `Dashboard`, `Citations` |
| `useEffect` (+ cleanup) | `context/LibraryContext` (sauvegarde, chargement serveur), `hooks/useDailyReminder` (rappel), `hooks/useLocalStorage` |
| `useRef` | `LivreForm` (focus), `useDailyReminder`, `LibraryContext` (état courant pour les actions) |
| `useReducer` + `useContext` | `context/libraryReducer.js`, `context/LibraryContext.jsx` (état, actions et statut réseau dans 3 contextes séparés) |
| `useMemo` / `useCallback` / `React.memo` | `hooks/useReadingData` (stats, badges, portrait), `Livres`, `LivreCard` |
| Hooks personnalisés | `useLocalStorage`, `useToggle`, `useReadingData`, `useDailyReminder` |
| React Router | `App.jsx` (routes imbriquées, `Outlet`, `NavLink`, `useParams`, `useNavigate`, `Navigate`, route `*`), `ProtectedRoute` |
| Hachage du mot de passe | Front : `utils/security.js` (PBKDF2 + sel, Web Crypto). Back : `routes/auth.js` (bcrypt, coût 10) |
| JWT | `backend/src/routes/auth.js` (signature, 1 h), `middleware/auth.js` (vérification) |
| Node / Express / Mongoose | `backend/src` (`app.js` / `server.js`, modèles, routes, gestionnaire d'erreurs central, helmet, cors, limite de tentatives) |
| 3D | `components/Etagere3D.jsx` (@react-three/fiber + drei) |
| Carte image d'une citation | `utils/quoteCard.js` (Canvas : téléchargement / partage) |

## Architecture des données

- `frontend/src/services/api.js` : `fetch` + en-tête `Authorization: Bearer <JWT>`, conversion `_id` ↔ `id`, déconnexion automatique sur 401 (token expiré après 1 h).
- `context/AuthContext.jsx` : deux fournisseurs (local / API) qui exposent la même interface.
- `context/libraryActions.js` : actions locales (synchrones) ou API (appel serveur puis `dispatch` de la réponse). Le reducer est le même dans les deux modes.
- En mode API, livres, citations et **clubs** viennent du serveur ; seuls l'objectif annuel et le rappel quotidien restent dans le navigateur.
- Clubs : le serveur ne renvoie jamais la liste des membres, seulement leur nombre et si *vous* en faites partie. Un club n'est modifiable que par ses membres (livre du mois, calendrier) et son créateur (nom, suppression).
- L'onglet « Communauté » lit `/api/citations/communaute` (citations réellement partagées, sans identité) ; en mode local il affiche des exemples.

## Sécurité

- Mots de passe : bcrypt côté serveur (jamais renvoyés, `select: false`), minimum 8 caractères.
- JWT : payload réduit à l'id, expiration 1 h, secret de 32 caractères minimum exigé au démarrage.
- `helmet`, CORS limité à `CORS_ORIGIN`, corps JSON limité à 10 ko, listes blanches de champs (pas de *mass assignment*), isolation stricte par propriétaire sur livres et citations, limite de tentatives sur login/register.
- Ne committez jamais `.env` (déjà dans `.gitignore`) ; seuls les fichiers `.env.example` sont versionnés.
- Derrière un proxy inverse (hébergement), ajoutez `app.set("trust proxy", 1)` pour que la limite de tentatives voie la vraie adresse IP des visiteurs.

## Dépannage

| Symptôme | Cause probable |
|---|---|
| `Configuration invalide : JWT_SECRET…` au démarrage de l'API | Secret absent, de moins de 32 caractères, ou valeur d'exemple |
| `Connexion MongoDB impossible` | `mongod` n'est pas démarré, ou `MONGO_URI` incorrect |
| « Serveur injoignable » dans l'application | API arrêtée, ou `CORS_ORIGIN` ne contient pas l'adresse du frontend (par défaut `http://localhost:5173`) |
| Inscription/connexion impossible, mode local voulu | `VITE_API_URL` est défini dans `frontend/.env` : videz-le et relancez `npm run dev` |
| 429 sur `/auth/login` | Plus de 10 tentatives en 15 minutes depuis la même adresse |
