import { describe, expect, it } from "vitest";

import type { TranslationKey } from "../shared/i18n/translations";
import { translations } from "../shared/i18n/translations";
import { supportedLanguages } from "../shared/i18n/types";
import type { ApiErrorCode } from "./api-types";
import { errorMessage, errorMessageKey, isConnectionProblem, isKnownErrorCode } from "./errorMessage";
import { HttpClientError, NetworkError } from "./http-client";

/** Returns the key itself, so the test sees which text was chosen */
const key = (k: TranslationKey) => k;

const ALL_CODES: readonly ApiErrorCode[] = [
  "INVALID_EMAIL", "PASSWORD_TOO_SHORT", "PASSWORD_TOO_LONG", "CONSENT_REQUIRED", "EMAIL_TAKEN",
  "INVALID_CREDENTIALS", "NOT_LOGGED_IN", "TOO_MANY_ATTEMPTS", "WRONG_PASSWORD", "NAME_REQUIRED",
  "NAME_TOO_LONG", "INVALID_AVATAR", "AVATAR_TAKEN", "INVALID_BIRTH_DATE", "TOO_MANY_CHILDREN",
  "INVALID_LANGUAGE", "INVALID_ANSWER_LEVEL",
];

describe("errorMessage", () => {
  it("текст выбирается по code, а не по message сервера, и ключи — дизайнера", () => {
    const error = new HttpClientError(409, { code: "EMAIL_TAKEN", message: "any words" }, "HTTP 409");
    expect(errorMessage(error, key)).toBe("auth.email.taken");
  });

  it("таблица из плана: код API → ключ текста", () => {
    expect(errorMessageKey("INVALID_EMAIL")).toBe("auth.email.invalid");
    expect(errorMessageKey("PASSWORD_TOO_SHORT")).toBe("auth.password.tooShort");
    expect(errorMessageKey("PASSWORD_TOO_LONG")).toBe("auth.password.tooLong");
    expect(errorMessageKey("CONSENT_REQUIRED")).toBe("auth.consent.required");
    expect(errorMessageKey("INVALID_CREDENTIALS")).toBe("auth.login.invalid");
    expect(errorMessageKey("TOO_MANY_ATTEMPTS")).toBe("auth.login.tooManyAttempts");
    expect(errorMessageKey("NAME_REQUIRED")).toBe("child.name.required");
    expect(errorMessageKey("NAME_TOO_LONG")).toBe("child.name.tooLong");
    expect(errorMessageKey("INVALID_AVATAR")).toBe("child.avatar.taken");
    expect(errorMessageKey("AVATAR_TAKEN")).toBe("child.avatar.taken");
    expect(errorMessageKey("INVALID_BIRTH_DATE")).toBe("child.birth.invalid");
    expect(errorMessageKey("TOO_MANY_CHILDREN")).toBe("child.limit");
    expect(errorMessageKey("WRONG_PASSWORD")).toBe("account.password.invalid");
  });

  it("нет связи, таймаут и 5xx — common.network", () => {
    expect(errorMessage(new NetworkError("Network error"), key)).toBe("common.network");
    expect(errorMessage(new HttpClientError(500, {}, "x"), key)).toBe("common.network");
    expect(errorMessage(new HttpClientError(502, "<html>", "x"), key)).toBe("common.network");
    expect(isConnectionProblem(new HttpClientError(429, { code: "TOO_MANY_ATTEMPTS" }, "x"))).toBe(false);
  });

  it("неизвестный code и ошибка без code — errors.UNKNOWN", () => {
    expect(errorMessage(new HttpClientError(400, { code: "SOMETHING_NEW" }, "x"), key)).toBe("errors.UNKNOWN");
    expect(errorMessage(new HttpClientError(404, {}, "x"), key)).toBe("errors.UNKNOWN");
    expect(errorMessage(new Error("boom"), key)).toBe("errors.UNKNOWN");
    expect(errorMessage("строка", key)).toBe("errors.UNKNOWN");
  });

  it("code вроде «constructor» не принимается за известный", () => {
    expect(isKnownErrorCode("constructor")).toBe(false);
    expect(errorMessage(new HttpClientError(400, { code: "constructor" }, "x"), key)).toBe("errors.UNKNOWN");
  });

  it.each(supportedLanguages)("%s: у каждого кода API есть непустой текст", (language) => {
    for (const code of ALL_CODES) {
      const text = translations[language][errorMessageKey(code)];
      expect(text.trim(), `${code} ${language}`).not.toBe("");
    }
    expect(translations[language]["common.network"].trim()).not.toBe("");
    expect(translations[language]["errors.UNKNOWN"].trim()).not.toBe("");
  });
});
