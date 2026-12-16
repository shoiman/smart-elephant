import { describe, expect, it } from "vitest";

import { BIRTH_YEARS_BACK, birthYearOptions, monthNames } from "./birthOptions";
import { checkBirthDate, checkName, MAX_NAME_LENGTH, nameLength } from "./validation";

describe("checkName", () => {
  it("пустое и из одних пробелов — NAME_REQUIRED", () => {
    expect(checkName("")).toBe("NAME_REQUIRED");
    expect(checkName("   ")).toBe("NAME_REQUIRED");
  });

  it("30 символов проходят, 31 — NAME_TOO_LONG (пробелы по краям не считаются)", () => {
    expect(checkName("я".repeat(MAX_NAME_LENGTH))).toBeNull();
    expect(checkName(`  ${"я".repeat(MAX_NAME_LENGTH)}  `)).toBeNull();
    expect(checkName("я".repeat(MAX_NAME_LENGTH + 1))).toBe("NAME_TOO_LONG");
  });

  it("смайлик — один символ, как считает бэкенд", () => {
    expect(nameLength("🐘🐘🐘")).toBe(3);
    expect(checkName("🐘".repeat(30))).toBeNull();
    expect(checkName("🐘".repeat(31))).toBe("NAME_TOO_LONG");
  });
});

describe("checkBirthDate", () => {
  const now = new Date(2026, 10, 30); // 30 November 2026

  it("дата необязательна: пусто — можно", () => {
    expect(checkBirthDate("", "", now)).toBeNull();
  });

  it("только год — можно", () => {
    expect(checkBirthDate("", "2022", now)).toBeNull();
  });

  it("месяц без года — нельзя", () => {
    expect(checkBirthDate("5", "", now)).toBe("INVALID_BIRTH_DATE");
  });

  it("месяц и год — можно, а будущий месяц текущего года — нельзя", () => {
    expect(checkBirthDate("5", "2022", now)).toBeNull();
    expect(checkBirthDate("11", "2026", now)).toBeNull();
    expect(checkBirthDate("12", "2026", now)).toBe("INVALID_BIRTH_DATE");
    expect(checkBirthDate("12", "2025", now)).toBeNull();
  });
});

describe("birthYearOptions", () => {
  const now = new Date(2026, 10, 30);

  it("текущий год и 10 предыдущих, новые сверху", () => {
    const years = birthYearOptions(now);
    expect(years).toHaveLength(BIRTH_YEARS_BACK + 1);
    expect(years[0]).toBe(2026);
    expect(years.at(-1)).toBe(2016);
  });

  it("сохранённый год вне списка не пропадает при редактировании", () => {
    const years = birthYearOptions(now, 2012);
    expect(years).toContain(2012);
    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  it("год из списка не дублируется", () => {
    expect(birthYearOptions(now, 2020).filter((year) => year === 2020)).toHaveLength(1);
  });
});

describe("monthNames", () => {
  it("двенадцать названий на языке интерфейса", () => {
    for (const language of ["he", "ru", "uk"] as const) {
      const names = monthNames(language);
      expect(names, language).toHaveLength(12);
      expect(new Set(names).size, language).toBe(12);
    }
  });

  it("порядок — с января, названия в именительном падеже", () => {
    expect(monthNames("ru")[0].toLowerCase()).toBe("январь");
    expect(monthNames("ru")[11].toLowerCase()).toBe("декабрь");
    expect(monthNames("uk")[0].toLowerCase()).toBe("січень");
  });
});
