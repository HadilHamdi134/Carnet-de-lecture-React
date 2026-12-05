# 📚 Carnet de lecture

Application React (Vite) de suivi de lectures : statuts, progression, notes, citations partagées, défi annuel et badges, clubs de lecture, étagère 3D (Three.js) et portrait de lecteur. Un backend Node/Express/MongoDB (architecture modèle–contrôleur–routes) apporte de vrais comptes, deux rôles (lecteur et administrateur avec son propre tableau de bord), des clubs partagés entre lecteurs et un historique d'activité.

```
Carnet de lecture-React/
├── frontend/   React 19 + Vite + React Router + Three.js
├── backend/    Express + Mongoose + JWT + bcrypt   (models/, controllers/, routes/, + postman/, test/)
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

Avec `npm run seed`, deux comptes sont créés :

| Rôle | E-mail | Mot de passe | Arrive sur |
|---|---|---|---|
| Lecteur | `demo@carnet.fr` | `motdepasse123` | son carnet (14 livres dont 11 terminés, 4 citations, objectif, historique) |
| Administrateur | `admin@carnet.fr` | `admin12345` | le tableau de bord d'administration |

Le seed ajoute aussi 5 lecteurs « de figuration » (qui partagent des citations) et 2 clubs à rejoindre. Il est relançable : il ne recrée que les comptes de démonstration, jamais vos propres comptes. Pour donner le rôle administrateur à un compte existant : `npm run promouvoir -- email@exemple.fr` (dans `backend/`). L'inscription ne peut jamais créer d'administrateur.

## Mode local (sans base de données)

Supprimez (ou videz) `VITE_API_URL` dans `frontend/.env`, puis `npm run dev` dans `frontend/`. Tout est stocké dans le navigateur (mot de passe haché en PBKDF2 + sel). Les clubs y sont des exemples locaux : le partage entre deux comptes n'existe qu'en mode API.

## Documentation

- [`docs/Cahier-des-charges.pdf`](docs/Cahier-des-charges.pdf) : besoins fonctionnels et non fonctionnels, droits, modèle de données, écrans, API, recette, limites.
- [`docs/Documentation-technique.pdf`](docs/Documentation-technique.pdf) : explication de tout le projet, fonctionnalité par fonctionnalité, avec des extraits du vrai code.

Les extraits de code sont lus directement dans les fichiers au moment de la génération : `npm run docs` (à la racine) régénère les deux PDF avec Edge ou Chrome ; les sources sont dans `docs/src/`.

## Routes de l'API

Base : `http://localhost:5000/api`. Sauf mention contraire, toutes les routes demandent `Authorization: Bearer <token>`.

| Méthode | Route | Description |
|---|---|---|
| GET | `/health` | Vérifier que l'API répond (public) |
| POST | `/auth/register` | Inscription : `nom`, `email`, `motDePasse` (8 caractères min.) → `{ token, user }`. 409 si l'e-mail existe (public) |
| POST | `/auth/login` | Connexion → `{ token, user }` (JWT valable 7 jours) (public) |
| GET | `/auth/me` | Profil du compte connecté (avec son `role`) |
| PUT | `/auth/me` | Modifier mon `nom` ; changer de mot de passe : `motDePasse` + `ancienMotDePasse` |
| DELETE | `/auth/me` | Supprimer mon compte et toutes mes données : `{ motDePasse }` |
| GET, POST | `/livres` | Lister (filtre `?statut=`) / créer : `titre`, `auteur`, `totalPages` obligatoires ; `genre`, `statut`, `pagesLues`, `note` |
| GET, PUT, DELETE | `/livres/:id` | Détail / modifier / supprimer (les citations liées sont conservées, détachées) |
| GET, POST | `/citations` | Lister (filtre `?theme=`) / créer : `texte` obligatoire ; `auteur`, `theme`, `livre`, `partagee`, `favorite` |
| GET, PUT, DELETE | `/citations/:id` | Lire / modifier / supprimer (les miennes) |
| GET | `/citations/communaute` | Citations partagées par tous les lecteurs, sans leur identité (public) |
| GET, POST | `/clubs` | Tous les clubs / créer (`nom`, `description`) : le créateur en est le premier membre |
| GET | `/clubs/:id` | Détail d'un club |
| PUT, DELETE | `/clubs/:id` | Modifier `nom`/`description` / supprimer — créateur seulement |
| POST | `/clubs/:id/rejoindre` | Rejoindre (sans doublon si on rejoint deux fois) |
| POST | `/clubs/:id/quitter` | Quitter |
| PUT | `/clubs/:id/livre-du-mois` | Définir le livre du mois : `{ livreDuMois }` — membres seulement |
| POST | `/clubs/:id/reunions` | Ajouter au calendrier : `{ date: "AAAA-MM-JJ", lieu, sujet }` — membres seulement |
| DELETE | `/clubs/:id/reunions/:reunionId` | Retirer une réunion — son auteur ou le créateur du club |
| GET, PUT, DELETE | `/objectif` | Mon objectif annuel et mon rappel quotidien (`objectif`, `rappelActif`, `rappelHeure`) ; DELETE remet les valeurs par défaut |
| GET | `/historique` | Mon historique, le plus récent d'abord. Filtres `?entite=livre&action=creation&page=1&limit=20` |
| DELETE | `/historique/:id` · `/historique` | Supprimer une entrée · vider mon historique |

**Administration** (rôle `admin` obligatoire, `403` pour un lecteur) :

| Méthode | Route | Description |
|---|---|---|
| GET | `/admin/stats` | Chiffres de la plateforme : utilisateurs, livres par statut et genre, pages lues, citations, clubs, inscriptions et activité sur 7 jours, meilleurs lecteurs, activité récente |
| GET, POST | `/admin/utilisateurs` | Lister (`?q=` recherche nom/e-mail, avec nombre de livres et de citations) / créer un compte (`nom`, `email`, `motDePasse`, `role`) |
| GET, PUT, DELETE | `/admin/utilisateurs/:id` | Lire / modifier (`nom`, `email`, `role`, `motDePasse`) / supprimer avec ses données. Impossible de se rétrograder, de se supprimer ou de retirer le dernier administrateur (409) |
| GET | `/admin/historique` | Journal de tous les utilisateurs. Filtres `?user=&entite=&action=&page=&limit=` |
| GET, DELETE | `/admin/citations` · `/admin/citations/:id` | Modération : citations partagées avec leur auteur / suppression |
| GET, DELETE | `/admin/clubs` · `/admin/clubs/:id` | Modération : clubs / suppression |

Statuts d'un livre : `a-lire`, `en-cours`, `termine`. Un livre `termine` a toutes ses pages lues et une date de fin ; lire des pages fait passer `a-lire` en `en-cours`, et atteindre le total le fait passer en `termine`.

Erreurs : `400` données invalides ou identifiant mal formé, `401` token absent/invalide/expiré ou compte supprimé, `403` action réservée (créateur / membre / administrateur), `404` introuvable, `409` e-mail déjà pris, `429` trop de tentatives de connexion.

## Tester à la main avec Postman

1. Importez `backend/postman/Carnet-de-lecture.postman_collection.json` et `Carnet-de-lecture.postman_environment.json`, puis choisissez l'environnement « Carnet de lecture (local) ».
2. Démarrez MongoDB et l'API (`npm run dev` dans `backend/`).
3. Lancez la collection avec le **Collection Runner** : 78 requêtes et 121 vérifications, dans l'ordre (santé, authentification, livres, citations, clubs, objectif, historique, compte, administration, nettoyage). L'inscription génère un e-mail unique et enregistre le token ; les identifiants créés sont réutilisés par les requêtes suivantes ; le dossier « Nettoyage » supprime le compte de test à la fin. Le dossier « Administration » se connecte avec `admin@carnet.fr` (créé par `npm run seed`, variables `adminEmail` / `adminMotDePasse`). On peut aussi lancer une requête seule : le token est ajouté automatiquement.

Limite de tentatives : 10 appels par 15 minutes et par adresse IP sur `/auth/login` et `/auth/register` (réglable avec `AUTH_RATE_MAX` et `AUTH_RATE_WINDOW_MIN` dans `backend/.env`) ; une exécution complète en consomme 3 de chaque. Si Postman répond 429, attendez ou augmentez la limite.

## Tests automatisés

```bash
npm run install:all   # une fois, à la racine : installe frontend, backend et e2e
npm test              # API puis navigateur
npm run test:api      # backend uniquement (node:test, environ 30 s)
npm run test:e2e      # navigateur uniquement (Playwright, environ 2 min)
```

- **API** (`backend/test/`) : authentification et JWT, 409, mot de passe haché, limite de tentatives, secret JWT, livres, citations, isolation entre comptes, clubs à deux comptes, rôles et droits administrateur, CRUD utilisateurs, modération, historique, objectif, profil, seed. Chaque fichier utilise une base MongoDB temporaire (`carnet-test-xxxx`) créée puis supprimée : vos données ne sont pas touchées. `TEST_MONGO_URI` permet d'utiliser un autre serveur.
- **Navigateur** (`e2e/`) : parcours complet en mode local, parcours en mode API, clubs entre deux lecteurs, espaces lecteur et administrateur (historique, objectif synchronisé, compte, utilisateurs, modération, journal). Le frontend est reconstruit dans un dossier temporaire à chaque test. Le navigateur utilisé est Edge ou Chrome déjà installé ; `E2E_BROWSER_PATH` permet d'indiquer un exécutable.

## Où se trouve chaque notion du cours

| Notion | Fichier |
|---|---|
| Composants / props | `components/LivreCard`, `Badge`, `CitationCard`, `StatCard`, `ProgressBar`, `StarRating` |
| `useState`, formulaires contrôlés | `LivreForm`, `CitationForm`, `Login`, `Register`, `Clubs` |
| Rendu conditionnel, listes (`map`/`filter`/`reduce`, `key`) | `Livres`, `Dashboard`, `Citations` |
| `useEffect` (+ cleanup) | `context/LibraryContext` (sauvegarde, chargement serveur), `pages/Historique`, `pages/admin/*` (chargement des données), `hooks/useDailyReminder` (rappel), `hooks/useLocalStorage` |
| `useRef` | `LivreForm` (focus), `useDailyReminder`, `LibraryContext` (état courant pour les actions) |
| `useReducer` + `useContext` | `context/libraryReducer.js`, `context/LibraryContext.jsx` (état, actions et statut réseau dans 3 contextes séparés) |
| `useMemo` / `useCallback` / `React.memo` | `hooks/useReadingData` (stats, badges, portrait), `Livres`, `LivreCard` |
| Hooks personnalisés | `useLocalStorage`, `useToggle`, `useReadingData`, `useDailyReminder` |
| React Router | `App.jsx` (routes imbriquées, `Outlet`, `NavLink`, `useParams`, `useNavigate`, `Navigate`, route `*`), `ProtectedRoute` |
| Hachage du mot de passe | Front : `utils/security.js` (PBKDF2 + sel, Web Crypto). Back : `routes/auth.js` (bcrypt, coût 10) |
| JWT | `backend/src/routes/auth.js` (signature, 7 jours), `middleware/auth.js` (vérification) |
| Node / Express / Mongoose | `backend/src` (`app.js` / `server.js`, modèles, routes, gestionnaire d'erreurs central, helmet, cors, limite de tentatives) |
| 3D | `components/Etagere3D.jsx` (@react-three/fiber + drei) |
| Carte image d'une citation | `utils/quoteCard.js` (Canvas : téléchargement / partage) |

## Architecture du backend (modèle – contrôleur – routes)

```
backend/src/
├── models/        Schémas Mongoose : User, Livre, Citation, Club, Objectif, Historique
├── controllers/   Logique métier : authController, livreController, citationController,
│                  clubController, objectifController, historiqueController, adminController
├── routes/        Associe une URL à un contrôleur (+ middlewares auth / rôle)
├── middleware/    auth (JWT + chargement du compte), exigerRole, rateLimit, errorHandler
├── services/      historique (journaliser une action), comptes (suppression en cascade)
├── config/        validation de l'environnement
├── seed.js        données de départ
└── app.js / server.js
```

Le **frontend** joue le rôle de vue : pages et composants React, qui appellent l'API via `services/api.js`.

### Base de données : 6 collections

| Collection | Contenu | Liens |
|---|---|---|
| `users` | nom, e-mail unique, mot de passe haché, **rôle** (`user` / `admin`) | — |
| `livres` | titre, auteur, genre, pages, statut, note, date de fin | `owner` → users |
| `citations` | texte, auteur, thème, partagée, favorite | `owner` → users, `livre` → livres |
| `clubs` | nom, description, livre du mois, réunions (sous-documents) | `createur`, `membres[]` → users |
| `objectifs` | objectif annuel, rappel quotidien (actif, heure) | `owner` → users (unique) |
| `historiques` | action, type, libellé, détail, date | `user` → users |

### CRUD

| Ressource | Create | Read | Update | Delete |
|---|---|---|---|---|
| Livres | POST `/livres` | GET `/livres`, `/livres/:id` | PUT | DELETE |
| Citations | POST | GET, GET `/:id`, `/communaute` | PUT | DELETE |
| Clubs (+ réunions) | POST, POST `/:id/reunions` | GET, GET `/:id` | PUT, PUT `/:id/livre-du-mois`, rejoindre / quitter | DELETE, DELETE `/:id/reunions/:rid` |
| Objectif | PUT (création au premier réglage) | GET | PUT | DELETE (réinitialiser) |
| Historique | automatique à chaque action | GET | — | DELETE (une entrée / tout) |
| Mon compte | POST `/auth/register` | GET `/auth/me` | PUT `/auth/me` | DELETE `/auth/me` |
| Utilisateurs (admin) | POST `/admin/utilisateurs` | GET (liste, détail) | PUT (nom, e-mail, rôle, mot de passe) | DELETE (cascade) |

### Interface

Le design suit la maquette « Accueil & Étagère » : palette lavande / pêche / vert / jaune, titres Fraunces, page de présentation publique (`/bienvenue`, avec le bouton « Commencer mon carnet » et deux aperçus), accueil avec lecture en cours, anneau du défi, badges et rappel, étagère 3D sur deux étagères remplies de haut en bas (dernier livre penché, emplacement « + »), carte de citation préférée, et sur mobile une barre d'onglets en texte.

### Rôles et tableaux de bord

- **Lecteur** (`user`) : tableau de bord personnel (`/`), livres, étagère 3D, citations, défi, clubs, portrait, **historique** (`/historique`) et **compte** (`/profil`).
- **Administrateur** (`admin`) : arrive sur son **tableau de bord** (`/admin`) : chiffres de la plateforme, courbes sur 7 jours, répartition des livres, meilleurs lecteurs. Il gère les **utilisateurs** (`/admin/utilisateurs` : créer, rechercher, changer le rôle, modifier, supprimer), **modère** les citations partagées et les clubs (`/admin/contenus`) et consulte le **journal** de toute la plateforme (`/admin/historique`). Il garde aussi accès à son propre carnet.
- Les droits sont vérifiés **côté serveur** à chaque requête : le rôle est relu en base (pas dans le token), donc un compte rétrogradé ou supprimé perd ses droits immédiatement. Côté interface, un lecteur qui tape une URL `/admin` est simplement renvoyé vers son carnet.
- Ces écrans (historique, compte, administration) nécessitent le mode API.

## Architecture des données

- `frontend/src/services/api.js` : `fetch` + en-tête `Authorization: Bearer <JWT>`, conversion `_id` ↔ `id`, déconnexion automatique sur 401 (token expiré après 7 jours).
- `context/AuthContext.jsx` : deux fournisseurs (local / API) qui exposent la même interface.
- `context/libraryActions.js` : actions locales (synchrones) ou API (appel serveur puis `dispatch` de la réponse). Le reducer est le même dans les deux modes.
- En mode API, tout vient du serveur : livres, citations, clubs, objectif annuel et rappel quotidien (la modification de l'objectif est regroupée en un seul appel 500 ms après la dernière frappe). Seule la date du dernier rappel affiché reste propre à l'appareil.
- Clubs : le serveur ne renvoie jamais la liste des membres, seulement leur nombre et si *vous* en faites partie. Un club n'est modifiable que par ses membres (livre du mois, calendrier) et son créateur (nom, suppression).
- L'onglet « Communauté » lit `/api/citations/communaute` (citations réellement partagées, sans identité) ; en mode local il affiche des exemples.

## Sécurité

- Mots de passe : bcrypt côté serveur (jamais renvoyés, `select: false`), minimum 8 caractères.
- JWT : payload réduit à l'id, expiration 7 jours par défaut (variable `JWT_EXPIRES_IN`), secret de 32 caractères minimum exigé au démarrage. Le rôle n'est jamais lu dans le token mais en base ; l'inscription ignore tout champ `role`.
- Historique : chaque création, modification, suppression, connexion et inscription est journalisée ; la suppression d'un compte par un administrateur est tracée à son nom.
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
