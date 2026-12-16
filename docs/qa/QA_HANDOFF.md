# QA_HANDOFF — автотесты Smart Elephant (2026-11-26)

Файл для агента, который работает в этом репозитории из командной строки (Claude Code, Codex и т. п.).
Все пути — от корня репозитория. ОС разработчика — Windows (PowerShell).

## Правила
- **Не коммить и не пушить.** Коммиты делает Ната сама. Показывай diff и объясняй изменения: она предпочитает пошаговую совместную работу.
- Общение с Натой — по-русски. Код, комментарии и имена тестов — как принято в проекте (английский; `@DisplayName` можно по-русски).
- Архитектура и стиль — по `AGENTS.md` (feature-first, тесты рядом с фичей).
- Главный риск продукта — то, что расстроит ребёнка 2–6 лет: «неправильно» на верный ответ, зависание, резкий звук. Такие места помечаются 🧸.

## Состояние репозитория
- Ветка **`auth`** (auth step 3: Spring Security, CSRF, сессии в Postgres). `origin/main` = прод, auth там ещё нет.
- Все изменения ниже **не закоммичены**.

## Что уже сделано

### CI — `Claude outputs/deploy.yml`
Новая версия `.github/workflows/deploy.yml`: jobs `backend-tests` (`mvn -B test`) и `frontend-tests` (`npm ci` → lint → build → `npm test`) на каждый push и PR. `deploy` — только `main`, `needs` обоих. **Скопировать поверх `.github/workflows/deploy.yml`** (предыдущий агент не мог записать этот файл). `-DskipTests` в `smart-elephant-backend/Dockerfile` оставлен намеренно.

### Бэкенд — ⚠️ НЕ ПРОГНАНЫ, синтаксис проверен javac
- `smart-elephant-backend/src/test/java/com/smartelephant/service/GameServiceTest.java` — 17 тестов игрового цикла с настоящим `AnswerChecker`: FIRST_TRY / SECOND_TRY / TOGETHER, попытка > 2, тишина + TOGETHER, пустой ответ, «не знаю», повтор POST, язык из профиля, неизвестная тема/сессия, `checkAnswer` ничего не сохраняет, `endGame` (процент, прогресс, наклейка, 0 вопросов).
- `smart-elephant-backend/src/test/java/com/smartelephant/controller/ApiSecurityWebTest.java` — 14 тестов: `@WebMvcTest` (7 контроллеров) + `@Import(SecurityConfig.class)`, сервисы — `@MockBean`. CSRF (без токена 403, cookie `XSRF-TOKEN` → заголовок `X-XSRF-TOKEN` проходит, неверный 403), `/auth/me` 401 → 200, logout 204, ошибки → 400, mp3. Три теста `@Disabled` — BUG_001–003.

Возможные причины падения при первом прогоне: в `@WebMvcTest` подтянется Spring Session JDBC или JPA (нужен DataSource); имена Lombok-геттеров; `@EnableTransactionManagement` на главном классе.

### Фронт — ✅ 536 из 537 зелёные
- Настроено: `frontend/package.json` (скрипты `test`, `test:watch`; devDeps `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`), `package-lock.json`, `vitest.config.ts`, `tsconfig.test.json` (подключён в `tsconfig.json`), `exclude` тестов в `tsconfig.app.json`. `tsc -b`, `npm run lint`, `npm run build` — зелёные.
- Тесты:
  - `src/modules/answer-options/flow/toddlerCardState.test.ts` — фазы малыша × карточки, микрофон.
  - `src/modules/answer-options/buildChoices.test.ts` — все 48 животных × habitat/food/color × 3 уровня; «Кто это?» без похожих животных рядом.
  - `src/shared/i18n/childFacingText.test.ts` — 🧸 запретные слова в репликах слонёнка, `translations.ts` и `smart-elephant-backend/.../content/host_lines.json`.
  - `src/data/animals/catalogContract.test.ts` — каталог бэкенда ↔ картинки фронта.
  - `src/hooks/useSpeechRecognition.test.ts` — поддельный `webkitSpeechRecognition` + fake timers.
  - `src/services/http-client.test.ts` — повторы, таймауты, кэш, **CSRF (красный = BUG_004)**.
  - `src/modules/answer-options/storage.test.ts` — уровень, приватный режим, родительский замок.
- `childFacingText` и `catalogContract` читают файлы бэкенда через `process.cwd()/../smart-elephant-backend`, поэтому `npm test` запускать из `frontend/`.

## Найденные баги
| # | Что | Приоритет | Где тест |
|---|---|---|---|
| BUG_004 | `frontend/src/services/http-client.ts` не отправляет `X-XSRF-TOKEN`, а бэкенд ветки `auth` требует CSRF на всех POST → после слияния `auth` → `main` игра не стартует | **P0 🧸, блокирует слияние** | `http-client.test.ts` (красный намеренно) |
| BUG_001 | `config/SecurityConfig.java` — `permitAll`: прогресс, профиль, звёзды любого ребёнка по id без входа (auth step 4) | P0 приватность | `@Disabled` в `ApiSecurityWebTest` |
| BUG_002 | `POST /api/animals` (`AnimalController.createAnimal`) открыт для всех | P1 | `@Disabled` |
| BUG_003 | Несуществующий ребёнок / сессия → 400 вместо 404 (`QuestionController`, `GameController`, `GlobalExceptionHandler`) | P2 | `@Disabled` |

Ещё:
- **F4:** `http-client` повторяет POST при 5xx/таймауте. Счёт защищён (`existsCorrectAnswer`), но в `answers` пишется вторая строка (`GameServiceTest.repeatedRequestStoresASecondRow`).
- **Тайминги речи** (`frontend/src/hooks/useSpeechRecognition.ts`): ожидание 6 с, пауза 2 с, после final 0,3 с, лимит 8 с от нажатия, а не от первого слова 🧸. Ждёт решения Наты. Документы (`QUESTIONS_TTS_STATUS.md`) говорят 8 / 2,5 / 15 — устарели.

## Задачи по порядку
1. **Прогнать бэкенд:**
   ```powershell
   docker run --rm -v "${PWD}\smart-elephant-backend:/app" -w /app maven:3.9-eclipse-temurin-21 mvn -q test
   ```
   (или `mvn test` в `smart-elephant-backend`, если Maven стоит локально). Починить упавшие тесты. Не ослаблять проверки, чтобы тест «позеленел»: если тест нашёл реальную проблему — сообщить Нате.
2. **Фронт:** `cd frontend; npm install; npm test` → ожидается 536 passed, 1 failed (BUG_004).
3. **Исправить BUG_004** вместе с Натой: в `HttpClient.fetch` для методов кроме GET читать cookie `XSRF-TOKEN` и добавлять заголовок `X-XSRF-TOKEN`. Критерий — тест «BUG_004 …» в `http-client.test.ts` зелёный. Проверить, что первый POST идёт после хотя бы одного GET (сервер выставляет cookie в `CsrfCookieFilter`).
4. **`useToddlerFlow`** (`frontend/src/modules/answer-options/flow/useToddlerFlow.ts`, 430 строк): цикл ask → present → turn → press → right / almost → together → say → listen → done на fake timers и подменённом аудио; «ребёнок-хаос»: нажатия во время present/press игнорируются, 10 нажатий = 1 запрос, unmount чистит таймеры и останавливает звук.
5. **Бэкенд дальше:** `QuestionServiceTest` (NAME первый, темы без повторов, нет SOUND у животных без звука); `/questions/next` по языкам he/ru/uk/неизвестный и уровням; 5 неверных паролей через HTTP → блокировка; JaCoCo-отчёт без жёсткого порога.
6. **`MigrationsIT`** на Testcontainers: Flyway V1–V7 на чистом Postgres 16, сиды V2/V3, `AnimalCatalogSync` без дублей. Нужна зависимость `org.testcontainers:postgresql` и Docker.
7. **Корпус речи:** `smart-elephant-backend/src/test/resources/speech_corpus.csv` (язык; животное; тема; что вернул Web Speech; засчитать?) + `@ParameterizedTest` по `AnswerChecker`.
8. **Playwright E2E** (~10 сценариев, подмена `SpeechRecognition` и `Audio` через `addInitScript`, стек `docker-compose.dev.yml`) и смоук прода после деплоя.

## Соглашения для тестов
- Известный, но неисправленный баг → тест с ожидаемым поведением под `@Disabled("BUG_xxx: …")` (JUnit) / `it.skip` (Vitest), чтобы CI оставался зелёным. Исключение — BUG_004, он намеренно красный.
- Новый баг — описать для Наты: шаги, ожидаемо, фактически, устройство / браузер / язык, приоритет (P0 — игра не работает или ребёнок расстроен; P1 — сценарий неправильный; P2 — косметика), 🧸 если может расстроить ребёнка.
- Бэкенд-юниты — plain Mockito (`mock(...)`), как в `StarsServiceTest`. Контент — через настоящие `AnimalCatalog` / `AnswerChecker`, не моки.
- Фронт — явные импорты из `vitest` (тесты проходят `tsc -b`), без `globals`.

## Открытые вопросы к Нате
1. Когда auth step 4 (BUG_001)?
2. `POST /animals` убрать или закрыть ролью (BUG_002)?
3. Нужна ли серверная дедупликация повторного ответа (F4)?
4. Лимит распознавания 8 с — от нажатия или от первого слова?
