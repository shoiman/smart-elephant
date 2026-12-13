# Экраны регистрации и профилей: этапы Б, Ф5–Ф9 (по макету дизайнера)

*29 ноября 2026, версия 2 — сверено с передачей дизайнера. Ветка `auth`. Выполнять после Ф1–Ф4 (`docs/FRONTEND_AUTH_F1-F4.md`).*

## Источники (в репозитории)
- **`docs/for-designer/AUTH_HANDOFF.md`** — передача от дизайнера: решения, раскладка, доступность. Читать первым.
- **`docs/for-designer/AUTH_TEXTS_DRAFT.md`** — **все тексты ru / uk / he с ключами i18n**. Единственный источник текстов: брать дословно, свои не придумывать. Ключи i18n — как у дизайнера (`auth.email.invalid`, `who.add`, …).
- `docs/AVATARS_DEV_TASK.md` — аватары.
- Макет: холст «Smart Elephant — профили детей» (у Наты). Ниже — всё, что из него нужно для вёрстки.

## Правила работы (как в Ф1–Ф4)
- Ветка `auth`, **в `main` не пушить и не сливать**.
- Каждый этап — отдельный коммит + push в `origin/auth`, только когда зелёные: бэкенд `mvn clean test`; фронт `npm run lint`, `npm test`, `npm run build`.
- Комментарии — на английском. Тексты — в `shared/i18n/translations.ts` на he, ru, uk из `AUTH_TEXTS_DRAFT.md`.
- Каждый экран: телефон (390, портрет) и ПК (1280); адаптив 320 / 768 / 1280 без горизонтального скролла. Иврит — RTL: зеркалить раскладку, слонёнка (`scaleX(-1)`) и стрелки; поля email и пароль — `dir="ltr"`, выравнивание по правому краю.
- Состояния у всех экранов: норма, загрузка, ошибка, «нет сети»; где есть список — пусто.
- **Загрузка — без мигания**: статичные серые заглушки (`#e4ebdc`), плавная смена на содержимое; без пульсации.
- Возраст детей на экранах не показывать.
- Если решение не описано и влияет на поведение — остановиться и спросить. После каждого этапа — короткий отчёт.

## Коды ошибок API → ключи текстов
Если в Ф1 тексты ошибок заведены под ключами `errors.<CODE>` — перевести их на ключи дизайнера по этой таблице (одна функция `errorMessageKey(code)`).

| код API | ключ текста | где показывать |
|---|---|---|
| `INVALID_EMAIL` | `auth.email.invalid` | под полем email |
| `PASSWORD_TOO_SHORT` | `auth.password.tooShort` | под паролем |
| `PASSWORD_TOO_LONG` | `auth.password.tooLong` | под паролем |
| `CONSENT_REQUIRED` | `auth.consent.required` | под галочкой (строка с фоном `#fbe9e3`) |
| `EMAIL_TAKEN` | `auth.email.taken` | под email; «Войти?» — ссылка на вход с тем же email |
| `INVALID_CREDENTIALS` | `auth.login.invalid` | плашкой над формой, **поля не подсвечивать** |
| `TOO_MANY_ATTEMPTS` | `auth.login.tooManyAttempts` | плашкой; кнопка неактивна до конца блокировки (15 мин от ответа) |
| `NAME_REQUIRED` | `child.name.required` | под именем |
| `NAME_TOO_LONG` | `child.name.tooLong` | под именем (обычно не случается: `maxlength=30`) |
| `INVALID_AVATAR`, `AVATAR_TAKEN` | `child.avatar.taken` | плашкой; обновить список занятых, выбрать первый свободный |
| `INVALID_BIRTH_DATE` | `child.birth.invalid` | под датой |
| `TOO_MANY_CHILDREN` | `child.limit` | плашкой |
| `WRONG_PASSWORD` | `account.password.invalid` | под паролем в окне удаления |
| сеть / 5xx | `common.network` (+ `common.retry`) | плашкой |

Проверка на фронте до запроса: email по формату, пароль **≥ 8 символов и ≤ 72 байт** (UTF-8: кириллица и иврит — по 2 байта; считать через `new TextEncoder().encode(p).length`), согласие отмечено.

## Общее: токены, иконки, компоненты
**Токены** (`styles/tokens.css`) — по требованию дизайнера к контрасту:
- вторичный текст `--color-text-muted` → **`#5c6f64`** (сейчас `#82958a` — не проходит контраст; заменить в токене, проверить, что ничего не поломалось визуально);
- добавить `--color-error-text: #a2523d`, `--color-field-border: #d9dccf`, `--color-skeleton: #e4ebdc`, `--color-text-soft: #3f5249`, `--color-backdrop: rgba(23, 62, 60, 0.45)`; рамка ошибки поля — `2px solid var(--color-error)`, фон ошибки — `--color-error-bg`.

**Иконки** в `shared/icons/Icons.tsx`: Eye, EyeOff, Logout, Trash, Plus, Pencil, Guest (силуэт), Mail. Плюс уже нужные: Lock, Speaker, WifiOff, Check, Chevron. Обводка 2px, `currentColor`, `aria-hidden`.

**Компоненты** (`shared/components/`), один раз:
- **TextField** — метка 16px/600, поле 56px, радиус 14px, рамка 1.5px `--color-field-border`, текст 18px; ошибка под полем: иконка + 14px `--color-error-text`; `aria-invalid`, `aria-describedby`.
- **PasswordField** — TextField + кнопка 44×44 у `inline-end`: Eye / EyeOff, `aria-label` `auth.password.show` / `auth.password.hide`, `aria-pressed`.
- **ErrorBanner** (`role="alert"`) — радиус 16px, фон `--color-error-bg`, иконка 22px, 15px; вариант «нет сети» с WifiOff.
- **PrimaryButton** — 60px (на приветствии 64px), радиус 20px, `--color-primary`, Nunito 800 19px, `--shadow-primary`; загрузка — спиннер + текст, `aria-busy`, opacity .75; неактивная — `aria-disabled`, opacity .45. **SecondaryButton** — обводка 2px, 56px, текст `#2f6f57`.
- **ParentsBadge** — пилюля 32px, `--color-sage-light`, Lock + `common.parents` 13px. На всех экранах за воротами.
- **BottomSheet / Dialog** — телефон: лист снизу на всю ширину, радиус 32px сверху; ПК: окно 480–500px по центру; затемнение `--color-backdrop`; фокус внутри, Esc закрывает, `role="dialog"`, `aria-modal`. Кнопки 56px: [`common.cancel`] на `--color-sage-light` и [опасное] на `#a2523d`.
- Слонёнок — существующая картинка из игры. **Новые позы не нужны.**
- Всё родительское — через существующий `ParentGate` (удержание 3 с).

---

## Б. Бэкенд: лимит 6 детей и звёзды в списке
1. `ChildService.MAX_CHILDREN = 6` (было 10); тест лимита → 6; комментарий у `ErrorCode.TOO_MANY_CHILDREN`.
2. Поле **`stars`** (long) в `ChildResponse` = число **завершённых игр** ребёнка (так же считаются звёзды на «Мои звёзды»). Заполнять в `GET /auth/me`, `GET /children`, `POST/PUT /children` **одним запросом на всю семью** (`... WHERE completed_at IS NOT NULL AND child_id IN (...) GROUP BY child_id`), не по запросу на ребёнка.
3. Тесты: лимит 6; `stars` в списке семьи.

**Коммит:** `Child limit 6 and total stars in child list (auth B)`

---

## Порядок этапов
Дизайнер предложил порядок «Кто играет? → шапка → профиль → приветствие → регистрация/вход → аккаунт → гость». Мы оставляем **Ф5 вход/регистрация → Ф6 профиль → Ф7 «Кто играет?» и шапка**: без входа и создания профиля «Кто играет?» нечем наполнить и проверить. Внешний вид от этого не меняется.

## Ф5. Приветствие, регистрация, вход
### Приветствие `/welcome` (тексты `welcome.*`)
- Переключатель языка — **сегменты с названиями** `עברית` · `Русский` · `Українська` в белой пилюле (каждое название на своём языке, всегда); выбранный — фон `--color-primary`, белый текст, `aria-pressed`; `aria-label` группы — `welcome.language`. Телефон — по центру, ПК — справа.
- Телефон: слонёнок 236px в светлом круге (`--color-sage-light`) + маленький абрикосовый круг (`#f8e7c9`); текст по центру. ПК: слонёнок 420px слева, колонка 440px справа, выравнивание `start`.
- «Smart Elephant» (Nunito 800 16px, `--color-primary`), `welcome.title` h1 (27px / ПК 40px), `welcome.sub` 15px `--color-text-muted`.
- «▶ `welcome.play`» — PrimaryButton 64px на всю колонку → `playAsGuest(language)`; загрузка — `welcome.starting`. «`welcome.register`» — SecondaryButton → `/register`; под ней `welcome.registerHint` 14px; строка `welcome.haveAccount` + ссылка `welcome.login` → `/login`.
- Нет сети — ErrorBanner над кнопками.
- Под главной кнопкой зарезервировано место для «или / Google» (второй выпуск) — **сейчас ничего не выводить**.

### Регистрация `/register` и вход `/login` — один компонент `AuthForm` (тексты `auth.*`)
- «Назад» (круг 48px, белый, тень). Телефон: в заголовке слонёнок 72px в круге, колонка до 390px без карточки. ПК: слонёнок 340px слева + белая карточка 480px (радиус 32px, отступы 36/40px).
- Заголовок 28 / ПК 34px + подзаголовок 15px.
- Email (TextField, `autocomplete="email"`), пароль (PasswordField, `new-password` / `current-password`); при регистрации под паролем `auth.password.hint` (сменяется ошибкой).
- Регистрация: чекбокс 26px (`accent-color: --color-primary`) + `auth.consent.label`, часть в квадратных скобках — ссылка на `/privacy` (пока заглушка-страница).
- PrimaryButton с загрузкой (`auth.register.loading` / `auth.login.loading`); внизу `auth.haveAccount` + ссылка на вход / `auth.noAccount` + ссылка на регистрацию.
- `auth.login.forgot` — **не показывать** в первом выпуске.
- Ошибки — по таблице выше.
- После регистрации → создание первого профиля (Ф6) **без ворот** (`unlockParentZone()`); если в сессии был гость — профиль заберёт его звёзды. После входа → по `resolveStartRoute`. Ссылка «Войти?» из `EMAIL_TAKEN` открывает вход с заполненным email.

**Тесты:** клиентская проверка (в т. ч. 36 русских букв = 72 байта проходит, 37 — нет); каждый код ошибки — в своём месте; повторное нажатие в загрузке не шлёт второй запрос; 429 блокирует кнопку.
**Коммит:** `Frontend: welcome, register and login screens (auth F5)`

---

## Ф6. Профиль ребёнка (за воротами; тексты `child.*`)
Роуты `/parent/children/new` и `/parent/children/:id` (внутри `ParentZone`).
- Шапка экрана: «назад», `child.title.new` / `child.title.edit` (23 / ПК 32px), ParentsBadge. Телефон — без карточки; ПК — белая карточка 760px, радиус 32px.
- `child.name.label` — TextField `maxlength=30`, справа от метки счётчик «4 / 30» (13px, tabular-nums); значение Nunito 700 19px.
- `child.avatar.label` + `child.avatar.hint`; `AvatarPicker` из Ф4: **телефон 4×3** (аватар 68 в ячейке 84, gap 10), **ПК 6×2** (аватар 88 в ячейке 104). Выбранный — кольцо 4px `--color-primary` + галочка 28px в углу `inline-end` снизу; занятый — `opacity .35; grayscale(.6)`, `aria-label` `child.avatar.taken`. Занятые = аватары братьев/сестёр из `me.children` (свой при редактировании не занят). По умолчанию — первый свободный.
- `child.birth.label` + « · `child.birth.optional`»: два `select` 56px рядом — месяц (названия на языке интерфейса через `Intl.DateTimeFormat`) и год (**текущий год + 10 предыдущих**); пустые варианты `child.birth.month` / `child.birth.year` цветом `--color-text-muted`. Месяц без года — показать `child.birth.invalid` до запроса.
- `child.save` / `child.saving`. Язык нового профиля = текущий язык интерфейса (поля нет).
- Редактирование: под кнопкой Trash + `child.delete` (`--color-error-text`, 48px) → диалог `child.delete.title` / `child.delete.body` / [`common.cancel`] [`child.delete.confirm`]. Удалили текущего ребёнка — сбросить выбор.
- После создания: новый ребёнок становится текущим → игра (первый после регистрации) или возврат туда, откуда пришли (аккаунт / «Кто играет?»). Гостевой флаг на устройстве убрать.

**Коммит:** `Frontend: child profile create, edit and delete (auth F6)`

---

## Ф7. «Кто играет?» и шапка
### «Кто играет?» `/who` (тексты `who.*`, `voice.whoPlays`)
- Сверху (`inline-end`) пилюля Lock + `common.parents`, 44px, `--color-sage-light` → ParentGate → `/parent/account`.
- Слонёнок + белое облачко (радиус 26px, тень `--shadow-md`) с текстом `voice.whoPlays` (Nunito 800, 23 / ПК 34px) и кнопкой Speaker 44px (`who.repeat`).
- **Голос**: `voice.whoPlays` звучит **один раз при открытии экрана** и по кнопке. Через существующий механизм реплик ведущей (`host_lines.json` + TTS) на he/ru/uk. Если для этого нужно больше, чем добавить реплику, — спросить.
- Дети — кнопки: аватар (кольцо 5px белое + тень) и имя под ним (Nunito 800); `aria-label` `who.kid`, у картинки `alt=""`.
  - Телефон: **до 3 детей — аватар 132px**, 4–6 — **104px, по 2 в ряд**; имя 22 / 19px.
  - ПК: до 3 — **188px**, 4–6 — **152px**, **в один ряд**; имя 26px.
  - Нажатие → «прыжок» (Ф4) → `selectChild` → игра.
- Снизу пунктирная пилюля Plus + `who.add` + Lock (48px, рамка 1.5px dashed `#c5d0c2`) → ParentGate → `/parent/children/new`. Скрыть при 6 детях.
- Состояния: загрузка — 3 серых круга и пилюли (без мигания); ошибка — WifiOff в круге `#fbe9e3`, `common.network`, PrimaryButton `common.retry`; **пусто** — вместо вопроса `who.empty.voice` (и озвучить его), PrimaryButton Plus + `who.empty.add`, под ней Lock + `who.empty.hint`.
- Один ребёнок → сюда не попадаем при старте (сразу игра); экран открывается только из шапки.

### Шапка (`widgets/Header`; тексты `header.*`)
- Телефон 72px, ПК 88px, фон `--color-bg`. «Назад» (круг 48px, белый, тень), по центру «Smart Elephant» (Nunito 800, 19 / ПК 22px, `--color-primary`), язык — **выпадающая пилюля «RU ▾»** (белая, 44px, тень; варианты — названия языков) вместо флажков; при выбранном ребёнке смена сохраняется в профиль (Ф3).
- Текущий игрок у `inline-end`: аватар `s` 48px (кольцо 3px) в зоне 64×64; на ПК рядом имя (Nunito 800 18px); `aria-label` `header.switch`. Нажатие → `/who` **без ворот**.
- Гость: круг 48px `--color-sage-light`, рамка 2px dashed `#a9b8a5`, иконка Guest; на ПК подпись `header.guest`; `aria-label` `header.guest.label`. Нажатие → ParentGate → лист «Сохраните звёзды» (Ф9).
- На `/welcome`, `/login`, `/register` аватара нет.

**Коммит:** `Frontend: who-is-playing screen and current player in the header (auth F7)`

---

## Ф8. Родительская зона: аккаунт (тексты `account.*`)
`/parent/account` (внутри `ParentZone`). Колонка: телефон — вся ширина, ПК — 680px.
- Шапка экрана: «назад», `account.title` (26 / ПК 34px), ParentsBadge.
- Секция `account.kids` (14px uppercase `#4f6358`), белая карточка радиус 24px: строки 76px — аватар 52px, имя (Nunito 800 18px), под ним `account.kid.meta` (`{stars}` = ★ / ★★ / ★★★ по `answerLevel`: toddler / middle / older; `{n}` = `stars`), справа `account.kid.edit` + шеврон → `/parent/children/:id`. Последняя строка: пунктирный круг с Plus, `who.add`, справа `account.kids.count`. При 6 детях строку «добавить» скрыть.
- Секция `account.signin`: строка Mail + «Email» + адрес (`dir="ltr"`); кнопка Logout + `account.logout` → `logout` → `/welcome`.
- Ниже Trash + `account.delete` (`--color-error-text`, 600) + `account.delete.hint` 14px → диалог: `account.delete.title`, `account.delete.body`, PasswordField (`account.delete.password`, `current-password`), [`common.cancel`] [`account.delete.confirm` / `account.deleting`]. После удаления — очистить всё на устройстве → `/welcome`.
- Состояния списка: заглушки; ошибка — `common.network` + `common.retry`.
- «Подтвердите email» (`account.verify.*`) — **не делать**, второй выпуск.
- `/parent/progress`: переключатель ребёнка (аватары `s` в ряд), по умолчанию текущий.

**Коммит:** `Frontend: parent account screen, logout and account deletion (auth F8)`

---

## Ф9. Гость: «Сохраните звёзды» (тексты `guest.*`)
- **Карточка на «Мои звёзды»** (`StarsPage`), только у гостя и только если есть хотя бы одна звезда: внизу, до 560px, фон `#f8e7c9`, радиус 24px; сверху ParentsBadge (на белом 70%) и крестик 44px (`guest.card.hide`); `guest.card.text` Nunito 800 19px; кнопка 48px `guest.card.register` + стрелка → `/register`. «Скрыть» убирает карточку **до следующего визита** (флаг в `sessionStorage`, в try/catch).
- Сам экран «Мои звёзды» **не переделывать**: в макете он упрощён, полного дизайна нет. Только добавить карточку.
- **Лист из шапки**: аватар гостя → ParentGate → лист: слонёнок в круге 112px, `guest.sheet.title`, `guest.sheet.body`, PrimaryButton `guest.sheet.register`, строка `auth.haveAccount` + ссылка на вход, текстовая кнопка `guest.sheet.continue` (закрыть).
- После регистрации → Ф6 (первый профиль забирает звёзды гостя). Если гость **входит** в существующий аккаунт — звёзды гостя не переносятся; гостевой флаг убрать.

**Коммит:** `Frontend: guest prompt to save stars (auth F9)`

---

## После Ф9
Остановиться и отчитаться. Дальше Ф10 — проверка по чек-листу, бэкап базы на проде и слияние в `main` — **только вместе с Натой**.

## Не в этом выпуске
«Забыли пароль» (макеты и тексты `reset.*` есть), подтверждение email, вход через Google, звуки зверьков, отдельные варианты родительских ворот, полный редизайн «Мои звёзды».
