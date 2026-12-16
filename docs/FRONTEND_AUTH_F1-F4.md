# Фронт для регистрации: этапы Ф1–Ф4

*27 ноября 2026. Ветка `auth`. Бэкенд готов (шаги 1–4 закоммичены). Эти этапы не зависят от макетов дизайнера. Экраны (Ф5–Ф10) — позже, по макетам.*

## Правила работы
- Ветка `auth`. **В `main` не пушить и не сливать** (push в main = деплой на прод).
- **Каждый этап — отдельный коммит** и push в `origin/auth`, только когда в `frontend/` проходят `npm run lint`, `npm test`, `npm run build`.
- Комментарии в коде — на английском. Стиль — как в существующем коде (`components/`, `modules/`, `shared/`, `services/`).
- Все новые тексты — в `shared/i18n/translations.ts` на **he, ru, uk**.
- Если решение не описано здесь и влияет на поведение — остановись и спроси.
- После каждого этапа — короткий отчёт: что сделано, что проверено, что не получилось.

## Как запускать для ручной проверки
- Postgres: `docker compose -f docker-compose.dev.yml up -d postgres`.
- Бэкенд: `mvn spring-boot:run` в `smart-elephant-backend` (порт 8080, всё под `/api`).
- Фронт: `npm run dev` в `frontend` (порт 5173).

## API бэкенда (всё под `/api`)
POST/PUT/PATCH/DELETE требуют заголовок `X-XSRF-TOKEN` = значение cookie `XSRF-TOKEN` (бэкенд ставит cookie на любой ответ, например на `GET /auth/me`). Сессия — httpOnly cookie `SESSION`. Ошибки — JSON `{status, error, code, message}`; фронт показывает текст **по `code`**.

| Запрос | Кто | Ответ / коды ошибок |
|---|---|---|
| `GET /auth/me` | родитель | `{email, children[]}`; 401 без входа |
| `POST /auth/register` `{email, password, privacyConsent}` | все | 201 `{email, children}` + вход; `INVALID_EMAIL`, `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`, `CONSENT_REQUIRED`, `EMAIL_TAKEN` |
| `POST /auth/login` `{email, password}` | все | `{email, children}`; `INVALID_CREDENTIALS`, `TOO_MANY_ATTEMPTS` |
| `POST /auth/logout` | все | 204 |
| `POST /auth/guest` `{language}` | все | гость сессии `Child` (создаётся при первом вызове, дальше тот же) |
| `DELETE /auth/account` `{password}` | родитель | 204; `WRONG_PASSWORD` |
| `GET /children` | родитель | свои дети |
| `POST /children` `{name, avatar, birthYear?, birthMonth?, language?}` | родитель | 201 `Child`; `NAME_REQUIRED`, `NAME_TOO_LONG`, `INVALID_AVATAR`, `AVATAR_TAKEN`, `INVALID_BIRTH_DATE`, `TOO_MANY_CHILDREN`. Если в сессии есть гость — он становится этим ребёнком со звёздами |
| `PUT /children/{id}` | родитель | те же коды |
| `DELETE /children/{id}` | родитель | 204 |
| `PATCH /children/{id}/settings` `{language?, answerLevel?}` | свой ребёнок или гость | `Child`; `INVALID_LANGUAGE`, `INVALID_ANSWER_LEVEL` |
| `GET /children/{id}`, `/children/{id}/stars`, `/progress/{id}`, `/questions/next?childId=`, `POST /games/*` | свой ребёнок или гость | 404 для чужих |

`Child` = `{id, name, avatar, birthYear, birthMonth, language, answerLevel, guest, createdAt}`; у гостя `name` и `avatar` = null.

---

## Ф1. Транспорт: cookie, CSRF, коды ошибок
**Зачем:** сейчас все POST получают 403 (нет CSRF), cookie сессии не отправляется.

1. **Vite proxy** в `vite.config.ts`: `/api` → `process.env.VITE_PROXY_TARGET ?? "http://localhost:8080"`. В dev `API_CONFIG.BASE_URL` = `/api` (как на проде через Caddy). Проверь `Dockerfile.dev`/`docker-compose.dev.yml`: если фронт в контейнере — цель `http://host.docker.internal:8080`.
2. `services/http-client.ts`:
   - `credentials: "include"` во всех запросах;
   - для POST/PUT/PATCH/DELETE — заголовок `X-XSRF-TOKEN` из cookie `XSRF-TOKEN`; если cookie нет — сначала `GET /auth/me` (401 — нормально, cookie всё равно придёт), потом запрос;
   - `HttpClientError` получает поле `code` из тела ответа;
   - 204 / пустое тело — не парсить JSON;
   - не кэшировать `/auth/*`, `/children*`, `/progress*`; публичный метод `clearCache()`;
   - ретраи только для GET и сетевых ошибок, изменяющие запросы не повторять.
3. Новые сервисы: `services/authService.ts` (me, register, login, logout, guest, deleteAccount) и `services/childrenService.ts` (list, create, update, remove, updateSettings). Типы в `services/api-types.ts`: `Me`, `Child`, `ChildProfileForm`, `ChildSettings`, `ApiErrorCode` (union всех кодов из таблицы).
4. i18n: ключи `errors.<CODE>` для всех кодов + `errors.NETWORK` («Нет связи, попробуйте ещё раз») + `errors.UNKNOWN`. Хелпер `errorMessage(error, t)`.
5. Удалить неиспользуемые `GameService.getGameSession` и `ENDPOINTS.games.get`.

**Тесты (Vitest):** CSRF-заголовок есть у POST и нет у GET; `code` достаётся из ответа об ошибке; ответ 204 не ломает клиент; POST не повторяется при 500.
**Коммит:** `Frontend: cookies, CSRF and error codes in http client (auth F1)`

## Ф2. Сессия и текущий ребёнок — игра снова работает
**Зачем:** `MOCK_CHILD_ID = 1` больше не существует в базе.

1. `app/session/SessionProvider.tsx` + `useSession()`, подключить в `app/providers/index.tsx`:
   - при старте `GET /auth/me` → `parent: {email, children} | null`;
   - режим: `"loading" | "parent" | "guest" | "anonymous"`;
   - `currentChild: Child | null`. Выбор хранится на устройстве в `localStorage` `smart-elephant.child` (id) и проверяется по `children` (удалённого ребёнка сбрасываем). Все обращения к `localStorage` — в try/catch;
   - гость: флаг `smart-elephant.guest` в `localStorage`; при старте с флагом и без родителя — `POST /auth/guest` (бэкенд вернёт того же гостя или нового после суточной очистки);
   - действия: `register`, `login`, `logout`, `playAsGuest(language)`, `selectChild(id)`, `refresh()`. При login/logout/смене ребёнка — `httpClient.clearCache()`. После `register`/`login` вызвать `unlockParentZone()`: родитель только что ввёл пароль, ворота не нужны.
2. Чистая функция `resolveStartRoute(session)` (отдельный файл, покрыть тестами):
   - `loading` → сплэш (слонёнок `Host` по центру);
   - `anonymous` → `/welcome`;
   - `guest` → игра;
   - родитель без детей → `/parent/children/new` (экран сделаем в Ф6; пока заглушка «Создание профиля — скоро» с кнопкой «Выйти»);
   - родитель с 1 ребёнком → выбрать его автоматически, сразу в игру;
   - родитель с 2+ детьми и без выбора → `/who` (пока простой список кнопок с именами — вид по макету в Ф7).
3. Гард в `MainLayout`: `/`, `/games`, `/stars` требуют `currentChild`, иначе редирект по `resolveStartRoute`. `/welcome`, `/login`, `/register` доступны без ребёнка.
4. Убрать `MOCK_CHILD_ID` из `GamesPage`, `StarsPage`, `parent/ProgressPage` → `currentChild.id`.
5. **Временный** `/welcome` без дизайна: слонёнок, флажки языка, кнопка «Играть сейчас» → `playAsGuest(language)` → `/`. Кнопки «Войти»/«Зарегистрироваться» — пока ссылки на заглушки (формы в Ф5).

**Тесты:** все ветки `resolveStartRoute`; удалённый ребёнок сбрасывает выбор; гостевой флаг восстанавливает гостя.
**Ручная проверка:** гость играет, получает звезду, видит «Мои звёзды» и родительский прогресс; перезагрузка страницы — тот же гость и те же звёзды.
**Коммит:** `Frontend: session provider and current child instead of MOCK_CHILD_ID (auth F2)`

## Ф3. Язык и уровень у каждого ребёнка
**Зачем:** у каждого ребёнка свой язык и свой уровень ★/★★/★★★, хранятся на сервере.

1. При выборе ребёнка (и при старте с выбранным) — `setLanguage(child.language)` в `I18nProvider`, уровень — `child.answerLevel`.
2. `LanguageSwitcher` и `LevelPicker` при выбранном ребёнке → `PATCH /children/{id}/settings`. Оптимистично: сразу меняем на экране, при ошибке откатываем и показываем `errorMessage`. Обновлённый `Child` кладём в сессию.
3. `useAnswerLevel` / `useLevelPreference` берут уровень из `currentChild`; `?level=` в URL по-прежнему важнее всего (для тестов); `levelStorage` — только запасной вариант без ребёнка.
4. Без ребёнка (`/welcome`) язык — как сейчас, из `localStorage`.

**Тесты:** смена уровня отправляет PATCH и откатывается при ошибке; `?level=` перекрывает уровень ребёнка.
**Ручная проверка:** уровень и язык гостя сохраняются после перезагрузки (теперь на сервере).
**Коммит:** `Frontend: per-child language and level saved on the server (auth F3)`

## Ф4. Аватары
**Источник:** `docs/AVATARS_DEV_TASK.md` — там всё подробно (12 id, цвета, размеры, состояния, доступность). Картинки уже лежат: `frontend/src/assets/avatars/avatar-<id>.webp`. Они ещё не в git — добавить в этот коммит.

1. Токены `--avatar-<id>` и `--avatar-size-s|m|l` в `styles/tokens.css` (точные значения — в ТЗ).
2. `src/data/avatars/avatars.ts` — `AVATAR_IDS`, `AvatarId`, `AvatarDef` с картинкой и именами he/ru/uk, по образцу `data/animals/animals.ts`. Порядок id = порядок в сетке = enum `Avatar` на бэкенде.
3. `components/Avatar/Avatar.tsx` + `Avatar.css`:
   - props `id: AvatarId | "guest"`, `size: "s" | "m" | "l"`, `state?: "default" | "selected" | "taken"`, `alt?`;
   - картинка 88% и прижата к низу (CSS из ТЗ); белое кольцо 3px (s) / 4px (m, l);
   - `selected` — кольцо `--color-primary` и галочка, **в RTL в другом углу**;
   - `taken` — приглушён, `aria-disabled`, нажатие ничего не делает;
   - `guest` — круг `--color-sage-light` с иконкой-силуэтом (добавить простую иконку в `shared/icons`);
   - «прыжок» при нажатии 240ms, **без анимации при `prefers-reduced-motion`**;
   - зона нажатия ≥ 64px; `draggable={false}`.
4. `components/AvatarPicker/AvatarPicker.tsx`:
   - `role="radiogroup"`, у каждого аватара `role="radio"` и `aria-checked`, навигация стрелками (в RTL влево/вправо меняются местами), Tab — в группу и из неё;
   - сетка **4×3 на телефоне** (аватар 68 в ячейке 84, gap 10; так в макете дизайнера, вместо 3×4 из ТЗ на аватары), **6×2 на ПК** (аватар 88 в ячейке 104), без горизонтального скролла от 320px;
   - выбранный — кольцо 4px `--color-primary` + галочка 28px внизу в углу `inline-end`; занятый — `aria-label` «{зверёк} — уже выбран для другого ребёнка» (ключ `child.avatar.taken` из `docs/for-designer/AUTH_TEXTS_DRAFT.md`);
   - props: `value`, `onChange`, `takenIds`; если `value` не задан — выбран первый свободный;
   - имя зверька только в `aria-label`, подписи под сеткой нет.
5. Временная dev-страница `/dev/avatars` (только при `import.meta.env.DEV`): все 12 в s/m/l, все состояния, сетка — для визуальной проверки. В прод-сборку не попадает.

**Тесты:** стрелки двигают выбор (и в RTL); занятый не выбирается ни кликом, ни клавиатурой; по умолчанию выбран первый свободный.
**Ручная проверка на `/dev/avatars`:** ничего не обрезано в s/m/l; 320/768/1280; иврит; reduced-motion.
**Коммит:** `Frontend: Avatar and AvatarPicker components (auth F4)`

---

## После Ф4
Остановиться и отчитаться. Дальше — экраны (Ф5–Ф10), по макетам дизайнера.
