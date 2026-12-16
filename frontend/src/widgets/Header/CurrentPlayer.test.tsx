import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { CurrentPlayer } from "./CurrentPlayer";

const session = vi.hoisted(() => ({
  value: { mode: "parent" as "parent" | "guest" | "anonymous", currentChild: null as unknown },
}));
vi.mock("../../app/session/useSession", () => ({ useSession: () => session.value }));

const ru = translations.ru;

function child(overrides: Partial<Child> = {}): Child {
  return {
    id: 1,
    name: "Маша",
    avatar: "fox",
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

function renderPlayer(path = "/", language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <CurrentPlayer />
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  session.value = { mode: "parent", currentChild: null };
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("CurrentPlayer", () => {
  it("ребёнок родителя: аватар, ссылка на «Кто играет?» без ворот, подпись «Сейчас играет Маша…»", () => {
    session.value.currentChild = child();
    renderPlayer();

    const link = screen.getByRole("link", { name: "Сейчас играет Маша. Сменить игрока" });
    expect(link.getAttribute("href")).toBe("/who");
    expect(link.classList.contains("avatar-hit")).toBe(true);
    expect(link.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("на иврите подпись ивритская", () => {
    session.value.currentChild = child();
    renderPlayer("/", "he");
    expect(screen.getByRole("link", { name: "עכשיו משחק/ת Маша. החלפת שחקן" })).toBeTruthy();
  });

  it("гость: силуэт, подпись «Гость. Сохранить звёзды — для родителей», путь через ворота родителя", () => {
    session.value.mode = "guest";
    session.value.currentChild = child({ guest: true, name: null, avatar: null });
    const { container } = renderPlayer();

    const link = screen.getByRole("link", { name: ru["header.guest.label"] });
    expect(link.getAttribute("href")).toBe("/parent/save-stars");
    expect(container.querySelector(".avatar__guest")).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });

  it.each(["/welcome", "/login", "/register"])("на %s игрока нет", (path) => {
    session.value.currentChild = child();
    const { container } = renderPlayer(path);
    expect(container.firstChild).toBeNull();
  });

  it("пока ребёнок не выбран (несколько детей) — ничего не показывает", () => {
    const { container } = renderPlayer();
    expect(container.firstChild).toBeNull();
  });

  it("ребёнок с неизвестным аватаром не ломает шапку", () => {
    session.value.currentChild = child({ avatar: "unicorn" });
    const { container } = renderPlayer();
    expect(container.firstChild).toBeNull();
  });
});
