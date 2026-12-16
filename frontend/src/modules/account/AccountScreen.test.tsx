import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import { HttpClientError, NetworkError } from "../../services/http-client";
import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { AccountScreen } from "./AccountScreen";
import { levelStars } from "./levelStars";

const session = vi.hoisted(() => ({
  value: {
    parent: null as { email: string; children: unknown[] } | null,
    logout: vi.fn(),
    refresh: vi.fn(),
    deleteAccount: vi.fn(),
  },
}));
vi.mock("../../app/session/useSession", () => ({ useSession: () => session.value }));

const ru = translations.ru;
const ANIMALS = ["fox", "wolf", "chipmunk", "bear", "snail", "panda"];

function kid(index: number, overrides: Partial<Child> = {}): Child {
  return {
    id: index + 1,
    name: ["Маша", "Петя", "Оля", "Саша", "Коля", "Вера"][index],
    avatar: ANIMALS[index],
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-01T10:00:00",
    stars: 0,
    ...overrides,
  };
}

function setFamily(...kids: Child[]) {
  session.value.parent = { email: "mom@example.com", children: kids };
}

function renderAccount(language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={["/parent/account"]}>
        <Routes>
          <Route element={<AccountScreen />} path="/parent/account" />
          <Route element={<p>welcome</p>} path="/welcome" />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  setFamily(kid(0, { stars: 7, answerLevel: "older" }), kid(1, { stars: 0, answerLevel: "middle" }));
  session.value.logout = vi.fn().mockResolvedValue(undefined);
  session.value.refresh = vi.fn().mockResolvedValue(undefined);
  session.value.deleteAccount = vi.fn().mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.restoreAllMocks();
});

describe("levelStars", () => {
  it("★ для малыша, ★★ для среднего, ★★★ для старшего", () => {
    expect(levelStars("toddler")).toBe("★");
    expect(levelStars("middle")).toBe("★★");
    expect(levelStars("older")).toBe("★★★");
  });
});

describe("AccountScreen: дети", () => {
  it("строка ребёнка: имя, «Уровень ★★★ · звёзд: 7», ссылка на профиль", () => {
    renderAccount();
    const row = screen.getByRole("link", { name: /Маша/ });
    expect(row.getAttribute("href")).toBe("/parent/children/1");
    expect(row.textContent).toContain("Маша");
    expect(row.textContent).toContain("Уровень ★★★ · звёзд: 7");
    expect(row.textContent).toContain(ru["account.kid.edit"]);
    expect(screen.getByRole("link", { name: /Петя/ }).textContent).toContain("Уровень ★★ · звёзд: 0");
  });

  it("при открытии семья загружается заново (звёзды растут, пока дети играют)", () => {
    renderAccount();
    expect(session.value.refresh).toHaveBeenCalledTimes(1);
  });

  it("не вышло загрузить: плашка «Нет связи», «Попробовать ещё раз» грузит снова", async () => {
    session.value.refresh = vi.fn().mockRejectedValueOnce(new NetworkError("Network error")).mockResolvedValue(undefined);
    renderAccount();

    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);
    fireEvent.click(screen.getByRole("button", { name: ru["common.retry"] }));

    await waitFor(() => expect(session.value.refresh).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("«Добавить ребёнка» со счётчиком «2 из 6» ведёт к форме профиля", () => {
    renderAccount();
    const add = screen.getByRole("link", { name: new RegExp(ru["who.add"]) });
    expect(add.getAttribute("href")).toBe("/parent/children/new");
    expect(add.textContent).toContain("2 из 6");
  });

  it("при шести детях строки «Добавить» нет", () => {
    setFamily(...[0, 1, 2, 3, 4, 5].map((index) => kid(index)));
    renderAccount();
    expect(screen.queryByRole("link", { name: new RegExp(ru["who.add"]) })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });

  it("на иврите подписи ивритские", () => {
    renderAccount("he");
    expect(screen.getByRole("heading", { name: translations.he["account.kids"] })).toBeTruthy();
  });
});

describe("AccountScreen: вход в аккаунт и выход", () => {
  it("показывает email слева направо", () => {
    renderAccount();
    const email = screen.getByText("mom@example.com");
    expect(email.getAttribute("dir")).toBe("ltr");
  });

  it("«Выйти»: выход и переход на приветствие", async () => {
    renderAccount();
    fireEvent.click(screen.getByRole("button", { name: ru["account.logout"] }));
    expect(await screen.findByText("welcome")).toBeTruthy();
    expect(session.value.logout).toHaveBeenCalledTimes(1);
  });

  it("если выйти не вышло — остаётся на месте с плашкой «Нет связи»", async () => {
    session.value.logout = vi.fn().mockRejectedValue(new NetworkError("Network error"));
    renderAccount();

    fireEvent.click(screen.getByRole("button", { name: ru["account.logout"] }));

    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);
    expect(screen.queryByText("welcome")).toBeNull();
  });
});

describe("AccountScreen: удаление аккаунта", () => {
  function openDialog() {
    renderAccount();
    expect(screen.getByText(ru["account.delete.hint"])).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: ru["account.delete"] }));
    return screen.getByRole("dialog");
  }

  const passwordField = () => screen.getByLabelText(ru["account.delete.password"]) as HTMLInputElement;
  const confirmButton = () => screen.getByRole("button", { name: ru["account.delete.confirm"] });

  it("окно: заголовок, предупреждение, поле пароля; фокус на безопасной «Отмена»", () => {
    const dialog = openDialog();
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByRole("heading", { name: ru["account.delete.title"] })).toBeTruthy();
    expect(screen.getByText(ru["account.delete.body"])).toBeTruthy();
    expect(passwordField().autocomplete).toBe("current-password");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: ru["common.cancel"] }));
  });

  it("без пароля кнопка неактивна и ничего не отправляет", () => {
    openDialog();
    expect(confirmButton().getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(confirmButton());

    expect(session.value.deleteAccount).not.toHaveBeenCalled();
  });

  it("с паролем: удаление уходит один раз, пока идёт — «Удаляем…» и второе нажатие ничего не шлёт", async () => {
    session.value.deleteAccount = vi.fn().mockReturnValue(new Promise(() => undefined));
    openDialog();
    fireEvent.change(passwordField(), { target: { value: "elephant123" } });

    fireEvent.click(confirmButton());
    const busy = await screen.findByRole("button", { name: ru["account.deleting"] });
    fireEvent.click(busy);

    expect(session.value.deleteAccount).toHaveBeenCalledTimes(1);
    expect(session.value.deleteAccount).toHaveBeenCalledWith("elephant123");
    expect(busy.getAttribute("aria-busy")).toBe("true");
  });

  it("неверный пароль: текст под полем, окно остаётся, можно ввести снова", async () => {
    session.value.deleteAccount = vi.fn().mockRejectedValue(new HttpClientError(400, { code: "WRONG_PASSWORD" }, "x"));
    openDialog();
    fireEvent.change(passwordField(), { target: { value: "oops" } });

    fireEvent.click(confirmButton());

    expect(await screen.findByText(ru["account.password.invalid"])).toBeTruthy();
    expect(passwordField().getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.change(passwordField(), { target: { value: "elephant123" } });
    expect(screen.queryByText(ru["account.password.invalid"])).toBeNull();
  });

  it("нет связи: плашка в окне, аккаунт на месте", async () => {
    session.value.deleteAccount = vi.fn().mockRejectedValue(new NetworkError("Network error"));
    openDialog();
    fireEvent.change(passwordField(), { target: { value: "elephant123" } });

    fireEvent.click(confirmButton());

    expect(await screen.findByText(ru["common.network"])).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("«Отмена» и Escape закрывают окно, ничего не удаляя", () => {
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: ru["common.cancel"] }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: ru["account.delete"] }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(session.value.deleteAccount).not.toHaveBeenCalled();
  });
});
