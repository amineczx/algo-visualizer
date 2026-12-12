# Algo Visualizer

Educational algorithm simulator: animated sorting algorithms and Dijkstra on a grid.

This repository currently contains the **back-end** (Spring Boot 3, Java 21, PostgreSQL 16).
The full documentation is a work in progress.

## Quick start

```bash
cp .env.example .env
docker compose up -d
cd backend && ./mvnw spring-boot:run
```

Health check: <http://localhost:8080/actuator/health>
