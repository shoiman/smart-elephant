import { describe, expect, it } from "vitest";
import { toddlerCardState, toddlerMicState, type ToddlerPhase } from "./toddlerCardState";

/** Card 0 is named by the host, the child pressed 1, the last wrong card is 1, the correct one is 2. */
const cards = { spot: 0, press: 1, wrong: 1, correct: 2 };
const ALL_PHASES: ToddlerPhase[] = ["ask", "present", "turn", "press", "almost", "right", "together", "say", "listen", "done"];

describe("toddlerCardState — одно состояние карточки на фазу", () => {
  it.each([
    // phase, card 0, card 1, card 2
    ["ask", "dim", "dim", "dim"],
    ["present", "spot", "dim", "dim"],
    ["turn", "live", "live", "live"],
    ["press", "busy", "press", "busy"],
    ["almost", "busy", "wobble", "busy"],
    ["right", "gone", "gone", "right"],
    ["together", "gone", "gone", "right"],
    ["say", "gone", "gone", "right"],
    ["listen", "gone", "gone", "right"],
    ["done", "gone", "gone", "right"],
  ] as const)("%s → %s / %s / %s", (phase, c0, c1, c2) => {
    expect([0, 1, 2].map((i) => toddlerCardState(phase, i, cards))).toEqual([c0, c1, c2]);
  });

  it("«дышат» (можно нажимать) карточки только в фазе turn", () => {
    for (const phase of ALL_PHASES) {
      const live = [0, 1, 2].some((i) => toddlerCardState(phase, i, cards) === "live");
      expect(live, phase).toBe(phase === "turn");
    }
  });

  it("🧸 после «давай скажем вместе» видна только правильная карточка — ребёнок не видит свою ошибку", () => {
    expect(toddlerCardState("together", cards.wrong, cards)).toBe("gone");
    expect(toddlerCardState("together", cards.correct, cards)).toBe("right");
  });

  it("если ребёнок нажал правильную, она остаётся «right», а не исчезает", () => {
    const pressedCorrect = { ...cards, press: 2 };
    expect(toddlerCardState("right", 2, pressedCorrect)).toBe("right");
  });
});

describe("toddlerMicState — микрофон у малыша только для «теперь скажи»", () => {
  it.each(ALL_PHASES)("%s", (phase) => {
    const expected = phase === "say" ? "rise" : phase === "listen" ? "listening" : "hidden";
    expect(toddlerMicState(phase)).toBe(expected);
  });
});
