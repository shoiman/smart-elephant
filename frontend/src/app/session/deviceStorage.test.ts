import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  hideGuestCard,
  isGuestCardHidden,
  clearGuestFlag,
  clearSelectedChildId,
  hasGuestFlag,
  readSelectedChildId,
  setGuestFlag,
  writeSelectedChildId,
} from "./deviceStorage";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("deviceStorage", () => {
  it("выбранный ребёнок записывается, читается и очищается", () => {
    expect(readSelectedChildId()).toBeNull();
    writeSelectedChildId(7);
    expect(readSelectedChildId()).toBe(7);
    clearSelectedChildId();
    expect(readSelectedChildId()).toBeNull();
  });

  it("мусор в хранилище не принимается за id ребёнка", () => {
    for (const junk of ["abc", "0", "-3", "1.5", ""]) {
      window.localStorage.setItem("smart-elephant.child", junk);
      expect(readSelectedChildId(), junk).toBeNull();
    }
  });

  it("флаг гостя ставится и снимается", () => {
    expect(hasGuestFlag()).toBe(false);
    setGuestFlag();
    expect(hasGuestFlag()).toBe(true);
    clearGuestFlag();
    expect(hasGuestFlag()).toBe(false);
  });

  it("заблокированный localStorage (приватный режим) ничего не роняет", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(readSelectedChildId()).toBeNull();
    expect(hasGuestFlag()).toBe(false);
    expect(() => {
      writeSelectedChildId(1);
      clearSelectedChildId();
      setGuestFlag();
      clearGuestFlag();
    }).not.toThrow();
  });
});

describe("карточка «Сохраните звёзды»", () => {
  it("скрывается на время визита (sessionStorage), не навсегда (localStorage)", () => {
    window.sessionStorage.clear();
    expect(isGuestCardHidden()).toBe(false);

    hideGuestCard();

    expect(isGuestCardHidden()).toBe(true);
    expect(window.localStorage.getItem("smart-elephant.guestCardHidden")).toBeNull();
    window.sessionStorage.clear();
    expect(isGuestCardHidden()).toBe(false);
  });

  it("заблокированное хранилище ничего не роняет", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(isGuestCardHidden()).toBe(false);
    expect(() => hideGuestCard()).not.toThrow();
  });
});
