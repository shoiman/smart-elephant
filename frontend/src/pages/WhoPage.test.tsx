import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../services/api-types";
import { I18nProvider } from "../shared/i18n";
import { translations } from "../shared/i18n/translations";
import { WhoPage } from "./WhoPage";

const session = vi.hoisted(() => ({
  value: {
    mode: "parent" as "parent" | "guest" | "anonymous" | "loading",
    parent: null as { email: string; children: unknown[] } | null,
    currentChild: null as unknown,
    selectChild: vi.fn(),
  },
}));
vi.mock("../app/session/useSession", () => ({ useSession: () => session.value }));

const say = vi.hoisted(() => vi.fn());
vi.mock("../modules/stars/useHostVoice", () => ({ useHostVoice: () => ({ say }) }));

const ru = translations.ru;
const ANIMALS = ["fox", "wolf", "chipmunk", "bear", "snail", "panda"];
const NAMES = ["Маша", "Петя", "Оля", "Саша", "Коля", "Вера"];

function kid(index: number): Child {
  return {
    id: index + 1,
    name: NAMES[index],
    avatar: ANIMALS[index],
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-01T10:00:00",
    stars: 0,
  };
}

function family(count: number) {
  const kids = Array.from({ length: count }, (_, index) => kid(index));
  session.value.parent = { email: "mom@example.com", children: kids };
  session.value.currentChild = kids[0] ?? null;
}

function renderWho(language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={["/who"]}>
        <Routes>
          <Route element={<WhoPage />} path="/who" />
          <Route element={<p>game</p>} path="/" />
          <Route element={<p>welcome</p>} path="/welcome" />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  session.value = { mode: "parent", parent: null, currentChild: null, selectChild: vi.fn() };
  say.mockReset();
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("WhoPage: голос", () => {
  it("вопрос звучит один раз при открытии экрана", () => {
    family(2);
    renderWho();
    expect(say).toHaveBeenCalledTimes(1);
    expect(say).toHaveBeenCalledWith(ru["voice.whoPlays"]);
  });

  it("кнопка с динамиком повторяет вопрос", () => {
    family(2);
    renderWho();
    fireEvent.click(screen.getByRole("button", { name: ru["who.repeat"] }));
    expect(say).toHaveBeenCalledTimes(2);
    expect(say).toHaveBeenLastCalledWith(ru["voice.whoPlays"]);
  });

  it("на иврите звучит ивритский вопрос", () => {
    family(2);
    renderWho("he");
    expect(say).toHaveBeenCalledWith(translations.he["voice.whoPlays"]);
  });

  it("вопрос виден текстом: его же слышит и читает экранный чтец", () => {
    family(2);
    renderWho();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ru["voice.whoPlays"]);
  });
});

describe("WhoPage: дети", () => {
  it("экран открывается и при одном ребёнке (по касанию игрока в шапке)", () => {
    family(1);
    renderWho();
    expect(screen.getByRole("button", { name: "Маша — Лисичка" })).toBeTruthy();
  });

  it("у кнопки ребёнка имя и зверёк в aria-label, картинка без alt", () => {
    family(2);
    const { container } = renderWho();
    expect(screen.getByRole("button", { name: "Петя — Волчонок" })).toBeTruthy();
    for (const image of container.querySelectorAll(".who__kid img")) {
      expect(image.getAttribute("alt")).toBe("");
    }
  });

  it("нажатие выбирает ребёнка и ведёт в игру", () => {
    family(3);
    renderWho();
    fireEvent.click(screen.getByRole("button", { name: "Оля — Бурундучок" }));
    expect(session.value.selectChild).toHaveBeenCalledWith(3);
    expect(screen.getByText("game")).toBeTruthy();
  });

  it("до 3 детей — крупные аватары, с 4-го — мелкие, по два в ряд", () => {
    family(3);
    const few = renderWho();
    expect(few.container.querySelector(".who__kids--few")).not.toBeNull();
    cleanup();

    family(4);
    const many = renderWho();
    expect(many.container.querySelector(".who__kids--many")).not.toBeNull();
  });

  it("шесть детей — все шесть на экране", () => {
    family(6);
    renderWho();
    expect(screen.getAllByRole("button").filter((button) => button.className.includes("who__kid"))).toHaveLength(6);
  });
});

describe("WhoPage: родительские кнопки (за воротами)", () => {
  it("«Для родителей» ведёт в родительскую зону", () => {
    family(2);
    renderWho();
    expect(screen.getByRole("link", { name: ru["common.parents"] }).getAttribute("href")).toBe("/parent/account");
  });

  it("«Добавить ребёнка» ведёт к форме профиля", () => {
    family(2);
    renderWho();
    expect(screen.getByRole("link", { name: new RegExp(ru["who.add"]) }).getAttribute("href")).toBe("/parent/children/new");
  });

  it("при шести детях «Добавить» нет", () => {
    family(6);
    renderWho();
    expect(screen.queryByRole("link", { name: new RegExp(ru["who.add"]) })).toBeNull();
  });
});

describe("WhoPage: детей нет", () => {
  it("вместо вопроса — приглашение познакомиться, и оно звучит", () => {
    family(0);
    renderWho();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ru["who.empty.voice"]);
    expect(say).toHaveBeenCalledWith(ru["who.empty.voice"]);
  });

  it("кнопка «Добавить первого ребёнка» и подсказка про родительскую зону", () => {
    family(0);
    renderWho();
    expect(screen.getByRole("link", { name: ru["who.empty.add"] }).getAttribute("href")).toBe("/parent/children/new");
    expect(screen.getByText(ru["who.empty.hint"])).toBeTruthy();
  });
});

describe("WhoPage: не родитель", () => {
  it("гость отсюда уходит в игру", () => {
    session.value.mode = "guest";
    session.value.currentChild = kid(0);
    renderWho();
    expect(screen.getByText("game")).toBeTruthy();
    expect(say).not.toHaveBeenCalled();
  });

  it("аноним — на приветствие", () => {
    session.value.mode = "anonymous";
    renderWho();
    expect(screen.getByText("welcome")).toBeTruthy();
  });
});
