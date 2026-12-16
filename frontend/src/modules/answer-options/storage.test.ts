import { afterEach, describe, expect, it, vi } from "vitest";
import { PARENT_UNLOCK_MS, parentUnlockRemainingMs, unlockParentZone } from "../../components/ParentGate/parentUnlock";
import { DEFAULT_LEVEL, isAnswerLevel, loadStoredLevel, saveLevel } from "./levelStorage";

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("уровень ребёнка на устройстве", () => {
  it("сохраняется и читается", () => {
    saveLevel("older");
    expect(loadStoredLevel()).toBe("older");
  });

  it("мусор в хранилище не ломает игру", () => {
    window.localStorage.setItem("smart-elephant.level", "expert");
    expect(loadStoredLevel()).toBeNull();
    expect(DEFAULT_LEVEL).toBe("toddler");
  });

  it("приватный режим (хранилище бросает ошибку) — игра продолжается", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => saveLevel("middle")).not.toThrow();
    expect(loadStoredLevel()).toBeNull();
  });

  it("isAnswerLevel пропускает только три уровня", () => {
    expect(["toddler", "middle", "older"].every(isAnswerLevel)).toBe(true);
    expect(isAnswerLevel(null)).toBe(false);
    expect(isAnswerLevel("TODDLER")).toBe(false);
  });
});

describe("родительский замок", () => {
  const now = 1_000_000;

  it("после удержания кнопки зона открыта 10 минут, потом закрывается", () => {
    unlockParentZone(now);
    expect(parentUnlockRemainingMs(now)).toBe(PARENT_UNLOCK_MS);
    expect(parentUnlockRemainingMs(now + PARENT_UNLOCK_MS - 1)).toBe(1);
    expect(parentUnlockRemainingMs(now + PARENT_UNLOCK_MS)).toBe(0);
  });

  it("10 минут — не больше: ребёнок не попадает в настройки через час", () => {
    expect(PARENT_UNLOCK_MS).toBe(10 * 60 * 1000);
    unlockParentZone(now);
    expect(parentUnlockRemainingMs(now + 60 * 60 * 1000)).toBe(0);
  });

  it("мусор в sessionStorage не открывает зону", () => {
    window.sessionStorage.setItem("smartElephant.parentUnlockedUntil", "not-a-number");
    expect(parentUnlockRemainingMs(Date.now() + 365 * 24 * 3600 * 1000)).toBe(0);
  });

  it("sessionStorage заблокирован — замок работает из памяти", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    const later = now + 5 * PARENT_UNLOCK_MS;
    expect(() => unlockParentZone(later)).not.toThrow();
    expect(parentUnlockRemainingMs(later + 1000)).toBe(PARENT_UNLOCK_MS - 1000);
  });
});
