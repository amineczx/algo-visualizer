# Main flows

Sequence diagrams of the five flows that matter most. Every error response is an RFC 7807
`ProblemDetail` produced by `GlobalExceptionHandler`.

## 1. Register

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant AC as AuthController
    participant AS as AuthService
    participant UR as UserRepository
    participant RTS as RefreshTokenService
    participant ATS as AccessTokenService
    participant DB as PostgreSQL

    C->>AC: POST /api/auth/register {email, username, password}
    AC->>AC: Bean Validation (email format, username pattern, password 8-72 chars + digit)
    alt invalid fields
        AC-->>C: 400 ProblemDetail with errors[{field, message}]
    end
    AC->>AS: register(request)
    AS->>AS: normalise email (trim + lowercase), check password <= 72 bytes (BCrypt limit)
    AS->>UR: existsByEmail / existsByUsernameIgnoreCase
    alt already taken
        AS-->>C: 409 Conflict
    end
    AS->>AS: BCrypt hash of the password
    AS->>UR: saveAndFlush(user role USER)
    UR->>DB: INSERT users (unique indexes as last line of defence)
    AS->>RTS: create(user)
    RTS->>DB: INSERT refresh_tokens (SHA-256 hash only, never the raw token)
    AS->>ATS: issue(user)
    ATS-->>AS: JWT HS256 {sub, role, username, exp = now + 15 min}
    AS-->>AC: AuthResponse
    AC-->>C: 201 Created, Location: /api/auth/me, {accessToken, refreshToken, expiresIn}
```

## 2. Login

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant RL as LoginRateLimitFilter
    participant AC as AuthController
    participant AS as AuthService
    participant UR as UserRepository
    participant RTS as RefreshTokenService
    participant DB as PostgreSQL

    C->>RL: POST /api/auth/login {email, password}
    RL->>RL: sliding window per IP (5 attempts / minute)
    alt limit reached
        RL-->>C: 429 Too Many Requests, Retry-After: n seconds
    end
    RL->>AC: continue the filter chain
    AC->>AS: login(request)
    AS->>UR: findByEmail(normalised email)
    alt unknown email
        AS->>AS: BCrypt check against a dummy hash (same response time)
        AS-->>C: 401 "Invalid email or password"
    else wrong password
        AS-->>C: 401 "Invalid email or password"
    else account disabled by an admin
        AS-->>C: 403 "This account has been disabled"
    end
    AS->>RTS: create(user)
    RTS->>DB: INSERT refresh_tokens(token_hash, expires_at = now + 7 days)
    AS-->>AC: access token + refresh token
    AC-->>C: 200 {accessToken, refreshToken, tokenType: Bearer, expiresIn: 900}
```

## 3. Refresh with rotation and reuse detection

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant AC as AuthController
    participant RTS as RefreshTokenService (one transaction)
    participant DB as PostgreSQL
    participant ATS as AccessTokenService

    C->>AC: POST /api/auth/refresh {refreshToken}
    AC->>RTS: rotate(raw token)
    RTS->>DB: SELECT ... WHERE token_hash = sha256(raw) FOR UPDATE
    Note over RTS,DB: the row lock serialises two concurrent refreshes of the same token
    alt unknown or expired token
        RTS-->>C: 401 "The refresh token is invalid or expired"
    else token already revoked (it was used before: likely stolen)
        RTS->>DB: UPDATE refresh_tokens SET revoked = true WHERE user_id = ?
        Note over RTS,DB: committed despite the exception (noRollbackFor): every session is closed
        RTS-->>C: 401 "This refresh token has already been used; all sessions have been revoked"
    else user disabled
        RTS-->>C: 403
    end
    RTS->>DB: UPDATE old token SET revoked = true
    RTS->>DB: INSERT new refresh token
    RTS-->>AC: Rotation(user, new raw token)
    AC->>ATS: issue(user)
    AC-->>C: 200 {new accessToken, new refreshToken}
```

## 4. Run → progress

```mermaid
sequenceDiagram
    autonumber
    actor C as Client (visitor or logged in)
    participant RC as RunController
    participant RS as RunService (@Transactional)
    participant V as RunMetricsValidator
    participant PS as ProgressService (MANDATORY)
    participant DB as PostgreSQL

    C->>RC: POST /api/runs {algorithmCode, inputSize, comparisons, swaps | visitedNodes, pathLength, durationMs, scenarioId?}
    Note over RC: optional Bearer token: userId = token subject, or null for a visitor
    RC->>RS: record(userId, request)
    RS->>V: check plausibility (category-specific fields, comparisons <= n², visited <= n...)
    alt inconsistent metrics
        V-->>C: 400 ProblemDetail with errors
    end
    opt scenarioId provided
        RS->>DB: load scenario (must be public or owned, same algorithm category and size)
    end
    RS->>DB: INSERT runs
    alt logged-in user
        RS->>PS: recordRun(userId, algorithmId)
        PS->>DB: INSERT INTO user_progress ... ON CONFLICT DO UPDATE runs_count = runs_count + 1, completed = completed OR (runs >= 3 AND best_quiz_score >= 80)
        Note over PS,DB: atomic upsert: no lost increment with concurrent runs
    end
    RS-->>RC: RunResponse
    RC-->>C: 201 Created
    Note over RS,DB: run and progress are committed together, or not at all
```

## 5. Quiz attempt → progress

```mermaid
sequenceDiagram
    autonumber
    actor C as Client (logged in)
    participant QC as QuizController
    participant QAS as QuizAttemptService (@Transactional)
    participant PS as ProgressService (MANDATORY)
    participant DB as PostgreSQL

    C->>QC: GET /api/quizzes/{id}
    QC-->>C: questions and choices WITHOUT the correct answers
    C->>QC: POST /api/quizzes/{id}/attempts {answers: [{questionId, choiceId}]}
    QC->>QAS: submit(userId, quizId, request)
    QAS->>DB: load quiz, questions and choices
    QAS->>QAS: each question at most once, belongs to this quiz, choice belongs to the question
    alt invalid answers
        QAS-->>C: 400 with errors answers[i].questionId / answers[i].choiceId
    end
    QAS->>QAS: server-side correction (unanswered = wrong), percentage = floor(score x 100 / max)
    QAS->>DB: INSERT quiz_attempts (score, max_score, JSONB snapshot of the answers)
    QAS->>PS: recordQuizScore(userId, algorithmId, percentage)
    PS->>DB: INSERT INTO user_progress ... ON CONFLICT DO UPDATE best_quiz_score = GREATEST(best, new), completed = ...
    QAS->>PS: getAlgorithmProgress(userId, algorithmId)
    QAS-->>QC: result per question (selected, correct, explanation) + updated progress
    QC-->>C: 201 Created {score, maxScore, percentage, passed, results, progress}
```
