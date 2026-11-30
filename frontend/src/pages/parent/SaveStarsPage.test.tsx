import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { SaveStarsPage } from "./SaveStarsPage";

const session = vi.hoisted(() => ({
  value: {
    mode: "guest" as "guest" | "parent" | "anonymous" | "loading",
    parent: null as unknown,
    currentChild: null as unknown,
  },
}));
vi.mock("../../app/session/useSession", () => ({ useSession: () => session.value }));

const ru = translations.ru;

function renderSheet(language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={["/stars", "/parent/save-stars"]} initialIndex={1}>
        <Routes>
          <Route element={<SaveStarsPage />} path="/parent/save-stars" />
          <Route element={<p>stars screen</p>} path="/stars" />
          <Route element={<p>register screen</p>} path="/register" />
          <Route element={<p>login screen</p>} path="/login" />
          <Route element={<p>game</p>} path="/" />
          <Route element={<p>welcome</p>} path="/welcome" />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  session.value = { mode: "guest", parent: null, currentChild: null };
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("SaveStarsPage: лист «Сохраните звёзды»", () => {
  it("окно: заголовок, объяснение и кнопки; фокус внутри", () => {
    renderSheet();
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByRole("heading", { name: ru["guest.sheet.title"] })).toBeTruthy();
    expect(screen.getByText(ru["guest.sheet.body"])).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("«Зарегистрироваться» ведёт на регистрацию", () => {
    renderSheet();
    fireEvent.click(screen.getByRole("link", { name: ru["guest.sheet.register"] }));
    expect(screen.getByText("register screen")).toBeTruthy();
  });

  it("«Уже есть аккаунт? Войти» ведёт на вход", () => {
    renderSheet();
    expect(screen.getByText(new RegExp(ru["auth.haveAccount"]))).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: ru["auth.login.submit"] }));
    expect(screen.getByText("login screen")).toBeTruthy();
  });

  it("«Продолжить без регистрации» закрывает лист и возвращает туда, откуда открыли", () => {
    renderSheet();
    fireEvent.click(screen.getByRole("button", { name: ru["guest.sheet.continue"] }));
    expect(screen.getByText("stars screen")).toBeTruthy();
  });

  it("Escape закрывает лист так же", () => {
    renderSheet();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByText("stars screen")).toBeTruthy();
  });

  it("на иврите тексты ивритские", () => {
    renderSheet("he");
    expect(screen.getByRole("heading", { name: translations.he["guest.sheet.title"] })).toBeTruthy();
  });

  it("лист только для гостя: родитель уходит на старт, аноним — на приветствие", () => {
    session.value.mode = "parent";
    session.value.currentChild = { id: 1 };
    renderSheet();
    expect(screen.getByText("game")).toBeTruthy();
    cleanup();

    session.value = { mode: "anonymous", parent: null, currentChild: null };
    renderSheet();
    expect(screen.getByText("welcome")).toBeTruthy();
  });
});
