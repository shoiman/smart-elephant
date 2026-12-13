# CLAUDE.md — Smart Elephant

Speech-development game for children aged 2–6 (he / ru / uk, RTL for Hebrew).
Production: https://playsmartelephant.com
Engineering principles are imported from AGENTS.md (single source of truth, do not duplicate here):

@AGENTS.md

This file only adds Claude-specific tool and workflow rules on top of it.

## Communication
- Talk to me in Russian. Work step by step, explain the "why" before big changes (mentor style).
- Ask before anything hard to undo: deleting files, DB migrations that drop data, force-push, changing `.env`.

## File operations (IMPORTANT)
- Create and modify files ONLY with the Write / Edit tools.
- NEVER write file contents through Bash: no `cat << EOF`, `echo >`, `printf >`, `tee`, `sed -i` for multi-line edits.
  Reason: shell breaks on `$`, backticks, quotes and long input, and the command gets rejected.
- Bash is only for running things: build, tests, lint, git, npm, mvn, docker.
- Keep files small and focused. If a new file would be longer than ~300 lines, split it into modules first.
- For long documents, write the skeleton first, then fill sections with Edit.

## Environment
- Dev machine: Windows, repo at `C:\STUDY\smart-elephant`. Prefer commands that work in PowerShell.
- Shell scripts (`*.sh`) must use LF line endings (enforced by `.gitattributes`).
- Port 80 is taken by IIS locally → use `HTTP_PORT=8081`.

## Repository layout
- `frontend/` — React 19 + TypeScript + Vite SPA (the game), served by Caddy (`frontend/Caddyfile`).
- `smart-elephant-backend/` — Java 21, Spring Boot 3, Maven, PostgreSQL 16, Flyway migrations.
- `landing/` — Next.js landing (App Router, standalone), branch `landing`.
- `docker-compose.yml` — full stack: postgres + backend + web (+ landing).
- `deploy.sh` — runs ON THE SERVER only.

## Commands
- Frontend: `npm run lint`, `npm test`, `npm run build` (in `frontend/`). `build` runs `tsc` and catches errors invisible in dev.
- Landing: same three commands in `landing/`.
- Backend: `mvn test`, `mvn spring-boot:run` (in `smart-elephant-backend/`).
- Full stack locally: `docker compose up --build` → http://localhost:8081

## Code style
- All code comments in English. UI texts in he / ru / uk via i18n, never hard-coded.
- TypeScript: explicit types/interfaces, no `any`; no `enum` (use const objects — `erasableSyntaxOnly`); no parameter properties.
- Feature-first folder structure; small components; semantic HTML and ARIA labels; mobile-first (check 390px and 1280px).
- Java: constructor injection, service layer between controllers and repositories, DTOs at the API boundary, DB changes only via new Flyway migrations (never edit applied ones).
- No third-party trackers or external font requests (product privacy principle).

## Git & deploy
- Push to `main` = automatic production deploy (GitHub Actions → server). Work in feature branches (`auth`, `landing`, …); merge to `main` only when lint, tests and build are green.
- One logical step = one commit, message in English.
- Never commit `.env`, secrets, `Claude outputs/`, `remote_server_connection_and_access.txt`.
- On the server only `git pull`; never push from the server.

## Before saying "done"
1. Run lint, tests and build for every part you touched.
2. Show me a short summary of what changed and what to check manually.
