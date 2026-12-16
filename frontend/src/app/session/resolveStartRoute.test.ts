import { describe, expect, it } from "vitest";

import type { Child, Me } from "../../services/api-types";
import { resolveStartRoute } from "./resolveStartRoute";

function child(id: number): Child {
  return {
    id,
    name: `Kid ${id}`,
    avatar: "fox",
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: "2026-11-27T10:00:00",
    stars: 0,
  };
}

function family(...ids: number[]): Me {
  return { email: "mom@example.com", children: ids.map(child) };
}

describe("resolveStartRoute", () => {
  it("анонимный посетитель — на приветствие", () => {
    expect(resolveStartRoute({ mode: "anonymous", parent: null, currentChild: null })).toBe("/welcome");
  });

  it("гость — сразу в игру", () => {
    expect(resolveStartRoute({ mode: "guest", parent: null, currentChild: child(1) })).toBe("/");
  });

  it("родитель без детей — создавать первый профиль", () => {
    expect(resolveStartRoute({ mode: "parent", parent: family(), currentChild: null })).toBe("/parent/children/new");
  });

  it("родитель с одним ребёнком (он выбран сам) — сразу в игру", () => {
    const parent = family(5);
    expect(resolveStartRoute({ mode: "parent", parent, currentChild: parent.children[0] })).toBe("/");
  });

  it("родитель с несколькими детьми и выбором — в игру", () => {
    const parent = family(5, 6);
    expect(resolveStartRoute({ mode: "parent", parent, currentChild: parent.children[1] })).toBe("/");
  });

  it("родитель с несколькими детьми без выбора — «Кто играет?»", () => {
    expect(resolveStartRoute({ mode: "parent", parent: family(5, 6), currentChild: null })).toBe("/who");
  });
});
