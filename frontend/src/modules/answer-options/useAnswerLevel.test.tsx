import { act, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import ChildrenService from "../../services/childrenService";
import { HttpClientError } from "../../services/http-client";
import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { useAnswerLevel, useLevelPreference } from "./useAnswerLevel";

const session = vi.hoisted(() => ({
  value: { currentChild: null as Child | null, updateChild: vi.fn() },
}));
vi.mock("../../app/session/useSession", () => ({ useSession: () => session.value }));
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
    answerLevel: "middle",
    guest: false,
    createdAt: "2026-11-29T10:00:00",
    stars: 0,
    ...overrides,
  };
}

function wrapperAt(url: string) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <MemoryRouter initialEntries={[url]}>
        <I18nProvider>{children}</I18nProvider>
      </MemoryRouter>
    );
  };
}

beforeEach(() => {
  window.localStorage.clear();
  session.value = { currentChild: null, updateChild: vi.fn() };
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("useAnswerLevel (уровень в игре)", () => {
  it("берётся уровень ребёнка с сервера", () => {
    session.value.currentChild = child({ answerLevel: "older" });
    const { result } = renderHook(() => useAnswerLevel(), { wrapper: wrapperAt("/games") });
    expect(result.current).toBe("older");
  });

  it("?level= в адресе важнее уровня ребёнка (для тестов)", () => {
    session.value.currentChild = child({ answerLevel: "older" });
    const { result } = renderHook(() => useAnswerLevel(), { wrapper: wrapperAt("/games?level=toddler") });
    expect(result.current).toBe("toddler");
  });

  it("мусор в ?level= игнорируется", () => {
    session.value.currentChild = child({ answerLevel: "older" });
    const { result } = renderHook(() => useAnswerLevel(), { wrapper: wrapperAt("/games?level=expert") });
    expect(result.current).toBe("older");
  });

  it("без ребёнка — уровень с этого устройства, а без него — по умолчанию", () => {
    const first = renderHook(() => useAnswerLevel(), { wrapper: wrapperAt("/games") });
    expect(first.result.current).toBe("toddler");

    window.localStorage.setItem("smart-elephant.level", "middle");
    const second = renderHook(() => useAnswerLevel(), { wrapper: wrapperAt("/games") });
    expect(second.result.current).toBe("middle");
  });
});

describe("useLevelPreference (выбор уровня на главной)", () => {
  it("с ребёнком: экран меняется сразу, на сервер уходит PATCH, ответ кладётся в сессию", async () => {
    session.value.currentChild = child({ answerLevel: "middle" });
    const saved = child({ answerLevel: "older" });
    settings.mockResolvedValue(saved);
    const { result } = renderHook(() => useLevelPreference(), { wrapper: wrapperAt("/") });

    act(() => result.current.changeLevel("older"));

    expect(result.current.level).toBe("older");
    expect(settings).toHaveBeenCalledWith(5, { answerLevel: "older" });
    await waitFor(() => expect(session.value.updateChild).toHaveBeenCalledWith(saved));
  });

  it("если сервер отказал — прежний уровень возвращается и есть текст ошибки", async () => {
    session.value.currentChild = child({ answerLevel: "middle" });
    settings.mockRejectedValue(new HttpClientError(400, { code: "INVALID_ANSWER_LEVEL" }, "HTTP 400"));
    const { result } = renderHook(() => useLevelPreference(), { wrapper: wrapperAt("/") });

    act(() => result.current.changeLevel("older"));
    expect(result.current.level).toBe("older");

    await waitFor(() => expect(result.current.level).toBe("middle"));
    expect(result.current.error).toBe(translations.he["errors.INVALID_ANSWER_LEVEL"]);
    expect(session.value.updateChild).not.toHaveBeenCalled();
  });

  it("новый выбор убирает старую ошибку", async () => {
    session.value.currentChild = child({ answerLevel: "middle" });
    settings.mockRejectedValueOnce(new HttpClientError(400, { code: "INVALID_ANSWER_LEVEL" }, "HTTP 400"));
    settings.mockResolvedValueOnce(child({ answerLevel: "toddler" }));
    const { result } = renderHook(() => useLevelPreference(), { wrapper: wrapperAt("/") });

    act(() => result.current.changeLevel("older"));
    await waitFor(() => expect(result.current.error).not.toBeNull());

    act(() => result.current.changeLevel("toddler"));
    expect(result.current.error).toBeNull();
    await waitFor(() => expect(session.value.updateChild).toHaveBeenCalled());
  });

  it("старый ответ с ошибкой не отменяет более новый выбор", async () => {
    session.value.currentChild = child({ answerLevel: "middle" });
    let failFirst: (error: Error) => void = () => undefined;
    settings.mockReturnValueOnce(new Promise((_resolve, reject) => (failFirst = reject)));
    settings.mockResolvedValueOnce(child({ answerLevel: "toddler" }));
    const { result } = renderHook(() => useLevelPreference(), { wrapper: wrapperAt("/") });

    act(() => result.current.changeLevel("older"));
    act(() => result.current.changeLevel("toddler"));
    await act(async () => failFirst(new HttpClientError(500, {}, "HTTP 500")));

    expect(result.current.error).toBeNull();
    expect(result.current.level).not.toBe("older");
  });

  it("без ребёнка: уровень запоминается на устройстве, на сервер ничего не уходит", () => {
    const { result } = renderHook(() => useLevelPreference(), { wrapper: wrapperAt("/") });

    act(() => result.current.changeLevel("older"));

    expect(result.current.level).toBe("older");
    expect(window.localStorage.getItem("smart-elephant.level")).toBe("older");
    expect(settings).not.toHaveBeenCalled();
  });
});
