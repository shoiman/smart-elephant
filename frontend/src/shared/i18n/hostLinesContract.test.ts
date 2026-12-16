import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { translations } from "./translations";

/**
 * The backend voices only the lines that are in host_lines.json (so the public endpoint cannot be used to
 * spend the speech quota on any text). A line the frontend says aloud must be there word for word, or the
 * browser voice speaks instead (Chrome has no Hebrew voice).
 */
const hostLines = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "../smart-elephant-backend/src/main/resources/content/host_lines.json"),
    "utf-8",
  ),
) as { lines: Record<"he" | "ru" | "uk", string[]> };

const SPOKEN_KEYS = ["voice.whoPlays", "who.empty.voice"] as const;

describe("реплики, которые озвучивает экран «Кто играет?»", () => {
  for (const language of ["he", "ru", "uk"] as const) {
    for (const key of SPOKEN_KEYS) {
      it(`${language}: «${key}» есть в host_lines.json дословно`, () => {
        expect(hostLines.lines[language]).toContain(translations[language][key]);
      });
    }
  }
});
