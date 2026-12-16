import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StarsResponse } from "../services/api-types";
import { StarsService } from "../services/starsService";
import { I18nProvider } from "../shared/i18n";
import { translations } from "../shared/i18n/translations";
import { PageHeaderContext } from "../shared/layout/PageHeaderContext";
import { StarsPage } from "./StarsPage";

const session = vi.hoisted(() => ({
  value: { mode: "guest" as "guest" | "parent", currentChild: { id: 3 } as unknown },
}));
vi.mock("../app/session/useSession", () => ({
  useSession: () => session.value,
  useCurrentChild: () => session.value.currentChild,
}));
vi.mock("../modules/stars/useHostVoice", () => ({ useHostVoice: () => ({ say: vi.fn() }) }));
vi.mock("../services/starsService", () => ({ StarsService: { getStars: vi.fn() } }));

const getStars = vi.mocked(StarsService.getStars);
const ru = translations.ru;

const NO_STARS: StarsResponse = { todayStars: 0, stickers: [], next: [{ animalId: 1, animalName: "Elephant" }] };
const ONE_STAR: StarsResponse = {
  todayStars: 1,
  stickers: [{ animalId: 1, animalName: "Elephant", earnedAt: "2026-11-30T10:00:00", isNew: true }],
  next: [{ animalId: 2, animalName: "Lion" }],
};

function renderStars() {
  window.localStorage.setItem("smart-elephant.language", "ru");
  return render(
    <I18nProvider>
      <MemoryRouter>
        <PageHeaderContext.Provider value={{ config: {}, setConfig: vi.fn() }}>
          <StarsPage />
        </PageHeaderContext.Provider>
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  session.value = { mode: "guest", currentChild: { id: 3 } };
  getStars.mockReset();
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("«Мои звёзды»: карточка «Сохраните звёзды»", () => {
  it("гость с хотя бы одной звездой видит карточку", async () => {
    getStars.mockResolvedValue(ONE_STAR);
    renderStars();
    expect(await screen.findByText(ru["guest.card.text"])).toBeTruthy();
  });

  it("гость без звёзд карточку не видит", async () => {
    getStars.mockResolvedValue(NO_STARS);
    renderStars();
    await waitFor(() => expect(getStars).toHaveBeenCalledWith(3));
    await screen.findByText(ru["stars.playMore"]);
    expect(screen.queryByText(ru["guest.card.text"])).toBeNull();
  });

  it("родителю карточка не нужна", async () => {
    session.value = { mode: "parent", currentChild: { id: 3 } };
    getStars.mockResolvedValue(ONE_STAR);
    renderStars();
    await screen.findByText(ru["stars.playMore"]);
    expect(screen.queryByText(ru["guest.card.text"])).toBeNull();
  });

  it("скрытая в этом визите карточка не показывается", async () => {
    window.sessionStorage.setItem("smart-elephant.guestCardHidden", "1");
    getStars.mockResolvedValue(ONE_STAR);
    renderStars();
    await screen.findByText(ru["stars.playMore"]);
    expect(screen.queryByText(ru["guest.card.text"])).toBeNull();
  });

  it("сам экран «Мои звёзды» не переделан: альбом и «Играть ещё» на месте", async () => {
    getStars.mockResolvedValue(ONE_STAR);
    renderStars();
    expect(await screen.findByText(ru["stars.album"])).toBeTruthy();
    expect(screen.getByRole("link", { name: ru["stars.playMore"] })).toBeTruthy();
  });
});
