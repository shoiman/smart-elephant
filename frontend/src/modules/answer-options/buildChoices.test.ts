import { afterEach, describe, expect, it, vi } from "vitest";
import { animals } from "../../data/animals/animals";
import { findAnimalOptions } from "./animalOptions";
import { buildChoices, shouldShowChoices, toOptionTopic } from "./buildChoices";
import { buildNameChoices, buildQuestionChoices } from "./nameChoices";
import type { AnswerLevel, AnimalOptions, Choice, OptionTopic } from "./types";

const LEVELS: AnswerLevel[] = ["toddler", "middle", "older"];
const TOPICS: OptionTopic[] = ["habitat", "food", "color"];

/** Simple seeded random, so a failing case can be reproduced */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function expectOneCorrectNoDuplicates(choices: Choice[]) {
  expect(choices.filter((c) => c.isCorrect)).toHaveLength(1);
  expect(new Set(choices.map((c) => c.id)).size).toBe(choices.length);
}

afterEach(() => vi.restoreAllMocks());

describe("toOptionTopic", () => {
  it("переводит темы бэкенда в темы карточек без учёта регистра", () => {
    expect(toOptionTopic("HABITAT")).toBe("habitat");
    expect(toOptionTopic("diet")).toBe("food");
    expect(toOptionTopic("COLOR")).toBe("color");
  });

  it("у звука, размера и «чем отличается» карточек нет", () => {
    expect(toOptionTopic("SOUND")).toBeUndefined();
    expect(toOptionTopic("SIZE")).toBeUndefined();
    expect(toOptionTopic(undefined)).toBeUndefined();
  });
});

describe("buildChoices на синтетических данных", () => {
  const elephant: AnimalOptions = {
    animal: "elephant",
    options: {
      habitat: { correct: ["savanna"], alsoTrue: ["jungle"], easy: ["sea"], medium: ["arctic", "farm", "house"] },
    },
  };

  it("малыш: 2 карточки (верная + одна неверная)", () => {
    const choices = buildChoices(elephant, "habitat", "toddler");
    expect(choices).toHaveLength(2);
    expectOneCorrectNoDuplicates(choices);
    expect(choices.find((c) => c.isCorrect)?.id).toBe("savanna");
  });

  it.each(["middle", "older"] as const)("%s: 4 карточки", (level) => {
    const choices = buildChoices(elephant, "habitat", level);
    expect(choices).toHaveLength(4);
    expectOneCorrectNoDuplicates(choices);
  });

  it("правильная карточка бывает на любом месте (не всегда первая)", () => {
    const positions = new Set<number>();
    for (const r of [0, 0.3, 0.6, 0.99]) {
      vi.spyOn(Math, "random").mockReturnValue(r);
      positions.add(buildChoices(elephant, "habitat", "middle").findIndex((c) => c.isCorrect));
      vi.restoreAllMocks();
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it("нет данных по теме — карточек нет, игра идёт голосом", () => {
    expect(buildChoices(elephant, "food", "toddler")).toEqual([]);
    expect(buildChoices(undefined, "habitat", "toddler")).toEqual([]);
    expect(buildChoices(elephant, undefined, "toddler")).toEqual([]);
  });

  it("нет неверных вариантов — не показываем одну-единственную карточку", () => {
    const onlyCorrect: AnimalOptions = {
      animal: "x",
      options: { color: { correct: ["gray"], alsoTrue: [], easy: [], medium: [] } },
    };
    expect(buildChoices(onlyCorrect, "color", "toddler")).toEqual([]);
  });
});

describe("shouldShowChoices", () => {
  it("старший видит карточки только после первой ошибки", () => {
    expect(shouldShowChoices("older", 0)).toBe(false);
    expect(shouldShowChoices("older", 1)).toBe(true);
  });

  it("малыш и средний видят карточки сразу", () => {
    expect(shouldShowChoices("toddler", 0)).toBe(true);
    expect(shouldShowChoices("middle", 0)).toBe(true);
  });
});

describe("реальные данные: все животные × темы × уровни", () => {
  for (const animal of animals) {
    const options = findAnimalOptions(animal.id);
    for (const topic of TOPICS) {
      const topicOptions = options?.options[topic];
      if (!topicOptions) continue;
      for (const level of LEVELS) {
        it(`${animal.id} / ${topic} / ${level}: одна верная, без повторов, нужное число карточек`, () => {
          const choices = buildChoices(options, topic, level);
          if (choices.length === 0) return; // no wrong options: voice only, checked separately
          expectOneCorrectNoDuplicates(choices);
          expect(choices.length).toBeLessThanOrEqual(level === "toddler" ? 2 : 4);
          // 🧸 A true answer is never offered as a wrong card
          const trueIds = new Set<string>([...topicOptions.correct, ...topicOptions.alsoTrue]);
          for (const wrong of choices.filter((c) => !c.isCorrect)) {
            expect(trueIds.has(wrong.id), `${wrong.id} тоже верный ответ`).toBe(false);
          }
        });
      }
    }
  }

  it("у малыша всегда ровно 2 карточки, когда тема есть", () => {
    const broken: string[] = [];
    for (const animal of animals) {
      const options = findAnimalOptions(animal.id);
      for (const topic of TOPICS) {
        if (!options?.options[topic]) continue;
        if (buildChoices(options, topic, "toddler").length !== 2) broken.push(`${animal.id}.${topic}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("у среднего уровня всегда ровно 4 карточки, когда тема есть", () => {
    const broken: string[] = [];
    for (const animal of animals) {
      const options = findAnimalOptions(animal.id);
      for (const topic of TOPICS) {
        if (!options?.options[topic]) continue;
        if (buildChoices(options, topic, "middle").length !== 4) broken.push(`${animal.id}.${topic}`);
      }
    }
    expect(broken).toEqual([]);
  });
});

describe("buildNameChoices — «Кто это?»", () => {
  it.each(LEVELS)("%s: животное есть среди карточек ровно один раз, на каждое из 48", (level) => {
    for (const animal of animals) {
      for (let seed = 1; seed <= 5; seed++) {
        const choices = buildNameChoices(animal.id, level, seeded(seed));
        expect(choices, animal.id).toHaveLength(level === "toddler" ? 2 : 4);
        expectOneCorrectNoDuplicates(choices);
        expect(choices.find((c) => c.isCorrect)?.id).toBe(animal.id);
      }
    }
  });

  it("🧸 похожие животные не стоят рядом: корова ≠ сова ≠ божья коровка, лев ≠ тигр", () => {
    const groups = [
      ["cow", "owl", "ladybug", "butterfly"],
      ["lion", "tiger", "leopard"],
      ["horse", "zebra", "alpaca", "moose"],
      ["whale", "dolphin", "shark", "tuna", "catfish"],
    ];
    for (const animal of animals) {
      for (let seed = 1; seed <= 20; seed++) {
        const ids = buildNameChoices(animal.id, "middle", seeded(seed)).map((c) => c.id);
        for (const group of groups) {
          expect(ids.filter((id) => group.includes(id)).length, `${ids.join(",")}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("неизвестное животное — карточек нет", () => {
    expect(buildNameChoices("unicorn", "toddler")).toEqual([]);
    expect(buildNameChoices(undefined, "toddler")).toEqual([]);
  });

  it("buildQuestionChoices: NAME → карточки животных, SOUND → без карточек", () => {
    expect(buildQuestionChoices("elephant", "NAME", "toddler").every((c) => c.topic === "animal")).toBe(true);
    expect(buildQuestionChoices("elephant", "SOUND", "toddler")).toEqual([]);
  });
});
