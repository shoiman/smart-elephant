import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NetworkError } from "../services/http-client";
import { I18nProvider } from "../shared/i18n";
import { translations } from "../shared/i18n/translations";
import { WelcomePage } from "./WelcomePage";

const session = vi.hoisted(() => ({
  value: {
    mode: "anonymous" as "anonymous" | "guest" | "parent" | "loading",
    parent: null as unknown,
    currentChild: null as unknown,
    playAsGuest: vi.fn(),
  },
}));
vi.mock("../app/session/useSession", () => ({ useSession: () => session.value }));
vi.mock("../app/session/useChildLanguage", async () => {
  // The language menu without a child only changes the device language: the real I18n does that
  const { useI18n } = await import("../shared/i18n");
  return {
    useChildLanguage: () => {
      const { language, setLanguage } = useI18n();
      return { language, changeLanguage: setLanguage, error: null };
    },
  };
});

const ru = translations.ru;

function renderWelcome(language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={["/welcome"]}>
        <Routes>
          <Route element={<WelcomePage />} path="/welcome" />
          <Route element={<p>game</p>} path="/" />
          <Route element={<p>register</p>} path="/register" />
          <Route element={<p>login</p>} path="/login" />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  session.value = { mode: "anonymous", parent: null, currentChild: null, playAsGuest: vi.fn().mockResolvedValue(undefined) };
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.restoreAllMocks();
});

describe("WelcomePage", () => {
  it("показывает заголовок, подзаголовок и три кнопки по тексту дизайнера", () => {
    renderWelcome();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ru["welcome.title"]);
    expect(screen.getByText(ru["welcome.sub"])).toBeTruthy();
    expect(screen.getByRole("button", { name: ru["welcome.play"] })).toBeTruthy();
    expect(screen.getByRole("link", { name: ru["welcome.register"] }).getAttribute("href")).toBe("/register");
    expect(screen.getByRole("link", { name: ru["welcome.login"] }).getAttribute("href")).toBe("/login");
    expect(screen.getByText(ru["welcome.registerHint"])).toBeTruthy();
  });

  it("под главной кнопкой «или / Google» пока нет", () => {
    renderWelcome();
    expect(screen.queryByText(/google/i)).toBeNull();
  });

  it("«Играть сейчас» стартует гостя на текущем языке", async () => {
    renderWelcome("uk");
    fireEvent.click(screen.getByRole("button", { name: translations.uk["welcome.play"] }));
    await waitFor(() => expect(session.value.playAsGuest).toHaveBeenCalledWith("uk"));
  });

  it("пока гость создаётся — «Загружаем…», второе нажатие не шлёт второй запрос", async () => {
    session.value.playAsGuest = vi.fn().mockReturnValue(new Promise(() => undefined));
    renderWelcome();

    fireEvent.click(screen.getByRole("button", { name: ru["welcome.play"] }));
    const busy = await screen.findByRole("button", { name: ru["welcome.starting"] });
    fireEvent.click(busy);

    expect(session.value.playAsGuest).toHaveBeenCalledTimes(1);
    expect(busy.getAttribute("aria-busy")).toBe("true");
  });

  it("нет связи: плашка над кнопками, «Попробовать ещё раз» повторяет", async () => {
    session.value.playAsGuest = vi
      .fn()
      .mockRejectedValueOnce(new NetworkError("Network error"))
      .mockResolvedValueOnce(undefined);
    renderWelcome();

    fireEvent.click(screen.getByRole("button", { name: ru["welcome.play"] }));
    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);

    fireEvent.click(screen.getByRole("button", { name: ru["common.retry"] }));
    await waitFor(() => expect(session.value.playAsGuest).toHaveBeenCalledTimes(2));
  });

  it("язык: три названия на своих языках, выбранный отмечен aria-pressed, нажатие меняет язык", () => {
    renderWelcome();
    const group = screen.getByRole("group", { name: ru["welcome.language"] });
    expect(group.textContent).toContain("עברית");
    expect(group.textContent).toContain("Русский");
    expect(group.textContent).toContain("Українська");
    expect(screen.getByRole("button", { name: "Русский" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "עברית" }).getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Українська" }));

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(translations.uk["welcome.title"]);
    expect(screen.getByRole("button", { name: "Українська" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("уже известный посетитель отсюда уходит дальше", () => {
    session.value.mode = "guest";
    renderWelcome();
    expect(screen.getByText("game")).toBeTruthy();
  });
});
