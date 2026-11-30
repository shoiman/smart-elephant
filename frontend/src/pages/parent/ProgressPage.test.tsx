import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child, ProgressResponse } from "../../services/api-types";
import ProgressService from "../../services/progressService";
import { I18nProvider } from "../../shared/i18n";
import { ProgressPage } from "./ProgressPage";

const session = vi.hoisted(() => ({
  value: { parent: null as { email: string; children: unknown[] } | null, currentChild: null as unknown },
}));
vi.mock("../../app/session/useSession", () => ({
  useSession: () => session.value,
  useCurrentChild: () => session.value.currentChild,
}));
vi.mock("../../services/progressService", () => ({ default: { getProgress: vi.fn() } }));

const getProgress = vi.mocked(ProgressService.getProgress);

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

function setFamily(...kids: Child[]) {
  session.value = { parent: { email: "mom@example.com", children: kids }, currentChild: kids[0] };
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("smart-elephant.language", "ru");
  // No games yet: the page shows its "empty" state, which is enough to see whose progress was asked for
  getProgress.mockReset().mockResolvedValue({ games: 0, lastGameAt: null } as unknown as ProgressResponse);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.restoreAllMocks();
});

describe("ProgressPage: чей прогресс", () => {
  it("сначала — ребёнок, который играет сейчас", async () => {
    setFamily(kid(1, "Маша", "fox"), kid(2, "Петя", "wolf"));
    render(<I18nProvider><ProgressPage /></I18nProvider>);

    await waitFor(() => expect(getProgress).toHaveBeenCalledWith(1, "week"));
  });

  it("у семьи из нескольких детей есть переключатель; выбор другого грузит его прогресс", async () => {
    setFamily(kid(1, "Маша", "fox"), kid(2, "Петя", "wolf"));
    render(<I18nProvider><ProgressPage /></I18nProvider>);
    await waitFor(() => expect(getProgress).toHaveBeenCalledTimes(1));

    expect(screen.getByRole("button", { name: "Маша — Лисичка" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Петя — Волчонок" }));

    await waitFor(() => expect(getProgress).toHaveBeenLastCalledWith(2, "week"));
    expect(screen.getByRole("button", { name: "Петя — Волчонок" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("у семьи из одного ребёнка переключателя нет", async () => {
    setFamily(kid(1, "Маша", "fox"));
    render(<I18nProvider><ProgressPage /></I18nProvider>);
    await waitFor(() => expect(getProgress).toHaveBeenCalled());
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("гость (без семьи) видит свой прогресс, без переключателя", async () => {
    session.value = { parent: null, currentChild: kid(9, "", "fox") };
    render(<I18nProvider><ProgressPage /></I18nProvider>);
    await waitFor(() => expect(getProgress).toHaveBeenCalledWith(9, "week"));
    expect(screen.queryByRole("group")).toBeNull();
  });
});
