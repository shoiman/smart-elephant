import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import { I18nProvider } from "../../shared/i18n";
import { ChildSwitch } from "./ChildSwitch";

function kid(id: number, name: string, avatar: string): Child {
  return {
    id,
    name,
    avatar,
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-01T10:00:00",
    stars: 0,
  };
}

const family = [kid(1, "Маша", "fox"), kid(2, "Петя", "wolf")];

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("smart-elephant.language", "ru");
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("ChildSwitch", () => {
  it("кнопка на каждого ребёнка с именем и зверьком, выбранный отмечен aria-pressed", () => {
    render(
      <I18nProvider>
        <ChildSwitch childrenOfFamily={family} onChange={vi.fn()} value={2} />
      </I18nProvider>,
    );

    expect(screen.getByRole("button", { name: "Маша — Лисичка" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "Петя — Волчонок" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("нажатие сообщает id ребёнка", () => {
    const onChange = vi.fn();
    render(
      <I18nProvider>
        <ChildSwitch childrenOfFamily={family} onChange={onChange} value={2} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Маша — Лисичка" }));

    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("зона нажатия — 64px (класс avatar-hit), картинка без alt", () => {
    const { container } = render(
      <I18nProvider>
        <ChildSwitch childrenOfFamily={family} onChange={vi.fn()} value={1} />
      </I18nProvider>,
    );

    for (const button of container.querySelectorAll("button")) {
      expect(button.classList.contains("avatar-hit")).toBe(true);
      expect(button.querySelector("img")?.getAttribute("alt")).toBe("");
    }
  });
});
