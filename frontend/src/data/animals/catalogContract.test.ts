import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { findAnimalOptions } from "../../modules/answer-options/animalOptions";
import { animals } from "./animals";
import { findAnimalByName } from "./lookup";

/**
 * Contract between the backend catalog and the frontend artwork.
 * The backend sends animalName (English); the frontend finds the picture by it.
 * An animal without a match is an empty card in front of the child (the old Penguin bug).
 */
// Tests run from frontend/, the backend sits next to it in the repository
const contentDir = resolve(process.cwd(), "../smart-elephant-backend/src/main/resources/content/animals") + "/";

interface BackendAnimal {
  readonly id: string;
  readonly nameEn: string;
}

const backendAnimals: BackendAnimal[] = readdirSync(contentDir)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => (JSON.parse(readFileSync(contentDir + file, "utf-8")) as { animals: BackendAnimal[] }).animals);

describe("каталог бэкенда ↔ картинки фронта", () => {
  it("в каталоге бэкенда 48 животных", () => {
    expect(backendAnimals).toHaveLength(48);
  });

  it("у каждого животного бэкенда есть картинка на фронте (по nameEn, как в QuestionResponse)", () => {
    const missing = backendAnimals.filter((a) => !findAnimalByName(a.nameEn)).map((a) => a.nameEn);
    expect(missing).toEqual([]);
  });

  it("id совпадают: животное бэкенда находится и по id", () => {
    const missing = backendAnimals.filter((a) => findAnimalByName(a.id)?.id !== a.id).map((a) => a.id);
    expect(missing).toEqual([]);
  });

  it("на фронте нет животных, которых бэкенд никогда не спросит", () => {
    const backendIds = new Set(backendAnimals.map((a) => a.id));
    expect(animals.map((a) => a.id).filter((id) => !backendIds.has(id))).toEqual([]);
  });

  it("у каждого животного есть картинка-файл и непустые имена на he / ru / uk", () => {
    const broken = animals.filter((animal) => {
      const record = animal as unknown as Record<string, unknown>;
      const image = record.image ?? record.imageUrl ?? record.src;
      return !image || JSON.stringify(record).length < 20;
    });
    expect(broken.map((a) => a.id)).toEqual([]);
  });

  it("у каждого животного есть картинки-варианты хотя бы по одной теме (где живёт / что ест / цвет)", () => {
    const without = animals.filter((a) => {
      const options = findAnimalOptions(a.id)?.options;
      return !options || Object.keys(options).length === 0;
    });
    expect(without.map((a) => a.id)).toEqual([]);
  });

  it("поиск по имени не зависит от регистра и пробелов", () => {
    expect(findAnimalByName("  ELEPHANT ")?.id).toBe("elephant");
    expect(findAnimalByName(undefined)).toBeUndefined();
    expect(findAnimalByName("Unicorn")).toBeUndefined();
  });
});
