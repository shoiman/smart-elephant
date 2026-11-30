import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import { I18nProvider, useI18n } from "../../shared/i18n";
import { ChildLanguageSync } from "./ChildLanguageSync";

const session = vi.hoisted(() => ({ value: { currentChild: null as Child | null } }));
vi.mock("./useSession", () => ({ useSession: () => session.value }));

function child(id: number, language: Child["language"]): Child {
  return {
    id,
    name: `Kid ${id}`,
    avatar: "fox",
    birthYear: null,
    birthMonth: null,
    language,
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-29T10:00:00",
    stars: 0,
  };
}

/** Shows the interface language; the button picks Hebrew the way the language menu would */
function Screen() {
  const { language, setLanguage } = useI18n();
  return (
    <>
      <p data-testid="language">{language}</p>
      <button onClick={() => setLanguage("he")} type="button">
        pick-he
      </button>
    </>
  );
}

function pickHebrew() {
  act(() => screen.getByText("pick-he").click());
}

function app() {
  return (
    <I18nProvider>
      <ChildLanguageSync />
      <Screen />
    </I18nProvider>
  );
}

const shown = (container: HTMLElement) => container.querySelector("[data-testid=language]")?.textContent;

beforeEach(() => {
  window.localStorage.clear();
  session.value = { currentChild: null };
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.resetAllMocks();
});

describe("ChildLanguageSync", () => {
  it("без ребёнка язык остаётся прежним (с устройства)", () => {
    window.localStorage.setItem("smart-elephant.language", "uk");
    const { container } = render(app());
    expect(shown(container)).toBe("uk");
  });

  it("когда ребёнок выбран, интерфейс переходит на его язык", () => {
    session.value.currentChild = child(5, "ru");
    const { container } = render(app());
    expect(shown(container)).toBe("ru");
  });

  it("смена ребёнка — смена языка", () => {
    session.value.currentChild = child(5, "ru");
    const { container, rerender } = render(app());

    session.value = { currentChild: child(6, "uk") };
    rerender(app());

    expect(shown(container)).toBe("uk");
  });

  it("язык ребёнка применяется один раз: позднее обновление сессии не перебивает выбор в меню", () => {
    session.value.currentChild = child(5, "ru");
    const { container, rerender } = render(app());

    // The person picks Hebrew in the menu; the server answer for an older choice arrives afterwards
    pickHebrew();
    session.value = { currentChild: child(5, "uk") };
    rerender(app());

    expect(shown(container)).toBe("he");
  });

  it("после выхода тот же ребёнок снова получает свой язык", () => {
    session.value.currentChild = child(5, "ru");
    const { container, rerender } = render(app());

    session.value = { currentChild: null };
    rerender(app());
    pickHebrew();
    session.value = { currentChild: child(5, "ru") };
    rerender(app());

    expect(shown(container)).toBe("ru");
  });
});
