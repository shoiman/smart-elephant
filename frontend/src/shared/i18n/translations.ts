import type { Language } from "./types";

export interface TranslationMessages {
  readonly "app.name": string;
  readonly "languageSwitcher.label": string;
  readonly "app.tagline": string;
  readonly "nav.back": string;
  readonly "nav.home": string;
  readonly "home.title": string;
  readonly "animals.title": string;
  readonly "animals.subtitle": string;
  readonly "animals.savanna.title": string;
  readonly "games.title": string;
  readonly "question.whoIsIt": string;
  readonly "reward.excellent": string;
  readonly "home.greeting": string;
  readonly "home.start": string;
  readonly "nav.rewards": string;
  readonly "game.loading": string;
  readonly "game.listen": string;
  readonly "game.micStart": string;
  readonly "game.listening": string;
  readonly "game.checking": string;
  readonly "game.correctTitle": string;
  readonly "game.thisIs": string;
  readonly "game.incorrect": string;
  readonly "game.notHeard": string;
  readonly "game.together": string;
  readonly "game.again": string;
  readonly "game.next": string;
  readonly "game.heard": string;
  readonly "game.typePlaceholder": string;
  readonly "game.send": string;
  readonly "game.noSpeech": string;
  readonly "game.micDenied": string;
  readonly "game.error": string;
  readonly "game.retry": string;
  readonly "game.progress": string;
  readonly "game.unknownAnimal": string;
  readonly "level.label": string;
  readonly "level.toddler": string;
  readonly "level.middle": string;
  readonly "level.older": string;
  readonly "level.toddler.hint": string;
  readonly "level.middle.hint": string;
  readonly "level.older.hint": string;
  readonly "reward.title": string;
  readonly "reward.subtitle": string;
  readonly "reward.score": string;
  readonly "reward.continue": string;
  readonly "stars.title": string;
  readonly "stars.greetingNew": string;
  readonly "stars.greeting": string;
  readonly "stars.greetingEmpty": string;
  readonly "stars.soon": string;
  readonly "stars.listen": string;
  readonly "stars.today": string;
  readonly "stars.album": string;
  readonly "stars.next": string;
  readonly "stars.playMore": string;
  readonly "stars.parents": string;
  readonly "parentGate.title": string;
  readonly "parentGate.hint": string;
  readonly "parentGate.hold": string;
  readonly "parentGate.back": string;
  readonly "progress.title": string;
  readonly "progress.world": string;
  readonly "progress.lastGame": string;
  readonly "progress.today": string;
  readonly "progress.yesterday": string;
  readonly "progress.period.label": string;
  readonly "progress.period.week": string;
  readonly "progress.period.month": string;
  readonly "progress.period.all": string;
  readonly "progress.games": string;
  readonly "progress.minutes": string;
  readonly "progress.animals": string;
  readonly "progress.activity": string;
  readonly "progress.questions": string;
  readonly "progress.answers.title": string;
  readonly "progress.answers.firstTry": string;
  readonly "progress.answers.secondTry": string;
  readonly "progress.answers.together": string;
  readonly "progress.level.title": string;
  readonly "progress.level.note": string;
  readonly "progress.topics.title": string;
  readonly "progress.topic.NAME": string;
  readonly "progress.topic.HABITAT": string;
  readonly "progress.topic.COLOR": string;
  readonly "progress.topic.SOUND": string;
  readonly "progress.topic.DIET": string;
  readonly "progress.topic.SIZE": string;
  readonly "progress.topic.UNIQUE": string;
  readonly "progress.status.CONFIDENT": string;
  readonly "progress.status.LEARNING": string;
  readonly "progress.status.HARD_FOR_NOW": string;
  readonly "progress.repeat.title": string;
  readonly "progress.tip.title": string;
  readonly "progress.tip.NAME": string;
  readonly "progress.tip.HABITAT": string;
  readonly "progress.tip.COLOR": string;
  readonly "progress.tip.SOUND": string;
  readonly "progress.tip.DIET": string;
  readonly "progress.tip.SIZE": string;
  readonly "progress.tip.UNIQUE": string;
  readonly "progress.recent.title": string;
  readonly "progress.recent.all": string;
  readonly "progress.recent.less": string;
  readonly "progress.recent.minutes": string;
  readonly "progress.recent.stars": string;
  readonly "progress.empty": string;
  readonly "errors.NOT_LOGGED_IN": string;
  readonly "errors.INVALID_LANGUAGE": string;
  readonly "errors.INVALID_ANSWER_LEVEL": string;
  readonly "errors.UNKNOWN": string;
  // Texts of the designer (docs/for-designer/AUTH_TEXTS_DRAFT.md); session.* are temporary, removed with the stubs
  readonly "common.network": string;
  readonly "common.retry": string;
  readonly "common.loading": string;
  readonly "welcome.title": string;
  readonly "welcome.play": string;
  readonly "welcome.starting": string;
  readonly "welcome.register": string;
  readonly "welcome.haveAccount": string;
  readonly "welcome.login": string;
  readonly "account.logout": string;
  readonly "session.soon": string;
  readonly "child.avatar.taken.aria": string;
  readonly "guest.card.text": string;
  readonly "guest.card.register": string;
  readonly "guest.card.hide": string;
  readonly "guest.sheet.title": string;
  readonly "guest.sheet.body": string;
  readonly "guest.sheet.register": string;
  readonly "guest.sheet.continue": string;
  readonly "account.title": string;
  readonly "account.kids": string;
  readonly "account.kid.meta": string;
  readonly "account.kid.edit": string;
  readonly "account.kids.count": string;
  readonly "account.signin": string;
  readonly "account.delete": string;
  readonly "account.delete.hint": string;
  readonly "account.delete.password": string;
  readonly "account.deleting": string;
  readonly "account.delete.title": string;
  readonly "account.delete.body": string;
  readonly "account.delete.confirm": string;
  readonly "who.repeat": string;
  readonly "who.add": string;
  readonly "who.kid": string;
  readonly "who.empty.voice": string;
  readonly "who.empty.add": string;
  readonly "who.empty.hint": string;
  readonly "voice.whoPlays": string;
  readonly "header.switch": string;
  readonly "header.guest": string;
  readonly "header.guest.label": string;
  readonly "child.title.new": string;
  readonly "child.title.edit": string;
  readonly "child.name.label": string;
  readonly "child.avatar.label": string;
  readonly "child.avatar.hint": string;
  readonly "child.birth.label": string;
  readonly "child.birth.optional": string;
  readonly "child.birth.month": string;
  readonly "child.birth.year": string;
  readonly "child.save": string;
  readonly "child.saving": string;
  readonly "child.delete": string;
  readonly "child.delete.title": string;
  readonly "child.delete.body": string;
  readonly "child.delete.confirm": string;
  readonly "common.cancel": string;
  readonly "common.parents": string;
  readonly "common.back": string;
  readonly "auth.email.invalid": string;
  readonly "auth.password.tooShort": string;
  readonly "auth.password.tooLong": string;
  readonly "auth.consent.required": string;
  readonly "auth.email.taken": string;
  readonly "auth.login.invalid": string;
  readonly "auth.login.tooManyAttempts": string;
  readonly "auth.consent.label": string;
  readonly "auth.email.label": string;
  readonly "auth.password.label": string;
  readonly "auth.password.hint": string;
  readonly "auth.password.show": string;
  readonly "auth.password.hide": string;
  readonly "auth.register.title": string;
  readonly "auth.register.sub": string;
  readonly "auth.register.submit": string;
  readonly "auth.register.loading": string;
  readonly "auth.login.title": string;
  readonly "auth.login.sub": string;
  readonly "auth.login.submit": string;
  readonly "auth.login.loading": string;
  readonly "auth.haveAccount": string;
  readonly "auth.noAccount": string;
  readonly "child.name.required": string;
  readonly "child.name.tooLong": string;
  readonly "child.avatar.taken": string;
  readonly "child.birth.invalid": string;
  readonly "child.limit": string;
  readonly "account.password.invalid": string;
  readonly "welcome.sub": string;
  readonly "welcome.registerHint": string;
  readonly "welcome.language": string;
}

export type TranslationKey = keyof TranslationMessages;

export const translations: Readonly<Record<Language, TranslationMessages>> = {
  he: {
    "app.name": "הפיל החכם",
    "languageSwitcher.label": "בחירת שפה",
    "app.tagline": "משחקים · מדברים · גדלים",
    "nav.back": "חזרה",
    "nav.home": "לדף הבית",
    "home.title": "ברוכים הבאים לפיל החכם",
    "animals.title": "חיות",
    "animals.subtitle": "בואו נכיר חברים חדשים",
    "animals.savanna.title": "חיות הסוואנה",
    "games.title": "משחקים",
    "question.whoIsIt": "מי זה?",
    "reward.excellent": "כל הכבוד!",
    "home.greeting": "שלום! בואו נשחק ונכיר חיות!",
    "home.start": "בואו נשחק",
    "nav.rewards": "פרסים",
    "game.loading": "רגע, מכינים שאלה…",
    "game.listen": "להקשיב לשאלה",
    "game.micStart": "לחצו ודברו",
    "game.listening": "מקשיבה…",
    "game.checking": "בודקת…",
    "game.correctTitle": "נכון!",
    "game.thisIs": "זה {name}!",
    "game.incorrect": "ננסה שוב?",
    "game.notHeard": "לא שמעתי. ננסה שוב?",
    "game.together": "בואו נגיד יחד:",
    "game.again": "שוב",
    "game.next": "הלאה",
    "game.heard": "שמעתי:",
    "game.typePlaceholder": "הקלידו תשובה",
    "game.send": "שליחה",
    "game.noSpeech": "המיקרופון לא זמין בדפדפן הזה — אפשר להקליד תשובה",
    "game.micDenied": "אין גישה למיקרופון. אפשרו גישה בהגדרות הדפדפן.",
    "game.error": "משהו השתבש. ננסה שוב?",
    "game.retry": "לנסות שוב",
    "game.progress": "שאלה {current} מתוך {total}",
    "game.unknownAnimal": "אין תמונה לחיה הזו",
    "level.label": "רמה",
    "level.toddler": "מצביע",
    "level.middle": "עם רמז",
    "level.older": "לבד",
    "level.toddler.hint": "הילד בוחר מבין שתי תמונות — אפשר פשוט ללחוץ",
    "level.middle.hint": "ארבע תמונות עוזרות לענות בקול",
    "level.older.hint": "הילד עונה לבד, תמונות — רק אם קשה",
    "reward.title": "מצוין!",
    "reward.subtitle": "כל הכבוד, אלופים!",
    "reward.score": "תשובות נכונות: {correct} מתוך {total}",
    "reward.continue": "ממשיכים",
    "stars.title": "הכוכבים שלי",
    "stars.greetingNew": "יש! חברים חדשים באלבום!",
    "stars.greeting": "תראו כמה חברים יש לכם!",
    "stars.greetingEmpty": "בואו נאסוף חברים לאלבום!",
    "stars.soon": "עוד מעט נכיר!",
    "stars.listen": "להקשיב",
    "stars.today": "הכוכבים של היום",
    "stars.album": "האלבום שלי",
    "stars.next": "חבר חדש",
    "stars.playMore": "משחקים עוד",
    "stars.parents": "להורים",
    "parentGate.title": "להורים",
    "parentGate.hint": "לחצו והחזיקו 3 שניות",
    "parentGate.hold": "החזיקו כדי לפתוח",
    "parentGate.back": "חזרה לכוכבים",
    "progress.title": "התקדמות",
    "progress.world": "עולם החיות",
    "progress.lastGame": "משחק אחרון: {day}",
    "progress.today": "היום",
    "progress.yesterday": "אתמול",
    "progress.period.label": "תקופה",
    "progress.period.week": "שבוע",
    "progress.period.month": "חודש",
    "progress.period.all": "כל הזמן",
    "progress.games": "משחק|משחקים",
    "progress.minutes": "דקה|דקות",
    "progress.animals": "חיה|חיות",
    "progress.activity": "פעילות בדקות",
    "progress.questions": "שאלה|שאלות",
    "progress.answers.title": "איך עונה",
    "progress.answers.firstTry": "לבד, מהפעם הראשונה",
    "progress.answers.secondTry": "בניסיון השני",
    "progress.answers.together": "אמרנו ביחד",
    "progress.level.title": "רמה: {level}",
    "progress.level.note": "משנים את הרמה בדף הבית",
    "progress.topics.title": "נושאי השאלות",
    "progress.topic.NAME": "מי זה",
    "progress.topic.HABITAT": "איפה גר",
    "progress.topic.COLOR": "באיזה צבע",
    "progress.topic.SOUND": "איזה קול עושה",
    "progress.topic.DIET": "מה אוכל",
    "progress.topic.SIZE": "באיזה גודל",
    "progress.topic.UNIQUE": "מה מיוחד",
    "progress.status.CONFIDENT": "בביטחון",
    "progress.status.LEARNING": "בלמידה",
    "progress.status.HARD_FOR_NOW": "עדיין קשה",
    "progress.repeat.title": "לחזור בבית",
    "progress.tip.title": "רעיון להיום",
    "progress.tip.NAME": "{animal}: הראו תמונה או צעצוע ושאלו ״מי זה?״. תגידו את השם ביחד.",
    "progress.tip.HABITAT": "{animal}: חפשו בספר איפה החיה הזאת גרה ותגידו את המקום ביחד.",
    "progress.tip.COLOR": "{animal}: מצאו בבית דברים באותו צבע ותגידו את הצבע ביחד.",
    "progress.tip.SOUND": "{animal}: חקו את הקול של החיה הזאת, והילד ינחש ויחזור אחריכם.",
    "progress.tip.DIET": "{animal}: בארוחה שאלו מה החיה הזאת אוכלת. הראו אוכל דומה — כך המילה תיזכר מהר יותר.",
    "progress.tip.SIZE": "{animal}: הראו בידיים אם החיה הזאת גדולה או קטנה, והשוו לצעצועים.",
    "progress.tip.UNIQUE": "{animal}: הסתכלו יחד על התמונה ומצאו מה הכי מיוחד. הילד יראה ויגיד.",
    "progress.recent.title": "משחקים אחרונים",
    "progress.recent.all": "כל המשחקים",
    "progress.recent.less": "להסתיר",
    "progress.recent.minutes": "{n} דק׳",
    "progress.recent.stars": "כוכבים: {n}",
    "progress.empty": "עדיין אין משחקים בתקופה הזאת",
    "errors.NOT_LOGGED_IN": "צריך להתחבר מחדש.",
    "errors.INVALID_LANGUAGE": "השפה הזאת אינה נתמכת.",
    "errors.INVALID_ANSWER_LEVEL": "אין רמה כזאת. אפשר לבחור ★, ★★ או ★★★.",
    "errors.UNKNOWN": "משהו השתבש. אפשר לנסות שוב.",
    "common.network": "אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב",
    "common.retry": "לנסות שוב",
    "common.loading": "טוען",
    "welcome.title": "הקטנים לומדים לדבר יחד עם הפילון",
    "welcome.play": "לשחק עכשיו",
    "welcome.starting": "טוען…",
    "welcome.register": "הרשמה",
    "welcome.haveAccount": "כבר נרשמתם?",
    "welcome.login": "לחצו כאן",
    "account.logout": "יציאה",
    "session.soon": "בקרוב",
    "child.avatar.taken.aria": "{animal} — כבר נבחרה לילד אחר",
    "guest.card.text": "הירשמו כדי שהכוכבים לא ילכו לאיבוד",
    "guest.card.register": "הרשמה",
    "guest.card.hide": "הסתרה",
    "guest.sheet.title": "שמרו את הכוכבים",
    "guest.sheet.body": "עכשיו משחקים בלי חשבון. הירשמו כדי שהכוכבים לא ילכו לאיבוד ולכל ילד יהיה פרופיל משלו.",
    "guest.sheet.register": "הרשמה",
    "guest.sheet.continue": "להמשיך בלי הרשמה",
    "account.title": "אזור אישי",
    "account.kids": "ילדים",
    "account.kid.meta": "רמה {stars} · כוכבים: {n}",
    "account.kid.edit": "עריכה",
    "account.kids.count": "{n} מתוך 6",
    "account.signin": "כניסה לאזור האישי",
    "account.delete": "מחיקת החשבון",
    "account.delete.hint": "יימחקו הפרופילים של כל הילדים, הכוכבים וההתקדמות שלהם. אי אפשר לבטל את זה.",
    "account.delete.password": "סיסמה",
    "account.deleting": "מוחקים…",
    "account.delete.title": "למחוק את החשבון?",
    "account.delete.body": "הפרופילים של כל הילדים, הכוכבים וההתקדמות שלהם יימחקו לצמיתות. הזינו סיסמה לאישור.",
    "account.delete.confirm": "מחיקה לצמיתות",
    "who.repeat": "להשמיע שוב",
    "who.add": "הוספת ילד",
    "who.kid": "{name} — {animal}",
    "who.empty.voice": "בואו נכיר!",
    "who.empty.add": "הוספת הילד הראשון",
    "who.empty.hint": "קודם ייפתח אזור ההורים",
    "voice.whoPlays": "מי משחק היום?",
    "header.switch": "עכשיו משחק/ת {name}. החלפת שחקן",
    "header.guest": "אורח",
    "header.guest.label": "אורח. שמירת הכוכבים — להורים",
    "child.title.new": "פרופיל חדש",
    "child.title.edit": "פרופיל הילד",
    "child.name.label": "שם או כינוי",
    "child.avatar.label": "חיה",
    "child.avatar.hint": "לפי החיה הילד מזהה את עצמו בלי לקרוא",
    "child.birth.label": "חודש ושנת לידה",
    "child.birth.optional": "לא חובה",
    "child.birth.month": "חודש",
    "child.birth.year": "שנה",
    "child.save": "שמירה",
    "child.saving": "שומרים…",
    "child.delete": "מחיקת הפרופיל",
    "child.delete.title": "למחוק את הפרופיל של {name}?",
    "child.delete.body": "הכוכבים וההתקדמות יימחקו לצמיתות.",
    "child.delete.confirm": "מחיקה",
    "common.cancel": "ביטול",
    "common.parents": "להורים",
    "common.back": "חזרה",
    "auth.email.invalid": "כתובת האימייל לא תקינה",
    "auth.password.tooShort": "הסיסמה צריכה להכיל לפחות 8 תווים",
    "auth.password.tooLong": "הסיסמה ארוכה מדי — נסו סיסמה קצרה יותר",
    "auth.consent.required": "יש לסמן את ההסכמה כדי להמשיך",
    "auth.email.taken": "האימייל הזה כבר רשום. להתחבר?",
    "auth.login.invalid": "אימייל או סיסמה שגויים",
    "auth.login.tooManyAttempts": "יותר מדי ניסיונות. נסו שוב בעוד 15 דקות",
    "auth.consent.label": "אני הורה או אפוטרופוס של הילד ומאשר/ת את [מדיניות הפרטיות]",
    "auth.email.label": "אימייל",
    "auth.password.label": "סיסמה",
    "auth.password.hint": "לפחות 8 תווים",
    "auth.password.show": "הצגת הסיסמה",
    "auth.password.hide": "הסתרת הסיסמה",
    "auth.register.title": "הרשמה",
    "auth.register.sub": "חשבון למבוגר — אחד לכל המשפחה",
    "auth.register.submit": "הרשמה",
    "auth.register.loading": "יוצרים חשבון…",
    "auth.login.title": "כניסה",
    "auth.login.sub": "היכנסו כדי שהילדים ימשיכו מאותו המקום",
    "auth.login.submit": "כניסה",
    "auth.login.loading": "נכנסים…",
    "auth.haveAccount": "כבר נרשמתם?",
    "auth.noAccount": "עוד לא נרשמתם?",
    "child.name.required": "הזינו שם או כינוי",
    "child.name.tooLong": "עד 30 תווים",
    "child.avatar.taken": "החיה הזו כבר נבחרה לילד אחר במשפחה. בחרו חיה אחרת",
    "child.birth.invalid": "בדקו את תאריך הלידה",
    "child.limit": "אפשר להוסיף עד 6 ילדים במשפחה",
    "account.password.invalid": "סיסמה שגויה",
    "welcome.sub": "עברית, רוסית, אוקראינית · בלי פרסומות",
    "welcome.registerHint": "הכוכבים וההתקדמות יישמרו לכל ילד",
    "welcome.language": "שפה",
  },
  ru: {
    "app.name": "Умный слон",
    "languageSwitcher.label": "Выбор языка",
    "app.tagline": "Играем · Говорим · Растём",
    "nav.back": "Назад",
    "nav.home": "На главную",
    "home.title": "Добро пожаловать в «Умного слона»",
    "animals.title": "Животные",
    "animals.subtitle": "Познакомься с новыми друзьями",
    "animals.savanna.title": "Животные саванны",
    "games.title": "Игры",
    "question.whoIsIt": "Кто это?",
    "reward.excellent": "Молодец!",
    "home.greeting": "Привет! Давай играть и узнавать животных!",
    "home.start": "Начать игру",
    "nav.rewards": "Награды",
    "game.loading": "Сейчас будет вопрос…",
    "game.listen": "Послушать вопрос",
    "game.micStart": "Нажми и скажи",
    "game.listening": "Слушаю…",
    "game.checking": "Проверяю…",
    "game.correctTitle": "Правильно!",
    "game.thisIs": "Это {name}!",
    "game.incorrect": "Попробуем ещё?",
    "game.notHeard": "Не расслышала. Попробуем ещё?",
    "game.together": "Давай скажем вместе:",
    "game.again": "Ещё раз",
    "game.next": "Дальше",
    "game.heard": "Я услышала:",
    "game.typePlaceholder": "Напиши ответ",
    "game.send": "Отправить",
    "game.noSpeech": "Микрофон недоступен в этом браузере — можно написать ответ",
    "game.micDenied": "Нет доступа к микрофону. Разреши его в настройках браузера.",
    "game.error": "Что-то пошло не так. Попробуем снова?",
    "game.retry": "Попробовать снова",
    "game.progress": "Вопрос {current} из {total}",
    "game.unknownAnimal": "Для этого животного нет картинки",
    "level.label": "Уровень",
    "level.toddler": "Показываю",
    "level.middle": "С подсказкой",
    "level.older": "Сам",
    "level.toddler.hint": "Ребёнок выбирает из двух картинок — можно просто нажать",
    "level.middle.hint": "Четыре картинки помогают ответить голосом",
    "level.older.hint": "Ребёнок отвечает сам, картинки — если трудно",
    "reward.title": "Отлично!",
    "reward.subtitle": "Ты большой молодец!",
    "reward.score": "Правильных ответов: {correct} из {total}",
    "reward.continue": "Продолжить",
    "stars.title": "Мои звёзды",
    "stars.greetingNew": "Ура! Новые друзья в альбоме!",
    "stars.greeting": "Смотри, сколько у тебя друзей!",
    "stars.greetingEmpty": "Давай соберём друзей в альбом!",
    "stars.soon": "Скоро познакомимся!",
    "stars.listen": "Послушать",
    "stars.today": "Звёзды за сегодня",
    "stars.album": "Мой альбом",
    "stars.next": "Новый друг",
    "stars.playMore": "Играть ещё",
    "stars.parents": "Для родителей",
    "parentGate.title": "Для родителей",
    "parentGate.hint": "Нажмите и держите 3 секунды",
    "parentGate.hold": "Держите, чтобы открыть",
    "parentGate.back": "Назад к звёздам",
    "progress.title": "Прогресс",
    "progress.world": "Мир «Животные»",
    "progress.lastGame": "последняя игра {day}",
    "progress.today": "сегодня",
    "progress.yesterday": "вчера",
    "progress.period.label": "Период",
    "progress.period.week": "Неделя",
    "progress.period.month": "Месяц",
    "progress.period.all": "Всё время",
    "progress.games": "игра|игры|игр",
    "progress.minutes": "минута|минуты|минут",
    "progress.animals": "животное|животных|животных",
    "progress.activity": "Активность в минутах",
    "progress.questions": "вопрос|вопроса|вопросов",
    "progress.answers.title": "Как отвечает",
    "progress.answers.firstTry": "Сам, с первого раза",
    "progress.answers.secondTry": "Со второй попытки",
    "progress.answers.together": "Сказали вместе",
    "progress.level.title": "Уровень: {level}",
    "progress.level.note": "Меняется на главной странице",
    "progress.topics.title": "Темы вопросов",
    "progress.topic.NAME": "Кто это",
    "progress.topic.HABITAT": "Где живёт",
    "progress.topic.COLOR": "Какого цвета",
    "progress.topic.SOUND": "Как говорит",
    "progress.topic.DIET": "Что ест",
    "progress.topic.SIZE": "Какой величины",
    "progress.topic.UNIQUE": "Чем особенный",
    "progress.status.CONFIDENT": "уверенно",
    "progress.status.LEARNING": "учится",
    "progress.status.HARD_FOR_NOW": "пока трудно",
    "progress.repeat.title": "Повторить дома",
    "progress.tip.title": "Идея на сегодня",
    "progress.tip.NAME": "{animal}: покажите картинку или игрушку и спросите «Кто это?». Назовите вместе.",
    "progress.tip.HABITAT": "{animal}: найдите в книжке, где живёт это животное, и назовите место вместе.",
    "progress.tip.COLOR": "{animal}: найдите дома вещи такого же цвета и назовите цвет вместе.",
    "progress.tip.SOUND": "{animal}: изобразите, как говорит это животное, — пусть малыш угадает и повторит.",
    "progress.tip.DIET": "{animal}: за обедом спросите, что ест это животное. Покажите похожую еду — так слово запомнится быстрее.",
    "progress.tip.SIZE": "{animal}: покажите руками, большое это животное или маленькое, и сравните с игрушками.",
    "progress.tip.UNIQUE": "{animal}: рассмотрите вместе картинку и найдите самое необычное. Пусть малыш покажет и назовёт.",
    "progress.recent.title": "Последние игры",
    "progress.recent.all": "Все игры",
    "progress.recent.less": "Свернуть",
    "progress.recent.minutes": "{n} мин",
    "progress.recent.stars": "Звёзд: {n}",
    "progress.empty": "Пока нет игр за этот период",
    "errors.NOT_LOGGED_IN": "Нужно войти заново.",
    "errors.INVALID_LANGUAGE": "Этот язык не поддерживается.",
    "errors.INVALID_ANSWER_LEVEL": "Такого уровня нет. Выберите ★, ★★ или ★★★.",
    "errors.UNKNOWN": "Что-то пошло не так. Попробуйте ещё раз.",
    "common.network": "Нет связи. Проверьте интернет и попробуйте ещё раз",
    "common.retry": "Попробовать ещё раз",
    "common.loading": "Загружаем",
    "welcome.title": "Малыш учится говорить вместе со слонёнком",
    "welcome.play": "Играть сейчас",
    "welcome.starting": "Загружаем…",
    "welcome.register": "Зарегистрироваться",
    "welcome.haveAccount": "Уже есть аккаунт?",
    "welcome.login": "Войти",
    "account.logout": "Выйти",
    "session.soon": "Скоро",
    "child.avatar.taken.aria": "{animal} — уже выбран для другого ребёнка",
    "guest.card.text": "Зарегистрируйтесь, чтобы звёзды не потерялись",
    "guest.card.register": "Зарегистрироваться",
    "guest.card.hide": "Скрыть",
    "guest.sheet.title": "Сохраните звёзды",
    "guest.sheet.body": "Сейчас игра идёт без аккаунта. Зарегистрируйтесь, чтобы звёзды не потерялись, а у каждого ребёнка был свой профиль.",
    "guest.sheet.register": "Зарегистрироваться",
    "guest.sheet.continue": "Продолжить без регистрации",
    "account.title": "Аккаунт",
    "account.kids": "Дети",
    "account.kid.meta": "Уровень {stars} · звёзд: {n}",
    "account.kid.edit": "Изменить",
    "account.kids.count": "{n} из 6",
    "account.signin": "Вход в аккаунт",
    "account.delete": "Удалить аккаунт",
    "account.delete.hint": "Удалятся профили всех детей, их звёзды и прогресс. Отменить это нельзя.",
    "account.delete.password": "Пароль",
    "account.deleting": "Удаляем…",
    "account.delete.title": "Удалить аккаунт?",
    "account.delete.body": "Профили всех детей, их звёзды и прогресс будут удалены навсегда. Введите пароль, чтобы подтвердить.",
    "account.delete.confirm": "Удалить навсегда",
    "who.repeat": "Повторить вопрос",
    "who.add": "Добавить ребёнка",
    "who.kid": "{name} — {animal}",
    "who.empty.voice": "Давай познакомимся!",
    "who.empty.add": "Добавить первого ребёнка",
    "who.empty.hint": "Сначала откроется зона для родителей",
    "voice.whoPlays": "Кто сегодня играет?",
    "header.switch": "Сейчас играет {name}. Сменить игрока",
    "header.guest": "Гость",
    "header.guest.label": "Гость. Сохранить звёзды — для родителей",
    "child.title.new": "Новый профиль",
    "child.title.edit": "Профиль ребёнка",
    "child.name.label": "Имя или прозвище",
    "child.avatar.label": "Зверёк",
    "child.avatar.hint": "По зверьку ребёнок узнаёт себя без чтения",
    "child.birth.label": "Месяц и год рождения",
    "child.birth.optional": "необязательно",
    "child.birth.month": "Месяц",
    "child.birth.year": "Год",
    "child.save": "Сохранить",
    "child.saving": "Сохраняем…",
    "child.delete": "Удалить профиль",
    "child.delete.title": "Удалить профиль «{name}»?",
    "child.delete.body": "Звёзды и прогресс будут удалены навсегда.",
    "child.delete.confirm": "Удалить",
    "common.cancel": "Отмена",
    "common.parents": "Для родителей",
    "common.back": "Назад",
    "auth.email.invalid": "Проверьте email — в нём есть ошибка",
    "auth.password.tooShort": "Пароль — минимум 8 символов",
    "auth.password.tooLong": "Пароль слишком длинный — сделайте его короче",
    "auth.consent.required": "Отметьте согласие, чтобы продолжить",
    "auth.email.taken": "Этот email уже зарегистрирован. Войти?",
    "auth.login.invalid": "Неверный email или пароль",
    "auth.login.tooManyAttempts": "Слишком много попыток. Попробуйте через 15 минут",
    "auth.consent.label": "Я родитель или опекун ребёнка и принимаю [политику конфиденциальности]",
    "auth.email.label": "Email",
    "auth.password.label": "Пароль",
    "auth.password.hint": "Минимум 8 символов",
    "auth.password.show": "Показать пароль",
    "auth.password.hide": "Скрыть пароль",
    "auth.register.title": "Регистрация",
    "auth.register.sub": "Аккаунт для взрослого — один на всю семью",
    "auth.register.submit": "Зарегистрироваться",
    "auth.register.loading": "Создаём аккаунт…",
    "auth.login.title": "Вход",
    "auth.login.sub": "Войдите, чтобы дети продолжили с того же места",
    "auth.login.submit": "Войти",
    "auth.login.loading": "Входим…",
    "auth.haveAccount": "Уже есть аккаунт?",
    "auth.noAccount": "Нет аккаунта?",
    "child.name.required": "Введите имя или прозвище",
    "child.name.tooLong": "Не больше 30 символов",
    "child.avatar.taken": "Этого зверька уже выбрали для другого ребёнка — выберите другого",
    "child.birth.invalid": "Проверьте дату рождения",
    "child.limit": "В семье может быть до 6 детей",
    "account.password.invalid": "Неверный пароль",
    "welcome.sub": "Иврит, русский, украинский · Без рекламы",
    "welcome.registerHint": "Звёзды и прогресс сохранятся для каждого ребёнка",
    "welcome.language": "Язык",
  },
  uk: {
    "app.name": "Розумний слон",
    "languageSwitcher.label": "Вибір мови",
    "app.tagline": "Граємо · Говоримо · Ростемо",
    "nav.back": "Назад",
    "nav.home": "На головну",
    "home.title": "Ласкаво просимо до «Розумного слона»",
    "animals.title": "Тварини",
    "animals.subtitle": "Познайомся з новими друзями",
    "animals.savanna.title": "Тварини савани",
    "games.title": "Ігри",
    "question.whoIsIt": "Хто це?",
    "reward.excellent": "Молодець!",
    "home.greeting": "Привіт! Давай гратися та знайомитися з тваринами!",
    "home.start": "Почати гру",
    "nav.rewards": "Нагороди",
    "game.loading": "Зараз буде питання…",
    "game.listen": "Послухати питання",
    "game.micStart": "Натисни і скажи",
    "game.listening": "Слухаю…",
    "game.checking": "Перевіряю…",
    "game.correctTitle": "Правильно!",
    "game.thisIs": "Це {name}!",
    "game.incorrect": "Спробуємо ще?",
    "game.notHeard": "Не почула. Спробуємо ще?",
    "game.together": "Давай скажемо разом:",
    "game.again": "Ще раз",
    "game.next": "Далі",
    "game.heard": "Я почула:",
    "game.typePlaceholder": "Напиши відповідь",
    "game.send": "Надіслати",
    "game.noSpeech": "Мікрофон недоступний у цьому браузері — можна написати відповідь",
    "game.micDenied": "Немає доступу до мікрофона. Дозволь його в налаштуваннях браузера.",
    "game.error": "Щось пішло не так. Спробуємо знову?",
    "game.retry": "Спробувати знову",
    "game.progress": "Питання {current} з {total}",
    "game.unknownAnimal": "Для цієї тварини немає картинки",
    "level.label": "Рівень",
    "level.toddler": "Показую",
    "level.middle": "З підказкою",
    "level.older": "Сам",
    "level.toddler.hint": "Дитина обирає з двох картинок — можна просто натиснути",
    "level.middle.hint": "Чотири картинки допомагають відповісти голосом",
    "level.older.hint": "Дитина відповідає сама, картинки — якщо важко",
    "reward.title": "Чудово!",
    "reward.subtitle": "Ти великий молодець!",
    "reward.score": "Правильних відповідей: {correct} з {total}",
    "reward.continue": "Продовжити",
    "stars.title": "Мої зірки",
    "stars.greetingNew": "Ура! Нові друзі в альбомі!",
    "stars.greeting": "Дивись, скільки в тебе друзів!",
    "stars.greetingEmpty": "Збираймо друзів в альбом!",
    "stars.soon": "Скоро познайомимося!",
    "stars.listen": "Послухати",
    "stars.today": "Зірки за сьогодні",
    "stars.album": "Мій альбом",
    "stars.next": "Новий друг",
    "stars.playMore": "Грати ще",
    "stars.parents": "Для батьків",
    "parentGate.title": "Для батьків",
    "parentGate.hint": "Натисніть і тримайте 3 секунди",
    "parentGate.hold": "Тримайте, щоб відкрити",
    "parentGate.back": "Назад до зірок",
    "progress.title": "Прогрес",
    "progress.world": "Світ «Тварини»",
    "progress.lastGame": "остання гра {day}",
    "progress.today": "сьогодні",
    "progress.yesterday": "вчора",
    "progress.period.label": "Період",
    "progress.period.week": "Тиждень",
    "progress.period.month": "Місяць",
    "progress.period.all": "Весь час",
    "progress.games": "гра|гри|ігор",
    "progress.minutes": "хвилина|хвилини|хвилин",
    "progress.animals": "тварина|тварини|тварин",
    "progress.activity": "Активність у хвилинах",
    "progress.questions": "питання|питання|питань",
    "progress.answers.title": "Як відповідає",
    "progress.answers.firstTry": "Сам, з першого разу",
    "progress.answers.secondTry": "З другої спроби",
    "progress.answers.together": "Сказали разом",
    "progress.level.title": "Рівень: {level}",
    "progress.level.note": "Змінюється на головній сторінці",
    "progress.topics.title": "Теми запитань",
    "progress.topic.NAME": "Хто це",
    "progress.topic.HABITAT": "Де живе",
    "progress.topic.COLOR": "Якого кольору",
    "progress.topic.SOUND": "Як говорить",
    "progress.topic.DIET": "Що їсть",
    "progress.topic.SIZE": "Якого розміру",
    "progress.topic.UNIQUE": "Чим особливий",
    "progress.status.CONFIDENT": "впевнено",
    "progress.status.LEARNING": "вчиться",
    "progress.status.HARD_FOR_NOW": "поки важко",
    "progress.repeat.title": "Повторити вдома",
    "progress.tip.title": "Ідея на сьогодні",
    "progress.tip.NAME": "{animal}: покажіть картинку або іграшку й спитайте «Хто це?». Назвіть разом.",
    "progress.tip.HABITAT": "{animal}: знайдіть у книжці, де живе ця тварина, і назвіть місце разом.",
    "progress.tip.COLOR": "{animal}: знайдіть удома речі такого ж кольору й назвіть колір разом.",
    "progress.tip.SOUND": "{animal}: зобразіть, як говорить ця тварина, — нехай малюк вгадає і повторить.",
    "progress.tip.DIET": "{animal}: за обідом спитайте, що їсть ця тварина. Покажіть схожу їжу — так слово запам'ятається швидше.",
    "progress.tip.SIZE": "{animal}: покажіть руками, велика ця тварина чи маленька, і порівняйте з іграшками.",
    "progress.tip.UNIQUE": "{animal}: роздивіться разом картинку й знайдіть найнезвичніше. Нехай малюк покаже й назве.",
    "progress.recent.title": "Останні ігри",
    "progress.recent.all": "Усі ігри",
    "progress.recent.less": "Згорнути",
    "progress.recent.minutes": "{n} хв",
    "progress.recent.stars": "Зірок: {n}",
    "progress.empty": "Поки немає ігор за цей період",
    "errors.NOT_LOGGED_IN": "Потрібно увійти знову.",
    "errors.INVALID_LANGUAGE": "Ця мова не підтримується.",
    "errors.INVALID_ANSWER_LEVEL": "Такого рівня немає. Виберіть ★, ★★ або ★★★.",
    "errors.UNKNOWN": "Щось пішло не так. Спробуйте ще раз.",
    "common.network": "Немає зв'язку. Перевірте інтернет і спробуйте ще раз",
    "common.retry": "Спробувати ще раз",
    "common.loading": "Завантажуємо",
    "welcome.title": "Малюк вчиться говорити разом зі слоненям",
    "welcome.play": "Грати зараз",
    "welcome.starting": "Завантажуємо…",
    "welcome.register": "Зареєструватися",
    "welcome.haveAccount": "Вже є акаунт?",
    "welcome.login": "Увійти",
    "account.logout": "Вийти",
    "session.soon": "Незабаром",
    "child.avatar.taken.aria": "{animal} — вже обрано для іншої дитини",
    "guest.card.text": "Зареєструйтеся, щоб зірки не загубилися",
    "guest.card.register": "Зареєструватися",
    "guest.card.hide": "Сховати",
    "guest.sheet.title": "Збережіть зірки",
    "guest.sheet.body": "Зараз гра йде без акаунта. Зареєструйтеся, щоб зірки не загубилися, а в кожної дитини був свій профіль.",
    "guest.sheet.register": "Зареєструватися",
    "guest.sheet.continue": "Продовжити без реєстрації",
    "account.title": "Акаунт",
    "account.kids": "Діти",
    "account.kid.meta": "Рівень {stars} · зірок: {n}",
    "account.kid.edit": "Змінити",
    "account.kids.count": "{n} з 6",
    "account.signin": "Вхід в акаунт",
    "account.delete": "Видалити акаунт",
    "account.delete.hint": "Буде видалено профілі всіх дітей, їхні зірки та прогрес. Скасувати це неможливо.",
    "account.delete.password": "Пароль",
    "account.deleting": "Видаляємо…",
    "account.delete.title": "Видалити акаунт?",
    "account.delete.body": "Профілі всіх дітей, їхні зірки та прогрес буде видалено назавжди. Введіть пароль, щоб підтвердити.",
    "account.delete.confirm": "Видалити назавжди",
    "who.repeat": "Повторити питання",
    "who.add": "Додати дитину",
    "who.kid": "{name} — {animal}",
    "who.empty.voice": "Давай познайомимося!",
    "who.empty.add": "Додати першу дитину",
    "who.empty.hint": "Спершу відкриється зона для батьків",
    "voice.whoPlays": "Хто сьогодні грає?",
    "header.switch": "Зараз грає {name}. Змінити гравця",
    "header.guest": "Гість",
    "header.guest.label": "Гість. Зберегти зірки — для батьків",
    "child.title.new": "Новий профіль",
    "child.title.edit": "Профіль дитини",
    "child.name.label": "Ім'я або прізвисько",
    "child.avatar.label": "Звірятко",
    "child.avatar.hint": "За звірятком дитина впізнає себе без читання",
    "child.birth.label": "Місяць і рік народження",
    "child.birth.optional": "необов'язково",
    "child.birth.month": "Місяць",
    "child.birth.year": "Рік",
    "child.save": "Зберегти",
    "child.saving": "Зберігаємо…",
    "child.delete": "Видалити профіль",
    "child.delete.title": "Видалити профіль «{name}»?",
    "child.delete.body": "Зірки та прогрес буде видалено назавжди.",
    "child.delete.confirm": "Видалити",
    "common.cancel": "Скасувати",
    "common.parents": "Для батьків",
    "common.back": "Назад",
    "auth.email.invalid": "Перевірте email — у ньому є помилка",
    "auth.password.tooShort": "Пароль — щонайменше 8 символів",
    "auth.password.tooLong": "Пароль задовгий — зробіть його коротшим",
    "auth.consent.required": "Позначте згоду, щоб продовжити",
    "auth.email.taken": "Цей email вже зареєстровано. Увійти?",
    "auth.login.invalid": "Неправильний email або пароль",
    "auth.login.tooManyAttempts": "Забагато спроб. Спробуйте через 15 хвилин",
    "auth.consent.label": "Я батько, мати або опікун дитини і приймаю [політику конфіденційності]",
    "auth.email.label": "Email",
    "auth.password.label": "Пароль",
    "auth.password.hint": "Щонайменше 8 символів",
    "auth.password.show": "Показати пароль",
    "auth.password.hide": "Сховати пароль",
    "auth.register.title": "Реєстрація",
    "auth.register.sub": "Акаунт для дорослого — один на всю родину",
    "auth.register.submit": "Зареєструватися",
    "auth.register.loading": "Створюємо акаунт…",
    "auth.login.title": "Вхід",
    "auth.login.sub": "Увійдіть, щоб діти продовжили з того самого місця",
    "auth.login.submit": "Увійти",
    "auth.login.loading": "Входимо…",
    "auth.haveAccount": "Вже є акаунт?",
    "auth.noAccount": "Немає акаунта?",
    "child.name.required": "Введіть ім'я або прізвисько",
    "child.name.tooLong": "Не більше 30 символів",
    "child.avatar.taken": "Це звірятко вже обрано для іншої дитини — оберіть інше",
    "child.birth.invalid": "Перевірте дату народження",
    "child.limit": "У родині може бути до 6 дітей",
    "account.password.invalid": "Неправильний пароль",
    "welcome.sub": "Іврит, російська, українська · Без реклами",
    "welcome.registerHint": "Зірки та прогрес збережуться для кожної дитини",
    "welcome.language": "Мова",
  },
};
