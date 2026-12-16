# Deployment — статус (обновлено 2026-11-08)

## 🌐 Игра в продакшене — ✅ https://playsmartelephant.com (с 2026-11-08)
- Также работает https://www.playsmartelephant.com.
- HTTPS работает: Caddy получил сертификаты Let's Encrypt для обоих адресов; `http://` редиректит на `https://`.
- Старый временный адрес `2-28-196-51.sslip.io` (2026-10-12 — 2026-11-08) больше не обслуживается.
- Сервер: Hetzner **CAX11** `smart-elephant`, IPv4 `2.28.196.51`, Nuremberg, Ubuntu 24.04.
- Подключение: `ssh root@2.28.196.51` (ключ ed25519 с ноутбука).
- Код: `/opt/smart-elephant` (git clone из GitHub `shoiman/smart-elephant`).
- Репозиторий **приватный** (с 2026-11-08). Сервер читает его по SSH deploy-ключу:
  - ключ `~/.ssh/github_deploy` (ed25519, без passphrase), в `~/.ssh/config` для `Host github.com` (`IdentitiesOnly yes`);
  - GitHub → Settings → Deploy keys → `hetzner-server`, **read-only**;
  - remote: `git@github.com:shoiman/smart-elephant.git`;
  - проверка: `ssh -T git@github.com` → `Hi shoiman/smart-elephant!`.
  - Это не тот ключ, которым GitHub Actions заходит на сервер (`smart_elephant_deploy`, см. «Автодеплой»).
- `.env` на сервере: `POSTGRES_PASSWORD` сгенерирован `openssl rand -hex 24`, `SITE_ADDRESS="playsmartelephant.com, www.playsmartelephant.com"` (кавычки нужны из-за пробела), `HTTP_PORT=80`. Хранится только на сервере.
- Docker Engine из официального репозитория Docker + compose plugin (v5.6.0).
- Hetzner Cloud Firewall `smart-elephant-fw`: inbound TCP 22, 80, 443 + ICMP; outbound — всё разрешено.
- Проверено: игра открывается, вопросы генерируются, ответы сохраняются.

### Правило
На ноутбуке — код и `git add/commit/push`. На сервере — только `git pull`. С сервера не пушим.

## 🚀 Автодеплой (CI/CD) — ✅ (2026-11-01)
`git push` в `main` → GitHub Actions → SSH на сервер → `git pull --ff-only && bash deploy.sh`.

- **Workflow:** `.github/workflows/deploy.yml`
  - Триггеры: push в `main` (кроме `docs/**` и `**/*.md` — `paths-ignore`) + ручной запуск `workflow_dispatch` (кнопка Run workflow во вкладке Actions).
  - `concurrency: deploy-production` — деплои идут по очереди; `timeout-minutes: 30`.
  - SSH без сторонних actions: ключ и known_hosts пишутся из секретов в `~/.ssh` раннера.
- **Скрипт:** `deploy.sh` в корне репо (запускается НА СЕРВЕРЕ): `git pull --ff-only` → `docker compose up -d --build` → `docker image prune -f` → `docker compose ps` → вывод последнего коммита. `set -euo pipefail`.
- **`.gitattributes`:** `*.sh text eol=lf` (иначе CRLF с Windows ломает bash).
- **Секреты репозитория** (Settings → Secrets and variables → Actions): `DEPLOY_HOST`, `DEPLOY_USER` (=root), `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`.
- **Deploy-ключ:** отдельный ed25519 `%USERPROFILE%\.ssh\smart_elephant_deploy` (без passphrase), публичная часть добавлена в `/root/.ssh/authorized_keys` на сервере. Личный ключ в GitHub не передавался.
- Нюансы по пути:
  - Windows `ssh-keyscan` → `choose_kex: unsupported KEX method` (старый OpenSSH в Windows). known_hosts получили на сервере: `ssh root@2.28.196.51 "ssh-keyscan -t ed25519 2.28.196.51 2>/dev/null"`.
  - Файлы создавали из PowerShell через `[IO.File]::WriteAllText(..., UTF8Encoding $false)` с заменой CRLF→LF (без BOM).
- Первый прогон Actions — Success.

### Как обновить игру сейчас
Просто `git push` в `main`, смотреть https://github.com/shoiman/smart-elephant/actions.
Вручную (если нужно): `ssh root@2.28.196.51 "cd /opt/smart-elephant && bash deploy.sh"`.

## 🏷️ Домен — ✅ playsmartelephant.com (2026-11-08)
- Регистратор: **Cloudflare Registrar** (цена реестра без наценки), $11.17/год, продление по той же цене, **автопродление включено**.
- Выбор: `smartelephant.com/.net/.org` заняты; `.com` выбран вместо `smartelephant.app` — привычнее для родителей.
- Регистрант — частное лицо (Personal), данные скрыты в WHOIS. Email регистранта нужно подтвердить по письму от Cloudflare.
- DNS в Cloudflare (у Cloudflare Registrar свой DNS обязателен):
  - `A  @    → 2.28.196.51` — **DNS only** (серое облачко)
  - `A  www  → 2.28.196.51` — **DNS only**
- Почему DNS only: сертификат получает Caddy (Let's Encrypt); прокси Cloudflare (оранжевое облачко) не нужен и может мешать. Предупреждение Cloudflare «Proxying is required…» игнорируем.
- Проверка DNS с ноутбука: `nslookup playsmartelephant.com` → `2.28.196.51`.

### Как сменить или добавить адрес
1. В Cloudflare DNS: A-запись → `2.28.196.51`, DNS only. Дождаться, пока `nslookup` вернёт этот IP.
2. На сервере: `sed -i 's/^SITE_ADDRESS=.*/SITE_ADDRESS="<адрес1>, <адрес2>"/' .env && docker compose up -d`
3. `docker compose logs web | grep "certificate obtained"` — по строке на каждый адрес. (`logs -f` не завершается сам — выход Ctrl+C.)

## Решение
- Хостинг: VPS Hetzner **CAX11** (ARM64 Ampere, 2 vCPU / 4 GB / 40 GB), **$7.59/мес** с IPv4 (без НДС).
  - Изначально планировали x86 **CX23**, но он был недоступен ("Limited availability") во всех локациях на 2026-10-12.
  - ARM не проблема: образы собираются прямо на сервере, все базовые образы multi-arch.
- Аккаунт Hetzner: верификация через пополнение кредита картой; 2FA включена.
- Всё в одном `docker-compose`: postgres + backend + web (Caddy). Отдельная платная БД не нужна.
- pgvector и Redis в коде пока НЕ используются, в compose их нет — добавить, когда дойдём до RAG/кэша.

## Локальная сборка — ✅ (2026-10-07)
Файлы в `C:\STUDY\smart-elephant`:
- `docker-compose.yml` — полный стек (postgres:16-alpine, backend, web)
- `docker-compose.dev.yml` — старый dev compose (Vite dev server + postgres), использует `frontend/Dockerfile.dev`
- `smart-elephant-backend/Dockerfile` — multi-stage: maven:3.9-temurin-21 → temurin:21-jre-alpine
- `frontend/Dockerfile` — multi-stage: node:22 `npm run build` → caddy:2-alpine
- `frontend/Caddyfile` — `/api/*` → `backend:8080`, остальное SPA; `SITE_ADDRESS` из env
- `.env` (не в git) / `.env.example` (в git)
- Фронт ходит на API по относительному `/api` → CORS не нужен

Локально: `docker compose up --build` → http://localhost:8081 (порт 80 занят IIS Windows → `HTTP_PORT=8081`).

## Исправлено по пути
- Старый Docker Desktop (~2021) + новое ядро WSL → `no cgroup mount found`. Решение: переустановка свежего Docker Desktop.
- `npm run build` (tsc) падал на 19 ошибках, невидимых в dev-режиме: `useAsync.retry` → `Promise<T>`; `enum` → const-объекты (`erasableSyntaxOnly`); parameter properties в `HttpClientError` → явные поля; ключ `reward.excellent`; неиспользуемые импорты.

## Git — ✅
GitHub `shoiman/smart-elephant`. В `.gitignore`: `Claude outputs/`, `PHASE_5_*.md`, `gamePrompts.ts`, `remote_server_connection_and_access.txt` (личные заметки по серверу, локально в корне проекта).

## Следующие шаги
1. Автодеплой: тест с реальным изменением кода (шаг 5); опционально healthcheck после деплоя (шаг 6).
2. Бэкапы: Hetzner Backups (+20%) и/или `pg_dump` по cron.
3. Логика игры:
   - Голосового ввода пока НЕТ — ответ через `window.prompt` (GamesPage.tsx). HTTPS уже готов для микрофона (getUserMedia / SpeechRecognition требуют https).
   - Mock-валидация ответов засчитывает почти любой ответ (напр. "lion" на жирафа → isCorrect=true) — заглушка до подключения Claude API (Phase 2).
4. Позже, по желанию: редирект `www` → основной домен в Caddyfile (сейчас оба адреса просто открывают сайт).
