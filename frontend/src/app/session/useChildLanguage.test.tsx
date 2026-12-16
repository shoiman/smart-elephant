import { act, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import ChildrenService from "../../services/childrenService";
import { HttpClientError, NetworkError } from "../../services/http-client";
import { I18nProvider, useI18n } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { useChildLanguage } from "./useChildLanguage";

const session = vi.hoisted(() => ({
  value: { currentChild: null as Child | null, updateChild: vi.fn() },
}));
vi.mock("./useSession", () => ({ useSession: () => session.value }));
vi.mock("../../services/childrenService", () => ({ default: { updateSettings: vi.fn() } }));

const settings = vi.mocked(ChildrenService.updateSettings);

function child(overrides: Partial<Child> = {}): Child {
  return {
    id: 5,
    name: "Masha",
    avatar: "fox",
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-29T10:00:00",
    stars: 0,
    ...overrides,
  };
}

function wrapper({ children }: PropsWithChildren) {
  return <I18nProvider>{children}</I18nProvider>;
}

/** The menu hook next to the real interface language, to see what the screen shows */
function renderMenu() {
  return renderHook(() => ({ menu: useChildLanguage(), screen: useI18n().language }), { wrapper });
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("smart-elephant.language", "ru");
  session.value = { currentChild: null, updateChild: vi.fn() };
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("useChildLanguage", () => {
  it("с ребёнком: язык на экране меняется сразу, на сервер уходит PATCH, ответ кладётся в сессию", async () => {
    session.value.currentChild = child();
    const saved = child({ language: "uk" });
    settings.mockResolvedValue(saved);
    const { result } = renderMenu();

    act(() => result.current.menu.changeLanguage("uk"));

    expect(result.current.screen).toBe("uk");
    expect(settings).toHaveBeenCalledWith(5, { language: "uk" });
    await waitFor(() => expect(session.value.updateChild).toHaveBeenCalledWith(saved));
  });

  it("сервер отказал — язык возвращается и показан текст ошибки", async () => {
    session.value.currentChild = child();
    settings.mockRejectedValue(new HttpClientError(400, { code: "INVALID_LANGUAGE" }, "HTTP 400"));
    const { result } = renderMenu();

    act(() => result.current.menu.changeLanguage("uk"));
    expect(result.current.screen).toBe("uk");

    await waitFor(() => expect(result.current.screen).toBe("ru"));
    expect(result.current.menu.error).toBe(translations.ru["errors.INVALID_LANGUAGE"]);
  });

  it("нет связи — тоже откат, текст про сеть", async () => {
    session.value.currentChild = child();
    settings.mockRejectedValue(new NetworkError("Network error"));
    const { result } = renderMenu();

    act(() => result.current.menu.changeLanguage("he"));

    await waitFor(() => expect(result.current.screen).toBe("ru"));
    expect(result.current.menu.error).toBe(translations.ru["common.network"]);
  });

  it("тот же язык ничего не отправляет", () => {
    session.value.currentChild = child();
    const { result } = renderMenu();

    act(() => result.current.menu.changeLanguage("ru"));

    expect(settings).not.toHaveBeenCalled();
  });

  it("старая ошибка не откатывает более новый выбор", async () => {
    session.value.currentChild = child();
    let failFirst: (error: Error) => void = () => undefined;
    settings.mockReturnValueOnce(new Promise((_resolve, reject) => (failFirst = reject)));
    settings.mockResolvedValueOnce(child({ language: "he" }));
    const { result } = renderMenu();

    act(() => result.current.menu.changeLanguage("uk"));
    act(() => result.current.menu.changeLanguage("he"));
    await act(async () => failFirst(new HttpClientError(500, {}, "HTTP 500")));

    expect(result.current.screen).toBe("he");
    expect(result.current.menu.error).toBeNull();
  });

  it("без ребёнка (приветствие) язык меняется только на устройстве, на сервер ничего не уходит", () => {
    const { result } = renderMenu();

    act(() => result.current.menu.changeLanguage("uk"));

    expect(result.current.screen).toBe("uk");
    expect(window.localStorage.getItem("smart-elephant.language")).toBe("uk");
    expect(settings).not.toHaveBeenCalled();
  });
});
