# Algo Visualizer

[![Backend CI](../../actions/workflows/backend.yml/badge.svg)](../../actions/workflows/backend.yml)
[![Frontend CI](../../actions/workflows/frontend.yml/badge.svg)](../../actions/workflows/frontend.yml)

Un simulateur éducatif d'algorithmes : on regarde les tris et l'algorithme de Dijkstra s'exécuter pas
à pas, on compare leur coût sur ses propres données, on se teste avec des quiz et on suit sa
progression.

Le dépôt contient une **API REST** (Spring Boot 3, PostgreSQL) dans `backend/` et une **application
Angular** (SPA) dans `frontend/`.

## Fonctionnalités

- **Visualiseur de tris** : tri à bulles, sélection, insertion, fusion et rapide, avec lecture, pause,
  pas à pas avant et arrière, réglage de la vitesse et de la taille, raccourcis clavier.
- **Mode Comparer** : deux algorithmes côte à côte sur le même tableau.
- **Dijkstra sur grille** : murs dessinés à la souris ou au clavier, départ et arrivée déplaçables,
  labyrinthes et murs aléatoires, cases pondérées dans les scénarios.
- **Scénarios** : sauvegarde de ses propres données (tableaux de 5 à 200 valeurs, grilles jusqu'à
  50 × 50), privées ou partagées dans la galerie publique, avec un lien partageable.
- **Historique et statistiques** : chaque exécution est enregistrée (comparaisons, échanges, cases
  visitées, durée) et agrégée par taille d'entrée.
- **Quiz** : complexité, stabilité et « quelle est l'étape suivante ? », corrigés côté serveur avec une
  explication par question.
- **Progression et badges** : un algorithme est maîtrisé après 3 exécutions et un quiz réussi à 80 %.
- **Classement** : top 20 de la semaine, du mois ou de toujours, sans exposer les e-mails.
- **Administration** : gestion des quiz, des questions et des comptes (rôle `ADMIN`).
- **Interface** : thème clair ou sombre, affichage adapté au mobile, navigation au clavier.

L'interface est en français. Les descriptions des algorithmes et les quiz, fournis par l'API, sont en
anglais.

## Captures d'écran

| Visualiseur de tris | Mode Comparer |
|---|---|
| ![Tri à bulles en cours](docs/screenshots/sorting.png) | ![Tri à bulles et tri rapide côte à côte](docs/screenshots/compare.png) |

| Dijkstra dans un labyrinthe | Galerie publique |
|---|---|
| ![Plus court chemin trouvé dans un labyrinthe](docs/screenshots/dijkstra.png) | ![Scénarios publics](docs/screenshots/gallery.png) |

| Statistiques | Catalogue des quiz |
|---|---|
| ![Comparaisons moyennes par taille de tableau](docs/screenshots/stats.png) | ![Liste des quiz](docs/screenshots/quiz.png) |

| Correction d'un quiz | Progression |
|---|---|
| ![Score et correction détaillée](docs/screenshots/quiz-result.png) | ![Progression par algorithme](docs/screenshots/progress.png) |

| Classement | Connexion |
|---|---|
| ![Classement de la semaine](docs/screenshots/leaderboard.png) | ![Page de connexion](docs/screenshots/login.png) |

| Profil |  |
|---|---|
| ![Page de profil](docs/screenshots/profile.png) | |

## Architecture

```mermaid
flowchart LR
    nav["Navigateur<br/>SPA Angular"] --> nginx["nginx<br/>fichiers statiques + proxy /api"]
    nginx -- "JSON + JWT" --> api
    subgraph api["API Spring Boot"]
        direction TB
        sec["Filtres de sécurité<br/>CORS · limite de débit · JWT"] --> ctrl["Contrôleurs"] --> svc["Services<br/>(transactions)"] --> repo["Accès aux données<br/>JPA · JdbcClient"]
    end
    repo --> db[("PostgreSQL 16<br/>Flyway")]
```

| Dossier | Contenu |
|---|---|
| `backend/` | API, organisée par fonctionnalité (`auth`, `user`, `algorithm`, `scenario`, `run`, `quiz`, `progress`, `leaderboard`, `admin`, `common`) |
| `frontend/src/app/algorithms/` | moteur des algorithmes en TypeScript pur, sans dépendance à Angular |
| `frontend/src/app/core/` | authentification, appels à l'API, mise en page |
| `frontend/src/app/features/` | pages, chargées à la demande |
| `frontend/src/app/shared/` | composants réutilisables |
| `frontend/e2e/` | tests de bout en bout |
| `docs/` | [architecture détaillée](docs/architecture.md), [diagrammes de séquence](docs/flows.md), [requêtes d'exemple](docs/api.http), captures |

## Technologies

| Domaine | Choix |
|---|---|
| Back-end | Java 21, Spring Boot 3.5 (Web, Data JPA, Security, Validation, Actuator), MapStruct, Lombok |
| Base de données | PostgreSQL 16, schéma versionné avec Flyway |
| Authentification | jeton d'accès JWT (15 min) et jeton de rafraîchissement à rotation, stocké haché |
| Front-end | Angular 22 (composants autonomes, signals, sans zone.js), SCSS, graphiques SVG |
| Documentation d'API | springdoc-openapi (Swagger UI) |
| Tests | JUnit 5, Mockito, Testcontainers, Vitest, Playwright |
| Livraison | images Docker multi-étapes, Docker Compose, GitHub Actions |

## Lancement avec Docker

Prérequis : Docker avec Docker Compose v2.

```bash
cp .env.example .env          # puis remplacer les secrets (JWT_SECRET, mots de passe)
docker compose up -d --build  # base, API et application web ; migrations et données de démo au démarrage
```

- Application : <http://localhost:4200>
- Swagger UI : <http://localhost:8080/swagger-ui.html> (bouton *Authorize*, avec l'`accessToken` renvoyé
  par `POST /api/auth/login`)

Arrêt : `docker compose down` (les données sont conservées).

### Comptes

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Utilisateur de démonstration | `demo@algovisualizer.dev` | `demo1234` |
| Administrateur | `ADMIN_EMAIL` du fichier `.env` | `ADMIN_PASSWORD` du fichier `.env` |

Le compte de démonstration, 18 quiz, des scénarios publics et des exécutions d'exemple ne sont chargés
qu'avec le profil `dev`, celui de Docker Compose. L'administrateur est créé au démarrage s'il n'existe
pas encore.

> Cette configuration est faite pour le développement local. Avant tout déploiement, changez tous les
> secrets et n'utilisez pas le profil `dev`.

## Lancement en local (sans conteneur applicatif)

Prérequis : Java 21, Node.js 24, Docker (pour la base).

```bash
docker compose up -d postgres      # base de données seule

cd backend
./mvnw spring-boot:run             # API sur http://localhost:8080, lit ../.env

cd ../frontend                     # dans un second terminal
npm ci
npm start                          # http://localhost:4200, /api redirigé vers le port 8080
```

pgAdmin (facultatif) : `docker compose --profile tools up -d`, puis <http://localhost:5050>.

## Tests

```bash
cd backend
./mvnw test                        # tests unitaires et d'intégration (Docker requis)

cd ../frontend
npm run lint
npm run test:ci                    # tests unitaires
npx playwright install chromium    # une seule fois
npm run e2e                        # tests de bout en bout, API démarrée
```

Les tests de bout en bout créent plusieurs comptes à la suite : démarrez l'API avec une limite de
connexion relevée (`LOGIN_MAX_ATTEMPTS=1000` avec Docker Compose,
`APP_RATE_LIMIT_LOGIN_MAX_ATTEMPTS=1000` avec Maven). Pour les jouer contre la stack Docker :
`E2E_BASE_URL=http://localhost:4200 npm run e2e`.

GitHub Actions vérifie à chaque push les tests du back-end, le lint, les tests et le build du front-end,
ainsi que la construction des deux images Docker.

## Aperçu de l'API

| Domaine | Points d'accès | Accès |
|---|---|---|
| Authentification | `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `GET /api/auth/me` | public / utilisateur |
| Profil | `PATCH /api/users/me`, `PUT /api/users/me/password`, `DELETE /api/users/me` | utilisateur |
| Catalogue | `GET /api/algorithms`, `GET /api/algorithms/{code}` | public |
| Scénarios | `GET /api/scenarios/public`, CRUD sur `/api/scenarios` | public / propriétaire |
| Exécutions | `POST /api/runs`, `GET /api/runs/me`, `GET /api/stats/algorithms` | public / utilisateur |
| Quiz | `GET /api/quizzes`, `GET /api/quizzes/{id}`, `POST /api/quizzes/{id}/attempts`, `GET /api/quizzes/attempts/me` | public / utilisateur |
| Progression | `GET /api/progress/me` | utilisateur |
| Classement | `GET /api/leaderboard?period=WEEK\|MONTH\|ALL` | public |
| Administration | `/api/admin/quizzes`, `/api/admin/questions`, `/api/admin/choices`, `/api/admin/users` | administrateur |

Les listes sont paginées (`page`, `size` jusqu'à 50, `sort` limité à une liste autorisée). Les erreurs
suivent la [RFC 7807](https://www.rfc-editor.org/rfc/rfc7807), avec un tableau `errors` de
`{field, message}` pour les erreurs de validation.

## Configuration

Les secrets viennent de variables d'environnement (voir [.env.example](.env.example)) ; `.env` n'est
pas versionné.

| Variable | Rôle | Défaut |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | accès à la base | obligatoires |
| `POSTGRES_PORT`, `BACKEND_PORT`, `FRONTEND_PORT` | ports sur la machine hôte | `5433`, `8080`, `4200` |
| `JWT_SECRET` | clé de signature HS256, 32 caractères minimum | obligatoire |
| `CORS_ALLOWED_ORIGINS` | origines autorisées, séparées par des virgules | `http://localhost:4200` |
| `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | administrateur créé au démarrage | aucun |
| `LOGIN_MAX_ATTEMPTS` | essais de connexion par minute et par IP (Docker Compose) | `5` |

## Sécurité

- Mots de passe hachés avec BCrypt ; un e-mail inconnu déclenche aussi une vérification, pour que le
  temps de réponse ne révèle pas les comptes existants.
- Jetons de rafraîchissement aléatoires, stockés hachés (SHA-256), remplacés à chaque usage ; la
  réutilisation d'un ancien jeton ferme toutes les sessions du compte.
- Changer de mot de passe ou désactiver un compte révoque ses sessions.
- Côté navigateur, le jeton d'accès reste en mémoire et le jeton de rafraîchissement dans
  `sessionStorage`. Une faille XSS pourrait le lire : un cookie `HttpOnly`, `Secure`, `SameSite` serait
  l'alternative, au prix d'une protection CSRF côté API.
- Connexion limitée à 5 essais par minute et par IP (`429` avec `Retry-After`).
- Actuator n'expose que `health` et `info` ; les erreurs ne renvoient jamais de trace d'exécution.
