import type { AnswerLevel } from "../answer-options/types";

/** How many stars stand for a level: ★ toddler, ★★ middle, ★★★ older (the same stars as the level picker) */
const STARS: Readonly<Record<AnswerLevel, number>> = { toddler: 1, middle: 2, older: 3 };

export function levelStars(level: AnswerLevel): string {
  return "★".repeat(STARS[level]);
}
