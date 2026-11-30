import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { I18nProvider } from "../../shared/i18n";
import { AvatarsDevPage } from "./AvatarsDevPage";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("AvatarsDevPage", () => {
  it("открывается: все аватары во всех размерах и рабочая сетка выбора", () => {
    const { container } = render(
      <I18nProvider>
        <AvatarsDevPage />
      </I18nProvider>,
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Avatars");
    expect(screen.getAllByRole("radio")).toHaveLength(12);
    // 12 animals + the guest in 3 sizes, plus the states block and the picker
    expect(container.querySelectorAll(".avatar").length).toBeGreaterThan(36);
  });
});
