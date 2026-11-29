import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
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
