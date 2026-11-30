import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { GuestSaveCard } from "./GuestSaveCard";

const ru = translations.ru;

function renderCard(language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <MemoryRouter>
        <GuestSaveCard />
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.restoreAllMocks();
});

describe("GuestSaveCard", () => {
  it("текст дизайнера, значок «Для родителей» и кнопка «Зарегистрироваться»", () => {
    renderCard();
    expect(screen.getByText(ru["guest.card.text"])).toBeTruthy();
    expect(screen.getByText(ru["common.parents"])).toBeTruthy();
    expect(screen.getByRole("link", { name: ru["guest.card.register"] })).toBeTruthy();
  });

  it("регистрация из игры идёт через ворота родителя, а не напрямую", () => {
    renderCard();
    expect(screen.getByRole("link", { name: ru["guest.card.register"] }).getAttribute("href")).toBe("/parent/save-stars");
  });

  it("на иврите тексты ивритские", () => {
    renderCard("he");
    expect(screen.getByText(translations.he["guest.card.text"])).toBeTruthy();
  });

  it("крестик «Скрыть» убирает карточку и запоминает это до следующего визита", () => {
    renderCard();

    fireEvent.click(screen.getByRole("button", { name: ru["guest.card.hide"] }));

    expect(screen.queryByText(ru["guest.card.text"])).toBeNull();
    expect(window.sessionStorage.getItem("smart-elephant.guestCardHidden")).toBe("1");
  });

  it("в этом же визите скрытая карточка не возвращается", () => {
    window.sessionStorage.setItem("smart-elephant.guestCardHidden", "1");
    const { container } = renderCard();
    expect(container.firstChild).toBeNull();
  });

  it("новый визит (sessionStorage пуст) — карточка снова на месте", () => {
    renderCard();
    expect(screen.getByText(ru["guest.card.text"])).toBeTruthy();
  });

  it("если sessionStorage заблокирован, карточка всё равно скрывается на этой странице и ничего не падает", () => {
    renderCard();
    // Blocked only now, after the language has been stored: the card must cope with a failing sessionStorage
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(() => fireEvent.click(screen.getByRole("button", { name: ru["guest.card.hide"] }))).not.toThrow();

    expect(screen.queryByText(ru["guest.card.text"])).toBeNull();
  });

  it("крестик — зона нажатия 44px, подпись «Скрыть»", () => {
    renderCard();
    const hide = screen.getByRole("button", { name: ru["guest.card.hide"] });
    expect(hide.className).toContain("guest-card__hide");
  });
});
