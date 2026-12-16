import { act, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { unlockParentZone } from "../../components/ParentGate/parentUnlock";
import AuthService from "../../services/authService";
import type { Child, Me } from "../../services/api-types";
import { HttpClientError, NetworkError, httpClient } from "../../services/http-client";
import { I18nProvider } from "../../shared/i18n";
import { SessionProvider } from "./SessionProvider";
import { useSession } from "./useSession";

vi.mock("../../services/authService", () => ({
  default: {
    me: vi.fn(),
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    guest: vi.fn(),
    deleteAccount: vi.fn(),
  },
}));
vi.mock("../../components/ParentGate/parentUnlock", () => ({ unlockParentZone: vi.fn() }));

const auth = vi.mocked(AuthService);

function child(id: number, overrides: Partial<Child> = {}): Child {
  return {
    id,
    name: `Kid ${id}`,
    avatar: "fox",
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-27T10:00:00",
    stars: 0,
    ...overrides,
  };
}

function family(...ids: number[]): Me {
  return { email: "mom@example.com", children: ids.map((id) => child(id)) };
}

const unauthorized = () => new HttpClientError(401, { code: "NOT_LOGGED_IN" }, "HTTP 401");

function wrapper({ children }: PropsWithChildren) {
  return (
    <I18nProvider>
      <SessionProvider>{children}</SessionProvider>
    </I18nProvider>
  );
}

function renderSession() {
  return renderHook(() => useSession(), { wrapper });
}

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(httpClient, "clearCache");
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("старт сессии", () => {
  it("пока сервер не ответил — loading", () => {
    auth.me.mockReturnValue(new Promise(() => undefined));
    const { result } = renderSession();
    expect(result.current.mode).toBe("loading");
  });

  it("401 — это не ошибка, а аноним", async () => {
    auth.me.mockRejectedValue(unauthorized());
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("anonymous"));
    expect(auth.guest).not.toHaveBeenCalled();
  });

  it("нет связи — ошибка (а не приветствие с «Играть сейчас»), повтор поднимает сессию", async () => {
    auth.me.mockRejectedValueOnce(new NetworkError("Network error")).mockResolvedValueOnce(family(5));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("error"));

    act(() => result.current.retry());
    expect(result.current.mode).toBe("loading");
    await waitFor(() => expect(result.current.mode).toBe("parent"));
  });

  it("5xx от сервера — тоже ошибка, не аноним", async () => {
    auth.me.mockRejectedValue(new HttpClientError(503, {}, "HTTP 503"));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("error"));
  });

  it("флаг гостя на устройстве возвращает гостя, язык берётся из интерфейса", async () => {
    window.localStorage.setItem("smart-elephant.guest", "1");
    window.localStorage.setItem("smart-elephant.language", "uk");
    auth.me.mockRejectedValue(unauthorized());
    auth.guest.mockResolvedValue(child(9, { guest: true, name: null, avatar: null }));

    const { result } = renderSession();

    await waitFor(() => expect(result.current.mode).toBe("guest"));
    expect(auth.guest).toHaveBeenCalledWith("uk");
    expect(result.current.currentChild?.id).toBe(9);
  });

  it("гость не восстановился из-за сети — ошибка, а не молчаливый аноним", async () => {
    window.localStorage.setItem("smart-elephant.guest", "1");
    auth.me.mockRejectedValue(unauthorized());
    auth.guest.mockRejectedValue(new NetworkError("Network error"));

    const { result } = renderSession();

    await waitFor(() => expect(result.current.mode).toBe("error"));
  });

  it("без флага гостя «Играть сейчас» не стартует сам", async () => {
    auth.me.mockRejectedValue(unauthorized());
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("anonymous"));
    expect(auth.guest).not.toHaveBeenCalled();
    expect(result.current.currentChild).toBeNull();
  });
});

describe("текущий ребёнок родителя", () => {
  it("единственный ребёнок выбирается сам", async () => {
    auth.me.mockResolvedValue(family(5));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    expect(result.current.currentChild?.id).toBe(5);
  });

  it("несколько детей без выбора — ребёнка нет (нужен экран «Кто играет?»)", async () => {
    auth.me.mockResolvedValue(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    expect(result.current.currentChild).toBeNull();
  });

  it("выбор с прошлого визита восстанавливается", async () => {
    window.localStorage.setItem("smart-elephant.child", "6");
    auth.me.mockResolvedValue(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    expect(result.current.currentChild?.id).toBe(6);
  });

  it("удалённый ребёнок сбрасывает выбор и очищает устройство", async () => {
    window.localStorage.setItem("smart-elephant.child", "99");
    auth.me.mockResolvedValue(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    expect(result.current.currentChild).toBeNull();
    expect(window.localStorage.getItem("smart-elephant.child")).toBeNull();
  });

  it("selectChild запоминает выбор и сбрасывает кэш; чужой id игнорируется", async () => {
    auth.me.mockResolvedValue(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    vi.mocked(httpClient.clearCache).mockClear();

    act(() => result.current.selectChild(123));
    expect(result.current.currentChild).toBeNull();

    act(() => result.current.selectChild(6));
    expect(result.current.currentChild?.id).toBe(6);
    expect(window.localStorage.getItem("smart-elephant.child")).toBe("6");
    expect(httpClient.clearCache).toHaveBeenCalled();
  });
});

describe("вход, регистрация, выход, гость", () => {
  async function anonymousSession() {
    auth.me.mockRejectedValue(unauthorized());
    const rendered = renderSession();
    await waitFor(() => expect(rendered.result.current.mode).toBe("anonymous"));
    return rendered;
  }

  it("login: родитель, кэш сброшен, ворота родительской зоны открыты", async () => {
    auth.login.mockResolvedValue(family(5));
    const { result } = await anonymousSession();

    await act(() => result.current.login({ email: "mom@example.com", password: "elephant123" }));

    expect(result.current.mode).toBe("parent");
    expect(httpClient.clearCache).toHaveBeenCalled();
    expect(unlockParentZone).toHaveBeenCalledTimes(1);
  });

  it("register: родитель без детей, ворота открыты, флаг гостя снят", async () => {
    window.localStorage.setItem("smart-elephant.guest", "1");
    auth.register.mockResolvedValue(family());
    const { result } = await anonymousSession();

    await act(() =>
      result.current.register({ email: "mom@example.com", password: "elephant123", privacyConsent: true }),
    );

    expect(result.current.mode).toBe("parent");
    expect(result.current.parent?.children).toEqual([]);
    expect(unlockParentZone).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("smart-elephant.guest")).toBeNull();
  });

  it("неудачный вход оставляет аноним и пробрасывает ошибку форме", async () => {
    auth.login.mockRejectedValue(new HttpClientError(401, { code: "INVALID_CREDENTIALS" }, "HTTP 401"));
    const { result } = await anonymousSession();

    await expect(
      act(() => result.current.login({ email: "mom@example.com", password: "wrong" })),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });

    expect(result.current.mode).toBe("anonymous");
    expect(unlockParentZone).not.toHaveBeenCalled();
  });

  it("playAsGuest: гость, флаг на устройстве, кэш сброшен", async () => {
    auth.guest.mockResolvedValue(child(9, { guest: true, name: null, avatar: null }));
    const { result } = await anonymousSession();

    await act(() => result.current.playAsGuest("ru"));

    expect(auth.guest).toHaveBeenCalledWith("ru");
    expect(result.current.mode).toBe("guest");
    expect(result.current.currentChild?.id).toBe(9);
    expect(window.localStorage.getItem("smart-elephant.guest")).toBe("1");
    expect(httpClient.clearCache).toHaveBeenCalled();
  });

  it("logout: аноним, выбор ребёнка и флаг гостя стёрты, кэш сброшен", async () => {
    window.localStorage.setItem("smart-elephant.child", "6");
    auth.me.mockResolvedValue(family(5, 6));
    auth.logout.mockResolvedValue(undefined);
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    await act(() => result.current.logout());

    expect(result.current.mode).toBe("anonymous");
    expect(result.current.currentChild).toBeNull();
    expect(window.localStorage.getItem("smart-elephant.child")).toBeNull();
    expect(httpClient.clearCache).toHaveBeenCalled();
  });

  it("если выход не удался (нет связи), родитель остаётся вошедшим", async () => {
    auth.me.mockResolvedValue(family(5));
    auth.logout.mockRejectedValue(new NetworkError("Network error"));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    await expect(act(() => result.current.logout())).rejects.toBeInstanceOf(NetworkError);

    expect(result.current.mode).toBe("parent");
  });

  it("refresh подтягивает новый список детей", async () => {
    auth.me.mockResolvedValueOnce(family(5)).mockResolvedValueOnce(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    await act(() => result.current.refresh());

    expect(result.current.parent?.children).toHaveLength(2);
  });
});

describe("профили: добавление и удаление без запроса к серверу", () => {
  it("addChild: новый ребёнок в семье, он выбран и запомнен, кэш сброшен", async () => {
    auth.me.mockResolvedValue(family(5));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    vi.mocked(httpClient.clearCache).mockClear();

    act(() => result.current.addChild(child(6, { createdAt: "2026-11-28T10:00:00" })));

    expect(result.current.parent?.children.map((kid) => kid.id)).toEqual([5, 6]);
    expect(result.current.currentChild?.id).toBe(6);
    expect(window.localStorage.getItem("smart-elephant.child")).toBe("6");
    expect(httpClient.clearCache).toHaveBeenCalled();
  });

  it("addChild: семья остаётся по порядку создания (гость, ставший профилем, не уходит в конец)", async () => {
    auth.me.mockResolvedValue({
      email: "mom@example.com",
      children: [child(5, { createdAt: "2026-11-27T10:00:00" })],
    });
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    act(() => result.current.addChild(child(2, { createdAt: "2026-11-26T09:00:00" })));

    expect(result.current.parent?.children.map((kid) => kid.id)).toEqual([2, 5]);
  });

  it("addChild: флаг гостя на устройстве снят", async () => {
    window.localStorage.setItem("smart-elephant.guest", "1");
    auth.me.mockResolvedValue(family());
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    act(() => result.current.addChild(child(9)));

    expect(window.localStorage.getItem("smart-elephant.guest")).toBeNull();
  });

  it("removeChild: ребёнок уходит из семьи; если он был выбран — выбор сброшен", async () => {
    window.localStorage.setItem("smart-elephant.child", "6");
    auth.me.mockResolvedValue(family(5, 6, 7));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    expect(result.current.currentChild?.id).toBe(6);

    act(() => result.current.removeChild(6));

    expect(result.current.parent?.children.map((kid) => kid.id)).toEqual([5, 7]);
    expect(result.current.currentChild).toBeNull();
    expect(window.localStorage.getItem("smart-elephant.child")).toBeNull();
  });

  it("removeChild: удалили другого — выбор остаётся", async () => {
    window.localStorage.setItem("smart-elephant.child", "6");
    auth.me.mockResolvedValue(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    act(() => result.current.removeChild(5));

    expect(result.current.currentChild?.id).toBe(6);
  });

  it("removeChild: остался один ребёнок — он выбирается сам", async () => {
    auth.me.mockResolvedValue(family(5, 6));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    expect(result.current.currentChild).toBeNull();

    act(() => result.current.removeChild(5));

    expect(result.current.currentChild?.id).toBe(6);
  });
});

describe("удаление аккаунта и устойчивый refresh", () => {
  it("deleteAccount: сервер удаляет, сессия — аноним, выбор и флаг на устройстве стёрты", async () => {
    window.localStorage.setItem("smart-elephant.child", "6");
    window.localStorage.setItem("smart-elephant.guest", "1");
    auth.me.mockResolvedValue(family(5, 6));
    auth.deleteAccount.mockResolvedValue(undefined);
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    vi.mocked(httpClient.clearCache).mockClear();

    await act(() => result.current.deleteAccount("elephant123"));

    expect(auth.deleteAccount).toHaveBeenCalledWith("elephant123");
    expect(result.current.mode).toBe("anonymous");
    expect(result.current.currentChild).toBeNull();
    expect(window.localStorage.getItem("smart-elephant.child")).toBeNull();
    expect(window.localStorage.getItem("smart-elephant.guest")).toBeNull();
    expect(httpClient.clearCache).toHaveBeenCalled();
  });

  it("deleteAccount: неверный пароль — родитель остаётся, ошибка уходит форме", async () => {
    auth.me.mockResolvedValue(family(5));
    auth.deleteAccount.mockRejectedValue(new HttpClientError(400, { code: "WRONG_PASSWORD" }, "x"));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));

    await expect(act(() => result.current.deleteAccount("oops"))).rejects.toMatchObject({ code: "WRONG_PASSWORD" });

    expect(result.current.mode).toBe("parent");
  });

  it("refresh не меняет identity после обновления (экран может вызывать его при открытии без цикла)", async () => {
    auth.me.mockResolvedValue(family(5));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("parent"));
    const before = result.current.refresh;

    await act(() => result.current.refresh());

    expect(result.current.refresh).toBe(before);
  });
});

describe("гость входит в существующий аккаунт", () => {
  it("флаг гостя на устройстве снят: звёзды гостя не переносятся, гость больше не восстанавливается", async () => {
    window.localStorage.setItem("smart-elephant.guest", "1");
    auth.me.mockRejectedValue(unauthorized());
    auth.guest.mockResolvedValue(child(9, { guest: true, name: null, avatar: null }));
    auth.login.mockResolvedValue(family(5));
    const { result } = renderSession();
    await waitFor(() => expect(result.current.mode).toBe("guest"));

    await act(() => result.current.login({ email: "mom@example.com", password: "elephant123" }));

    expect(result.current.mode).toBe("parent");
    expect(result.current.currentChild?.id).toBe(5);
    expect(window.localStorage.getItem("smart-elephant.guest")).toBeNull();
  });
});
