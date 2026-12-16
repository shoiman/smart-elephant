# 🐘 Smart Elephant

Smart Elephant is a multilingual AI-powered educational platform that helps preschool children develop speech, language, and cognitive skills through interactive games.

## Tech Stack

**Frontend:** React, TypeScript, Vite, React Router, Tailwind CSS

**Backend:** Java 21, Spring Boot 3, Spring Security (sessions stored in PostgreSQL), PostgreSQL 16

**AI & audio:** Claude API for game content, Azure AI Speech for text-to-speech (with a persistent audio cache)

**Infrastructure:** Docker, Docker Compose, Caddy (reverse proxy + automatic HTTPS), GitHub Actions (CI/CD)

## Architecture

```
Browser ──HTTPS──> Caddy (web)
                    ├── /        → React static files
                    └── /api/*   → Spring Boot (backend) ──> PostgreSQL
```

All three services run as containers defined in `docker-compose.yml`.

## Run with Docker

1. Copy the environment template and fill in the values:
   ```bash
   cp .env.example .env
   ```
   `POSTGRES_PASSWORD` is required. `CLAUDE_API_KEY` and the Azure Speech keys are optional (without Azure, the browser's built-in voice is used).

2. Build and start the full stack:
   ```bash
   docker compose up --build
   ```

3. Open http://localhost (or http://localhost:8081 if you set `HTTP_PORT=8081` in `.env`, e.g. when port 80 is taken by IIS on Windows).

### Docker setup highlights

- **Multi-stage builds** — the backend is built in a Maven + JDK image and runs in a slim JRE-only Alpine image; the frontend is built with Node and served by Caddy. Final images contain no build tools.
- **Layer caching** — `pom.xml` / `package.json` are copied before the source code, so dependencies are re-downloaded only when they change.
- **Non-root runtime user** and JVM memory sized to the container (`-XX:MaxRAMPercentage=75`).
- **Startup order** — the backend waits for a PostgreSQL healthcheck (`condition: service_healthy`).
- **Named volumes** — database data and synthesized audio survive rebuilds and redeploys.
- **Secrets** come from `.env`, which is git-ignored; compose fails fast if the DB password is missing.

## Local development

Frontend with hot reload + PostgreSQL in Docker:

```bash
docker compose -f docker-compose.dev.yml up
```

Backend from the IDE or:

```bash
cd smart-elephant-backend
mvn spring-boot:run
```

### Checks before merging

```bash
cd frontend && npm run lint && npm test && npm run build
cd smart-elephant-backend && mvn test
```

## Deployment (CI/CD)

Every push to `main` (except docs-only changes) triggers the GitHub Actions workflow `.github/workflows/deploy.yml`:

1. The runner connects to the server over SSH (key and host stored in GitHub Secrets).
2. On the server, `deploy.sh` pulls the latest code, runs `docker compose up -d --build`, prunes old images, and prints container status.

Deploys are serialized with a `concurrency` group, so two pushes never deploy at the same time.

## Project Structure

```
frontend/                 React + TypeScript app (Vite), Caddyfile
smart-elephant-backend/   Spring Boot API
docs/                     Documentation
docker-compose.yml        Production stack
docker-compose.dev.yml    Local development
deploy.sh                 Server-side deploy script
```

<!-- Add this line to the structure above once the landing is merged into main:
landing/                  Next.js landing page (branch `landing`)
-->

## Roadmap

- Redis caching
- Kafka for async processing
- Kubernetes
- AWS
