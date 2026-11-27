import { describe, expect, it } from "vitest";
import type { TranslationKey } from "../shared/i18n/translations";
import { translations } from "../shared/i18n/translations";
import { supportedLanguages } from "../shared/i18n/types";
import { errorMessage } from "./errorMessage";
import { HttpClientError, NetworkError } from "./http-client";

/** Returns the key itself, so the test sees which text was chosen */
const key = (k: TranslationKey) => k;

describe("errorMessage", () => {
  it("текст выбирается по code, а не по message сервера", () => {
    const error = new HttpClientError(409, { code: "EMAIL_TAKEN", message: "any words" }, "HTTP 409");
    expect(errorMessage(error, key)).toBe("errors.EMAIL_TAKEN");
  });

  it("нет связи и таймаут — errors.NETWORK", () => {
    expect(errorMessage(new NetworkError("Network error"), key)).toBe("errors.NETWORK");
  });

  it("неизвестный code и ошибка без code — errors.UNKNOWN", () => {
    expect(errorMessage(new HttpClientError(400, { code: "SOMETHING_NEW" }, "x"), key)).toBe("errors.UNKNOWN");
    expect(errorMessage(new HttpClientError(502, {}, "x"), key)).toBe("errors.UNKNOWN");
    expect(errorMessage(new Error("boom"), key)).toBe("errors.UNKNOWN");
    expect(errorMessage("строка", key)).toBe("errors.UNKNOWN");
  });

  it("code вроде «constructor» не принимается за известный", () => {
    expect(errorMessage(new HttpClientError(400, { code: "constructor" }, "x"), key)).toBe("errors.UNKNOWN");
  });

  it.each(supportedLanguages)("%s: у каждого errors.* есть непустой текст", (language) => {
    const errorTexts = Object.entries(translations[language]).filter(([k]) => k.startsWith("errors."));
    expect(errorTexts.length).toBeGreaterThanOrEqual(19);
    for (const [, text] of errorTexts) {
      expect(text.trim()).not.toBe("");
    }
  });
});
