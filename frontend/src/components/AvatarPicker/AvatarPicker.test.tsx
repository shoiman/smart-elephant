import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AVATAR_IDS, type AvatarId } from "../../data/avatars/avatars";
import { I18nProvider } from "../../shared/i18n";
import { AvatarPicker } from "./AvatarPicker";

const onChange = vi.fn();

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  onChange.mockReset();
});

/** Keeps the choice like a form would, and reports it to the spy */
function Harness({ initial, taken = [] }: { initial?: AvatarId; taken?: readonly AvatarId[] }) {
  const [value, setValue] = useState<AvatarId | undefined>(initial);
  return (
    <AvatarPicker
      onChange={(id) => {
        onChange(id);
        setValue(id);
      }}
      takenIds={taken}
      value={value}
    />
  );
}

function renderPicker(props: { initial?: AvatarId; taken?: readonly AvatarId[] } = {}, language = "ru") {
  window.localStorage.setItem("smart-elephant.language", language);
  return render(
    <I18nProvider>
      <Harness {...props} />
    </I18nProvider>,
  );
}

const radios = () => screen.getAllByRole("radio");
const checkedIds = () => radios().filter((radio) => radio.getAttribute("aria-checked") === "true").map((radio) => radio.getAttribute("aria-label"));

describe("AvatarPicker: разметка", () => {
  it("одна группа radiogroup и 12 radio с именем зверька", () => {
    renderPicker();
    expect(screen.getByRole("radiogroup")).toBeTruthy();
    expect(radios()).toHaveLength(12);
    expect(radios()[0].getAttribute("aria-label")).toBe("Лисичка");
    expect(radios()[11].getAttribute("aria-label")).toBe("Совёнок");
  });

  it("на иврите имена ивритские", () => {
    renderPicker({}, "he");
    expect(radios()[0].getAttribute("aria-label")).toBe("שועל");
  });

  it("подписи под сеткой нет: текста вне кнопок нет", () => {
    const { container } = renderPicker();
    expect(container.textContent).toBe("");
  });

  it("в Tab-порядке одна остановка — выбранный аватар", () => {
    renderPicker({ initial: "wolf" });
    const stops = radios().filter((radio) => radio.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute("aria-label")).toBe("Волчонок");
  });
});

describe("AvatarPicker: выбор по умолчанию", () => {
  it("значение не задано — выбран первый свободный", () => {
    renderPicker();
    expect(checkedIds()).toEqual(["Лисичка"]);
  });

  it("если первые заняты — выбран первый из свободных", () => {
    renderPicker({ taken: ["fox", "wolf"] });
    expect(checkedIds()).toEqual(["Бурундучок"]);
    expect(radios().find((radio) => radio.tabIndex === 0)?.getAttribute("aria-label")).toBe("Бурундучок");
  });
});

describe("AvatarPicker: занятые аватары", () => {
  it("помечены aria-disabled и читаются как «уже выбран для другого ребёнка»", () => {
    renderPicker({ taken: ["wolf"] });
    const wolf = radios()[1];
    expect(wolf.getAttribute("aria-disabled")).toBe("true");
    expect(wolf.getAttribute("aria-label")).toBe("Волчонок — уже выбран для другого ребёнка");
    expect(radios()[0].getAttribute("aria-disabled")).toBeNull();
  });

  it("клик по занятому ничего не выбирает", () => {
    renderPicker({ taken: ["wolf"] });
    fireEvent.click(radios()[1]);
    expect(onChange).not.toHaveBeenCalled();
    expect(radios()[1].getAttribute("aria-checked")).toBe("false");
  });

  it("клавиатурой на занятый не попасть: стрелка перепрыгивает его", () => {
    renderPicker({ initial: "fox", taken: ["wolf"] });
    radios()[0].focus();
    fireEvent.keyDown(radios()[0], { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("chipmunk");
  });

  it("если все остальные заняты, стрелка не ломается", () => {
    const others = AVATAR_IDS.filter((id) => id !== "fox");
    renderPicker({ initial: "fox", taken: others });
    expect(() => fireEvent.keyDown(radios()[0], { key: "ArrowRight" })).not.toThrow();
    expect(checkedIds()).toEqual(["Лисичка"]);
  });
});

describe("AvatarPicker: клик и стрелки", () => {
  it("клик по свободному выбирает его", () => {
    renderPicker();
    fireEvent.click(radios()[3]);
    expect(onChange).toHaveBeenCalledWith("bear");
    expect(checkedIds()).toEqual(["Медвежонок"]);
  });

  it("→ и ↓ идут вперёд, ← и ↑ назад (LTR), фокус идёт за выбором", () => {
    renderPicker({ initial: "bear" });
    radios()[3].focus();

    fireEvent.keyDown(radios()[3], { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("snail");
    expect(document.activeElement).toBe(radios()[4]);

    fireEvent.keyDown(radios()[4], { key: "ArrowDown" });
    expect(onChange).toHaveBeenLastCalledWith("panda");

    fireEvent.keyDown(radios()[5], { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("snail");

    fireEvent.keyDown(radios()[4], { key: "ArrowUp" });
    expect(onChange).toHaveBeenLastCalledWith("bear");
  });

  it("с последнего вперёд — на первый, с первого назад — на последний", () => {
    renderPicker({ initial: "owl" });
    fireEvent.keyDown(radios()[11], { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("fox");

    fireEvent.keyDown(radios()[0], { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("owl");
  });

  it("иврит (RTL): ← идёт вперёд, → назад; ↓ и ↑ как раньше", () => {
    renderPicker({ initial: "bear" }, "he");
    fireEvent.keyDown(radios()[3], { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("snail");

    fireEvent.keyDown(radios()[4], { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("bear");

    fireEvent.keyDown(radios()[3], { key: "ArrowDown" });
    expect(onChange).toHaveBeenLastCalledWith("snail");
  });

  it("другие клавиши ничего не меняют", () => {
    renderPicker({ initial: "bear" });
    fireEvent.keyDown(radios()[3], { key: "a" });
    expect(onChange).not.toHaveBeenCalled();
  });
});
