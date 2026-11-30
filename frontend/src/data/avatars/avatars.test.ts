import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { AVATARS, AVATAR_IDS, findAvatar, firstFreeAvatar, isAvatarId } from "./avatars";

// Tests run from frontend/, the backend and the styles sit at known places
const backendEnum = resolve(process.cwd(), "../smart-elephant-backend/src/main/java/com/smartelephant/model/enums/Avatar.java");
const tokensCss = resolve(process.cwd(), "src/styles/tokens.css");

describe("набор аватаров", () => {
  it("12 штук, без повторов", () => {
    expect(AVATAR_IDS).toHaveLength(12);
    expect(new Set(AVATAR_IDS).size).toBe(12);
  });

  it("порядок и коды те же, что у enum Avatar на бэкенде (иначе сервер ответит INVALID_AVATAR)", () => {
    const source = readFileSync(backendEnum, "utf-8");
    const codes = [...source.matchAll(/^\s*[A-Z_]+\("([a-z]+)"\)[,;]/gm)].map((match) => match[1]);
    expect(codes).toEqual([...AVATAR_IDS]);
  });

  it("у каждого есть картинка и имя на he, ru, uk", () => {
    for (const avatar of AVATARS) {
      expect(avatar.image, avatar.id).toBeTruthy();
      for (const language of ["he", "ru", "uk"] as const) {
        expect(avatar.names[language].trim(), `${avatar.id} ${language}`).not.toBe("");
      }
    }
  });

  it("у каждого есть цвет круга --avatar-<id> в tokens.css", () => {
    const css = readFileSync(tokensCss, "utf-8");
    for (const id of AVATAR_IDS) {
      expect(css, id).toMatch(new RegExp(`--avatar-${id}:\\s*#[0-9a-f]{6};`, "i"));
    }
  });

  it("isAvatarId и findAvatar знают только свои коды", () => {
    expect(isAvatarId("fox")).toBe(true);
    expect(isAvatarId("elephant")).toBe(false);
    expect(isAvatarId(null)).toBe(false);
    expect(findAvatar("owl")?.id).toBe("owl");
    expect(findAvatar("unicorn")).toBeUndefined();
    expect(findAvatar(null)).toBeUndefined();
  });

  it("firstFreeAvatar: первый не занятый в порядке сетки", () => {
    expect(firstFreeAvatar([])).toBe("fox");
    expect(firstFreeAvatar(["fox", "wolf"])).toBe("chipmunk");
    expect(firstFreeAvatar([...AVATAR_IDS])).toBeUndefined();
  });
});
