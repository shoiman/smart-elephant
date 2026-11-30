import type { Language } from "../../shared/i18n";
import bearImage from "../../assets/avatars/avatar-bear.webp";
import camelImage from "../../assets/avatars/avatar-camel.webp";
import chipmunkImage from "../../assets/avatars/avatar-chipmunk.webp";
import cockatooImage from "../../assets/avatars/avatar-cockatoo.webp";
import foxImage from "../../assets/avatars/avatar-fox.webp";
import hedgehogImage from "../../assets/avatars/avatar-hedgehog.webp";
import monkeyImage from "../../assets/avatars/avatar-monkey.webp";
import owlImage from "../../assets/avatars/avatar-owl.webp";
import pandaImage from "../../assets/avatars/avatar-panda.webp";
import rhinoImage from "../../assets/avatars/avatar-rhino.webp";
import snailImage from "../../assets/avatars/avatar-snail.webp";
import wolfImage from "../../assets/avatars/avatar-wolf.webp";

/**
 * The 12 avatars of the child profile: an animal portrait on a circle of its own colour
 * (the colour is the CSS token --avatar-<id>, not stored here).
 * The order is the order in the picker grid and the order of the Avatar enum on the backend.
 */
export const AVATAR_IDS = [
  "fox", "wolf", "chipmunk", "bear", "snail", "panda",
  "cockatoo", "rhino", "camel", "monkey", "hedgehog", "owl",
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export interface AvatarDef {
  readonly id: AvatarId;
  readonly image: string;
  /** Name of the animal, as the screen reader says it (the Hebrew names are to be checked by a native speaker) */
  readonly names: Readonly<Record<Language, string>>;
}

const AVATAR_LIST: readonly AvatarDef[] = [
  { id: "fox", image: foxImage, names: { he: "שועל", ru: "Лисичка", uk: "Лисичка" } },
  { id: "wolf", image: wolfImage, names: { he: "זאב", ru: "Волчонок", uk: "Вовченя" } },
  { id: "chipmunk", image: chipmunkImage, names: { he: "סנאי מפוספס", ru: "Бурундучок", uk: "Бурундучок" } },
  { id: "bear", image: bearImage, names: { he: "דובון", ru: "Медвежонок", uk: "Ведмедик" } },
  { id: "snail", image: snailImage, names: { he: "חילזון", ru: "Улитка", uk: "Равлик" } },
  { id: "panda", image: pandaImage, names: { he: "פנדה", ru: "Панда", uk: "Панда" } },
  { id: "cockatoo", image: cockatooImage, names: { he: "קקדו", ru: "Какаду", uk: "Какаду" } },
  { id: "rhino", image: rhinoImage, names: { he: "קרנף", ru: "Носорожек", uk: "Носоріжок" } },
  { id: "camel", image: camelImage, names: { he: "גמל", ru: "Верблюжонок", uk: "Верблюденя" } },
  { id: "monkey", image: monkeyImage, names: { he: "קוף", ru: "Обезьянка", uk: "Мавпочка" } },
  { id: "hedgehog", image: hedgehogImage, names: { he: "קיפוד", ru: "Ёжик", uk: "Їжачок" } },
  { id: "owl", image: owlImage, names: { he: "ינשוף", ru: "Совёнок", uk: "Совеня" } },
];

/** The avatars in picker order */
export const AVATARS: readonly AvatarDef[] = AVATAR_LIST;

const AVATARS_BY_ID: ReadonlyMap<string, AvatarDef> = new Map(AVATAR_LIST.map((avatar) => [avatar.id, avatar]));

export function isAvatarId(value: string | null | undefined): value is AvatarId {
  return value != null && AVATARS_BY_ID.has(value);
}

/** Undefined for null or an id this version does not know (e.g. added later on the server) */
export function findAvatar(id: string | null | undefined): AvatarDef | undefined {
  return id == null ? undefined : AVATARS_BY_ID.get(id);
}

/** The first avatar nobody in the family has yet: the default choice of a new profile */
export function firstFreeAvatar(takenIds: readonly AvatarId[]): AvatarId | undefined {
  return AVATAR_IDS.find((id) => !takenIds.includes(id));
}
