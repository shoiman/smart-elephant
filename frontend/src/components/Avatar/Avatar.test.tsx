import { cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { I18nProvider } from "../../shared/i18n";
import { Avatar } from "./Avatar";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

function renderAvatar(ui: ReactElement, language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(<I18nProvider>{ui}</I18nProvider>);
}

describe("Avatar", () => {
  it("подпись картинки — имя зверька на языке интерфейса", () => {
    renderAvatar(<Avatar id="fox" size="m" />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe("Лисичка");
  });

  it("на иврите — ивритское имя", () => {
    renderAvatar(<Avatar id="fox" size="m" />, "he");
    expect(screen.getByRole("img").getAttribute("alt")).toBe("שועל");
  });

  it('alt="" делает картинку декоративной (рядом имя ребёнка)', () => {
    const { container } = renderAvatar(<Avatar alt="" id="fox" size="m" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("картинку нельзя утащить", () => {
    const { container } = renderAvatar(<Avatar id="owl" size="s" />);
    expect(container.querySelector("img")?.getAttribute("draggable")).toBe("false");
  });

  it("гость — силуэт вместо картинки", () => {
    const { container } = renderAvatar(<Avatar id="guest" size="m" />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".avatar__guest")).not.toBeNull();
  });

  it("выбранный — с галочкой, остальные без", () => {
    const selected = renderAvatar(<Avatar id="bear" size="m" state="selected" />);
    expect(selected.container.querySelector(".avatar__check")).not.toBeNull();
    cleanup();

    const plain = renderAvatar(<Avatar id="bear" size="m" />);
    expect(plain.container.querySelector(".avatar__check")).toBeNull();
  });

  it("состояние и размер попадают в классы", () => {
    const { container } = renderAvatar(<Avatar id="panda" size="l" state="taken" />);
    const root = container.querySelector(".avatar");
    expect(root?.classList.contains("avatar--l")).toBe(true);
    expect(root?.classList.contains("avatar--taken")).toBe(true);
  });
});
