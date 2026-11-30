import { describe, expect, it } from "vitest";

import { translations } from "../../shared/i18n/translations";
import { splitLastSentence } from "./splitLastSentence";
import { checkEmail, checkPassword } from "./validation";

describe("checkEmail", () => {
  it("обычные адреса проходят, пробелы по краям не мешают", () => {
    expect(checkEmail("mom@example.com")).toBeNull();
    expect(checkEmail("  nata.k+game@mail.co.il ")).toBeNull();
  });

  it.each(["", "mom", "mom@", "@example.com", "mom@example", "mo m@example.com", "a@b@c.com"])(
    "«%s» — не адрес",
    (email) => {
      expect(checkEmail(email)).toBe("INVALID_EMAIL");
    },
  );

  it("предел 254 символа, как на бэкенде: 254 проходит, 255 — нет", () => {
    expect(checkEmail(`${"a".repeat(245)}@mail.com`)).toBeNull(); // 245 + 9 = 254
    expect(checkEmail(`${"a".repeat(246)}@mail.com`)).toBe("INVALID_EMAIL"); // 255
  });
});

describe("checkPassword", () => {
  it("8 символов — минимум, 7 — слишком коротко", () => {
    expect(checkPassword("1234567")).toBe("PASSWORD_TOO_SHORT");
    expect(checkPassword("12345678")).toBeNull();
    expect(checkPassword("")).toBe("PASSWORD_TOO_SHORT");
  });

  it("считаются символы, а не байты: 8 русских букв — это 8 символов", () => {
    expect(checkPassword("слонёнок")).toBeNull();
    expect(checkPassword("слонёно")).toBe("PASSWORD_TOO_SHORT");
  });

  it("72 латинских символа проходят, 73 — нет (предел в байтах)", () => {
    expect(checkPassword("a".repeat(72))).toBeNull();
    expect(checkPassword("a".repeat(73))).toBe("PASSWORD_TOO_LONG");
  });

  it("36 русских букв = 72 байта проходят, 37 — нет", () => {
    expect(checkPassword("ж".repeat(36))).toBeNull();
    expect(checkPassword("ж".repeat(37))).toBe("PASSWORD_TOO_LONG");
  });

  it("иврит тоже по 2 байта", () => {
    expect(checkPassword("א".repeat(36))).toBeNull();
    expect(checkPassword("א".repeat(37))).toBe("PASSWORD_TOO_LONG");
  });

  it("смайлик — один символ, но 4 байта (как считает бэкенд)", () => {
    expect(checkPassword("🐘".repeat(8))).toBeNull(); // 8 characters, 32 bytes
    expect(checkPassword("🐘".repeat(7))).toBe("PASSWORD_TOO_SHORT");
    expect(checkPassword("🐘".repeat(19))).toBe("PASSWORD_TOO_LONG"); // 76 bytes
  });
});

describe("splitLastSentence", () => {
  it("отделяет последнее предложение: у него «Войти?» — ссылка", () => {
    expect(splitLastSentence("Этот email уже зарегистрирован. Войти?")).toEqual(["Этот email уже зарегистрирован. ", "Войти?"]);
  });

  it("одно предложение — целиком в ссылке", () => {
    expect(splitLastSentence("Войти?")).toEqual(["", "Войти?"]);
  });

  it.each(["he", "ru", "uk"] as const)("%s: текст дизайнера «email занят» делится на предложение и вопрос", (language) => {
    const [sentence, question] = splitLastSentence(translations[language]["auth.email.taken"]);
    expect(sentence.length).toBeGreaterThan(0);
    expect(question.endsWith("?")).toBe(true);
    expect(sentence + question).toBe(translations[language]["auth.email.taken"]);
  });
});
