# Architecture

Algo Visualizer is a REST API (Spring Boot 3, Java 21) backed by PostgreSQL 16. The Angular front end
(coming soon) animates the algorithms in the browser and sends the resulting metrics to the API, which
stores them, aggregates statistics, corrects quizzes and tracks each user's progress.

## Layers

```mermaid
flowchart TB
    client["Client<br/>(Angular SPA, REST Client, Swagger UI)"]

    subgraph api["Spring Boot application"]
        direction TB
        subgraph web["Security & web layer"]
            filters["Security filter chain<br/>CORS · login rate limit · JWT validation"]
            controllers["@RestController<br/>validation (Bean Validation) · pagination · sort whitelist"]
            advice["GlobalExceptionHandler<br/>RFC 7807 ProblemDetail"]
        end
        subgraph domain["Service layer"]
            services["@Service + @Transactional<br/>business rules · ownership checks · progress updates"]
            mappers["MapStruct mappers<br/>entity → DTO"]
        end
        subgraph data["Data access layer"]
            repos["Spring Data JPA repositories<br/>@EntityGraph · native upserts"]
            jdbc["JdbcClient queries<br/>stats & leaderboard aggregates"]
        end
    end

    db[("PostgreSQL 16<br/>schema managed by Flyway")]

    client -- "HTTPS / JSON + Bearer JWT" --> filters
    filters --> controllers
    controllers --> services
    services --> mappers
    services --> repos
    services --> jdbc
    repos --> db
    jdbc --> db
    controllers -. exceptions .-> advice
    filters -. "401 / 403 / 429" .-> advice
```

| Layer | Responsibility | Never does |
|---|---|---|
| Controller | HTTP mapping, input validation, pagination limits, sort whitelist | business rules, transactions |
| Service | business rules, authorization on data (ownership), transactions | HTTP concerns |
| Repository | data access; aggregates are computed by SQL, not in Java | business decisions |
| Mapper | entity → DTO; entities never leave the service layer | — |

### Package organisation (by feature)

```
com.amine.algovisualizer
├── auth          register, login, refresh token rotation, logout
├── user          profile, password change, account deletion
├── algorithm     reference catalogue (6 algorithms)
├── scenario      saved inputs (arrays / grids), public or private
├── run           executions sent by the front end + SQL statistics
├── quiz          quizzes, server-side correction, attempts
├── progress      per-algorithm progress, updated in the same transaction
├── leaderboard   weekly / monthly / all-time ranking
├── admin         quiz authoring, user management, admin bootstrap
└── common        security, configuration, errors, pagination, rate limiting
```

### Key decisions

- **Stateless authentication**: short access JWT (15 min, HS256, validated by Spring Security's
  resource server) + opaque refresh token (7 days) stored **hashed** (SHA-256) in the database. Each
  refresh rotates the token; reusing an already rotated token revokes every session of the user
  (theft detection).
- **Flyway owns the schema** (`ddl-auto=validate`): constraints (CHECK, unique, partial indexes,
  ON DELETE) live in the database, so the data stays consistent even if a bug slips into the code.
  Demo data is a repeatable migration loaded only by the `dev` profile.
- **Aggregations in SQL**: stats (size buckets, averages) and the leaderboard (best score per quiz,
  `RANK()`) are single queries; the Java side never loads whole tables.
- **Progress in the same transaction** as the run or attempt that causes it, written with an atomic
  `INSERT ... ON CONFLICT DO UPDATE` (no lost update under concurrency). `ProgressService` requires
  an existing transaction (`Propagation.MANDATORY`).
- **One error format**: every error, including those raised in security filters, goes through the
  single `@RestControllerAdvice` and is returned as `application/problem+json`.

## Data model

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "owns (cascade)"
    USERS ||--o{ SCENARIOS : "creates (cascade)"
    USERS |o--o{ RUNS : "records (nullable: visitors)"
    USERS ||--o{ QUIZ_ATTEMPTS : "submits (cascade)"
    USERS ||--o{ USER_PROGRESS : "has (cascade)"
    ALGORITHMS ||--o{ SCENARIOS : "is used by"
    ALGORITHMS ||--o{ RUNS : "is executed in"
    ALGORITHMS ||--o{ QUIZZES : "is tested by"
    ALGORITHMS ||--o{ USER_PROGRESS : "is tracked in"
    SCENARIOS |o--o{ RUNS : "input of (set null)"
    QUIZZES ||--o{ QUIZ_QUESTIONS : "contains (cascade)"
    QUIZ_QUESTIONS ||--o{ QUIZ_CHOICES : "offers (cascade)"
    QUIZZES ||--o{ QUIZ_ATTEMPTS : "is attempted in (cascade)"

    USERS {
        uuid id PK
        varchar email UK "lowercase"
        varchar username UK "case-insensitive"
        varchar password_hash "BCrypt"
        varchar role "USER | ADMIN"
        boolean enabled
        timestamptz created_at
        timestamptz updated_at
    }
    REFRESH_TOKENS {
        bigint id PK
        uuid user_id FK
        varchar token_hash UK "SHA-256 hex"
        timestamptz expires_at
        boolean revoked
        timestamptz created_at
    }
    ALGORITHMS {
        bigint id PK
        varchar code UK "BUBBLE_SORT ... DIJKSTRA"
        varchar name
        varchar category "SORTING | PATHFINDING"
        varchar time_complexity_best
        varchar time_complexity_avg
        varchar time_complexity_worst
        varchar space_complexity
        boolean stable "null for pathfinding"
        text description
    }
    SCENARIOS {
        bigint id PK
        uuid user_id FK
        bigint algorithm_id FK
        varchar title
        varchar input_type "ARRAY | GRID"
        jsonb input_data
        boolean is_public "partial index"
        timestamptz created_at
        timestamptz updated_at
    }
    RUNS {
        bigint id PK
        uuid user_id FK "nullable"
        bigint algorithm_id FK
        bigint scenario_id FK "nullable"
        int input_size
        bigint comparisons
        bigint swaps "sorting only"
        int visited_nodes "pathfinding only"
        int path_length "pathfinding only"
        bigint duration_ms
        timestamptz created_at "indexed"
    }
    QUIZZES {
        bigint id PK
        bigint algorithm_id FK
        varchar title
        text description
        timestamptz created_at
        timestamptz updated_at
    }
    QUIZ_QUESTIONS {
        bigint id PK
        bigint quiz_id FK
        int position
        varchar question_type "COMPLEXITY | STABILITY | NEXT_STEP"
        text prompt
        text explanation
    }
    QUIZ_CHOICES {
        bigint id PK
        bigint question_id FK
        int position
        varchar label
        boolean correct "one per question (partial unique index)"
    }
    QUIZ_ATTEMPTS {
        bigint id PK
        uuid user_id FK
        bigint quiz_id FK
        int score
        int max_score
        jsonb answers "snapshot of the corrected answers"
        timestamptz created_at "indexed"
    }
    USER_PROGRESS {
        uuid user_id PK, FK
        bigint algorithm_id PK, FK
        int runs_count
        int best_quiz_score "0-100, nullable"
        boolean completed
        timestamptz last_activity_at
    }
```

### Integrity rules enforced by the database

- Every foreign key is indexed; `users.email`, `runs.created_at` and `scenarios.is_public` too.
- `quiz_choices`: partial unique index `(question_id) WHERE correct`: at most one correct choice.
- `scenarios`: `input_data` must be a JSON array for `ARRAY` and an object with `cells` for `GRID`.
- `algorithms`: `stable` is set for sorting algorithms and null for pathfinding ones.
- `quiz_attempts`: `0 <= score <= max_score`, `answers` is a JSON array.
- `refresh_tokens`: `expires_at > created_at`, hash exactly 64 characters.
- Deleting a user cascades to everything they own; deleting a scenario keeps its runs
  (`scenario_id` set to null) so that statistics are not altered.

## Completion rule

An algorithm is **completed** when the user has recorded **at least 3 runs** of it and **passed a quiz**
on it with **at least 80 %**. The completion percentage shown to the user weighs both halves equally:
`floor(50 × min(runs, 3) / 3 + 50 × min(bestQuiz, 80) / 80)`.
