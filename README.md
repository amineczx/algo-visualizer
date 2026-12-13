# Algo Visualizer

[![Backend CI](../../actions/workflows/backend.yml/badge.svg)](../../actions/workflows/backend.yml)
[![Frontend CI](../../actions/workflows/frontend.yml/badge.svg)](../../actions/workflows/frontend.yml)

**Comprendre les algorithmes en les regardant travailler.** Algo Visualizer est une application web
complète (Angular + Spring Boot) qui exécute les tris et l'algorithme de Dijkstra pas à pas, compare
leur coût, puis vérifie ce qu'on a retenu grâce à des quiz et un suivi de progression.

![Visualiseur de tris pendant l'exécution d'un tri à bulles](docs/screenshots/sorting.png)

**Sommaire :** [Fonctionnalités](#fonctionnalités) · [Galerie](#galerie) · [Architecture](#architecture) ·
[Technologies](#technologies) · [Cloner et lancer le projet](#cloner-et-lancer-le-projet) ·
[Tests](#tests) · [API](#api) · [Sécurité](#sécurité)

## Fonctionnalités

| Domaine | Ce que propose la plateforme |
|---|---|
| **Tris pas à pas** | Tri à bulles, sélection, insertion, fusion et rapide, sur 5 à 200 valeurs : lecture, pause, avance et retour pas à pas, vitesse réglable, compteurs en direct, raccourcis clavier. |
| **Mode Comparer** | Deux algorithmes côte à côte sur le même tableau, avec leurs complexités et le vainqueur à l'arrivée. |
| **Dijkstra sur grille** | Grille de 2 × 2 à 50 × 50, murs dessinés à la souris ou au clavier, départ et arrivée déplaçables, labyrinthes, murs aléatoires, plus court chemin animé. |
| **Scénarios et galerie** | Sauvegarde de ses tableaux et grilles (cases pondérées comprises), privés ou publics, avec lien partageable. |
| **Historique et statistiques** | Chaque exécution est enregistrée (comparaisons, échanges, cases visitées, durée) et agrégée par taille d'entrée. |
| **Quiz** | Complexité, stabilité et « quelle est l'étape suivante ? », corrigés côté serveur avec une explication par question. |
| **Progression, badges, classement** | Un algorithme est maîtrisé après 3 exécutions et un quiz réussi à 80 % ; top 20 de la semaine, du mois ou de toujours. |
| **Comptes et profil** | Inscription, connexion, changement de nom ou de mot de passe, suppression du compte. |
| **Administration** | Back-office réservé au rôle `ADMIN` : quiz, questions, choix et comptes utilisateurs. |

L'interface est en français, avec un thème clair ou sombre et un affichage adapté au mobile. Les
descriptions des algorithmes et les quiz, fournis par l'API, sont en anglais.

## Galerie

### Visualiser et comparer

**Visualiseur de tris.** Les barres déjà triées passent au vert ; les compteurs et la fiche de
complexité relient ce qu'on voit à la théorie.

![Tri à bulles en cours, avec compteurs et fiche de complexité](docs/screenshots/sorting.png)

**Mode Comparer.** Tri à bulles et tri rapide partent du même tableau : le second a terminé quand le
premier est encore à mi-chemin, ce qui rend concrète la différence entre O(n²) et O(n log n).

![Tri à bulles et tri rapide côte à côte](docs/screenshots/compare.png)

**Dijkstra dans un labyrinthe.** Les cases explorées (bleu) et le plus court chemin (jaune) montrent
comment l'algorithme cherche, et pas seulement ce qu'il trouve.

![Plus court chemin trouvé dans un labyrinthe](docs/screenshots/dijkstra.png)

### Partager et analyser

**Galerie publique.** Des cas intéressants prêts à rejouer (pire cas, tableau presque trié, doublons,
labyrinthe), filtrables par algorithme.

![Cartes des scénarios publics avec aperçu](docs/screenshots/gallery.png)

**Statistiques.** Moyennes mesurées sur les exécutions enregistrées, par taille d'entrée, pour
comparer les algorithmes sur des chiffres ; une vue en tableaux est aussi disponible.

![Graphique des comparaisons moyennes par taille de tableau](docs/screenshots/stats.png)

### Apprendre et progresser

**Catalogue des quiz.** Trois quiz par algorithme (complexité, propriétés, déroulement) pour choisir
quoi réviser.

![Liste des quiz disponibles](docs/screenshots/quiz.png)

**Correction d'un quiz.** Le score, la bonne réponse et son explication : une erreur devient une
occasion d'apprendre.

![Score et correction détaillée d'un quiz](docs/screenshots/quiz-result.png)

**Ma progression.** Avancement par algorithme, badges et prochaine étape suggérée, pour savoir quoi
travailler ensuite.

![Tableau de bord de progression](docs/screenshots/progress.png)

**Classement.** La somme des meilleurs scores de quiz sur la période, sans exposer les adresses e-mail.

![Classement de la semaine](docs/screenshots/leaderboard.png)

### Compte

**Connexion.** L'accès aux scénarios, à l'historique et à la progression, avec un compte de
démonstration proposé pour essayer tout de suite.

![Page de connexion](docs/screenshots/login.png)

**Profil.** Gestion du nom affiché, du mot de passe et suppression définitive du compte.

![Page de profil](docs/screenshots/profile.png)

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

Les animations sont calculées dans le navigateur par un moteur TypeScript indépendant d'Angular ;
l'API conserve les comptes, les scénarios, les mesures, les quiz et la progression.

| Dossier | Contenu |
|---|---|
| `backend/` | API REST organisée par fonctionnalité (`auth`, `user`, `algorithm`, `scenario`, `run`, `quiz`, `progress`, `leaderboard`, `admin`, `common`) |
| `frontend/src/app/algorithms/` | moteur des algorithmes en TypeScript pur |
| `frontend/src/app/core/` | authentification, appels à l'API, mise en page |
| `frontend/src/app/features/` | pages, chargées à la demande |
| `frontend/src/app/shared/` | composants réutilisables |
| `frontend/e2e/` | tests de bout en bout |
| `docs/` | [architecture détaillée](docs/architecture.md), [diagrammes de séquence](docs/flows.md), [requêtes d'exemple](docs/api.http), captures |

## Technologies

| Couche | Technologies | Rôle dans le projet |
|---|---|---|
| Interface | Angular 22 (composants autonomes, signals, sans zone.js), Angular CDK, RxJS, TypeScript 6 | Pages, formulaires, dialogues, navigation et appels à l'API |
| Moteur d'algorithmes | TypeScript pur (générateurs d'étapes) | Produit les étapes et les mesures, permet le retour en arrière |
| Présentation | SCSS, variables CSS, SVG | Thèmes clair et sombre, responsive, graphiques |
| API | Java 21, Spring Boot 3.5 (Web, Validation, Actuator) | Points d'accès REST, validation, santé |
| Sécurité | Spring Security, OAuth2 Resource Server (JWT), BCrypt | Authentification, rôles, limite de connexion |
| Données | Spring Data JPA, JdbcClient, MapStruct, Lombok | Persistance, agrégations SQL, conversion en DTO |
| Base | PostgreSQL 16, Flyway | Stockage et schéma versionné, données de démonstration |
| Documentation d'API | springdoc-openapi (Swagger UI) | Exploration et essai des points d'accès |
| Tests back-end | JUnit 5, Mockito, MockMvc, Testcontainers | Tests unitaires et d'intégration sur un vrai PostgreSQL |
| Tests front-end | Vitest, Playwright, ESLint | Tests unitaires, parcours de bout en bout, qualité du code |
| Livraison | Docker (images multi-étapes), nginx non privilégié, Docker Compose, GitHub Actions | Exécution locale de toute la stack et intégration continue |

## Cloner et lancer le projet

### 1. Récupérer le code

```bash
git clone https://github.com/amineczx/algo-visualizer.git
cd algo-visualizer
```

Sans Git : bouton **Code → Download ZIP** sur GitHub, puis décompresser l'archive.

### 2. Configurer l'environnement

```bash
cp .env.example .env
```

Le fichier `.env` n'est pas versionné. Les valeurs d'exemple sont publiques : **avant tout
déploiement, remplacez impérativement `JWT_SECRET`, `POSTGRES_PASSWORD`, `ADMIN_PASSWORD` et
`PGADMIN_DEFAULT_PASSWORD`** (une clé JWT se génère avec `openssl rand -base64 48`). Faites-le avant le
premier démarrage : sur une base existante, modifier `.env` ne change ni le mot de passe PostgreSQL ni
celui de l'administrateur.

### 3a. Avec Docker Compose (recommandé)

Prérequis : Git et Docker avec Docker Compose v2.

```bash
docker compose up -d --build
```

- Application : <http://localhost:4200>
- Swagger UI : <http://localhost:8080/swagger-ui.html> (bouton *Authorize*, avec l'`accessToken` renvoyé
  par `POST /api/auth/login`)

Arrêt : `docker compose down` (les données sont conservées).

### 3b. En local, pour développer

Prérequis : Java 21, Node.js 24 et Docker (pour la base).

```bash
docker compose up -d postgres      # base de données seule

cd backend
./mvnw spring-boot:run             # API sur http://localhost:8080, lit ../.env
```

Dans un second terminal :

```bash
cd frontend
npm ci
npm start                          # http://localhost:4200, /api redirigé vers le port 8080
```

pgAdmin (facultatif) : `docker compose --profile tools up -d`, puis <http://localhost:5050>.

### Comptes

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Utilisateur de démonstration | `demo@algovisualizer.dev` | `demo1234` |
| Administrateur | `ADMIN_EMAIL` du fichier `.env` | `ADMIN_PASSWORD` du fichier `.env` |

Le compte de démonstration, les quiz, les scénarios publics et des exécutions d'exemple ne sont chargés
qu'avec le profil `dev`, celui de Docker Compose : ne l'utilisez pas en production. L'administrateur est
créé au démarrage s'il n'existe pas encore.

## Tests

```bash
cd backend
./mvnw test                        # tests unitaires et d'intégration (Docker requis)

cd ../frontend
npm ci
npm run lint
npm run test:ci                    # tests unitaires
npx playwright install chromium    # une seule fois
npm run e2e                        # tests de bout en bout, API démarrée
```

Les tests de bout en bout créent plusieurs comptes à la suite : démarrez l'API avec une limite de
connexion relevée (`LOGIN_MAX_ATTEMPTS=1000` avec Docker Compose,
`APP_RATE_LIMIT_LOGIN_MAX_ATTEMPTS=1000` avec Maven). Pour les jouer contre la stack Docker :
`E2E_BASE_URL=http://localhost:4200 npm run e2e`.

À chaque push, GitHub Actions exécute les tests du back-end, le lint, les tests unitaires et le build du
front-end, puis construit les deux images Docker. Les tests Playwright se lancent en local.

## API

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

| Variable | Rôle | Défaut |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | accès à la base | obligatoires |
| `POSTGRES_PORT`, `BACKEND_PORT`, `FRONTEND_PORT` | ports sur la machine hôte | `5433`, `8080`, `4200` |
| `JWT_SECRET` | clé de signature HS256, 32 caractères minimum | obligatoire |
| `CORS_ALLOWED_ORIGINS` | origines autorisées, séparées par des virgules | `http://localhost:4200` |
| `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | administrateur créé au démarrage | aucun |
| `LOGIN_MAX_ATTEMPTS` | essais de connexion par minute et par IP (Docker Compose) | `5` |
| `PGADMIN_DEFAULT_PASSWORD` | mot de passe pgAdmin, si le profil `tools` est utilisé | voir `.env.example` |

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
