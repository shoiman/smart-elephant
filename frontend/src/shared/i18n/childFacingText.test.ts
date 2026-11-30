import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { hostPhrase, type HostPhraseKey } from "../../modules/answer-options/flow/hostPhrases";
import { translations } from "./translations";

/**
 * 🧸 The product promises: no pressure and no punishment for mistakes.
 * Words that tell a 3-year-old "you are wrong" must not appear in anything the child hears or sees.
 * Nata also asked for no "Почти!/Майже!/כמעט" after a wrong answer.
 */
const FORBIDDEN: Readonly<Record<"ru" | "uk" | "he", readonly RegExp[]>> = {
  ru: [/неправильн/i, /неверн/i, /ошиб/i, /плохо/i, /нельзя/i, /^почти/i],
  uk: [/неправильн/i, /невірн/i, /помилк/i, /погано/i, /^майже/i],
  he: [/לא נכון/, /טעות/, /שגוי/, /^כמעט/],
};
const LANGUAGES = ["ru", "uk", "he"] as const;

const HOST_KEYS: HostPhraseKey[] = [
  "present.item", "present.last", "turn.pressMic", "hint.sayWords", "listen", "right.title", "right.text",
  "almost.title", "almost.text", "almost.silence", "together", "say.repeat", "say.again", "notHeard.title",
  "praise", "praise.next",
];

function forbiddenIn(language: (typeof LANGUAGES)[number], text: string): RegExp | undefined {
  return FORBIDDEN[language].find((pattern) => pattern.test(text.trim()));
}

describe("🧸 реплики слонёнка", () => {
  for (const language of LANGUAGES) {
    it(`${language}: нет слов «неправильно / ошибка / почти»`, () => {
      const bad = HOST_KEYS.map((key) => [key, hostPhrase(language, key, "слон")] as const)
        .filter(([, text]) => forbiddenIn(language, text));
      expect(bad).toEqual([]);
    });

    it(`${language}: подпись подставляется, плейсхолдеров не остаётся`, () => {
      for (const key of HOST_KEYS) {
        const text = hostPhrase(language, key, "жираф");
        expect(text, key).not.toMatch(/\{[xX]\}/);
      }
      expect(hostPhrase(language, "together", "жираф")).toMatch(/жираф/i);
    });

    it(`${language}: пустой бывает только заголовок «почти» (его убрали по просьбе Наты)`, () => {
      const empty = HOST_KEYS.filter((key) => hostPhrase(language, key).trim() === "");
      expect(empty).toEqual(["almost.title"]);
    });
  }

  it("ru: в начале фразы подпись с большой буквы, в середине — с маленькой", () => {
    expect(hostPhrase("ru", "right.text", "слон")).toBe("Слон!");
    expect(hostPhrase("ru", "together", "слон")).toBe("Давай скажем вместе: слон!");
  });
});

/**
 * Screens that only a parent uses (registration, login, child profiles, account, error texts of the forms).
 * Their texts come from the designer and say plainly "wrong password" or "there is a typo in the email":
 * the no-pressure rule is about what the child sees and hears, so these keys are not checked for it.
 */
const PARENT_ONLY_KEYS = /^(auth|child|account|errors)\./;

describe("🧸 тексты интерфейса", () => {
  for (const language of LANGUAGES) {
    it(`${language}: нет запретных слов (кроме экранов родителя)`, () => {
      const bad = Object.entries(translations[language])
        .filter(([key]) => !PARENT_ONLY_KEYS.test(key))
        .filter(([, text]) => forbiddenIn(language, String(text)));
      expect(bad).toEqual([]);
    });

    it(`${language}: нет пустых строк`, () => {
      const empty = Object.entries(translations[language]).filter(([, text]) => String(text).trim() === "");
      expect(empty).toEqual([]);
    });
  }

  it("у he / ru / uk одинаковый набор ключей", () => {
    const keys = (language: (typeof LANGUAGES)[number]) => Object.keys(translations[language]).sort();
    expect(keys("ru")).toEqual(keys("he"));
    expect(keys("uk")).toEqual(keys("he"));
  });
});

describe("🧸 фразы, которые озвучивает Azure (backend host_lines.json)", () => {
  // Tests run from frontend/, the backend sits next to it in the repository
  const path = resolve(process.cwd(), "../smart-elephant-backend/src/main/resources/content/host_lines.json");
  const raw = readFileSync(path, "utf-8");

  /** Every string in the file, with the language key it sits under when there is one */
  function strings(node: unknown, language?: string, out: [string | undefined, string][] = []) {
    if (typeof node === "string") out.push([language, node]);
    else if (Array.isArray(node)) node.forEach((item) => strings(item, language, out));
    else if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) {
        strings(value, (LANGUAGES as readonly string[]).includes(key) ? key : language, out);
      }
    }
    return out;
  }

  it("нет запретных слов ни на одном языке", () => {
    const all = strings(JSON.parse(raw));
    expect(all.length).toBeGreaterThan(0);
    const bad = all.filter(([language, text]) =>
      language ? forbiddenIn(language as (typeof LANGUAGES)[number], text)
        : LANGUAGES.some((l) => forbiddenIn(l, text)));
    expect(bad).toEqual([]);
  });
});
