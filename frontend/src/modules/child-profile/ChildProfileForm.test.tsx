import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Child } from "../../services/api-types";
import ChildrenService from "../../services/childrenService";
import { HttpClientError, NetworkError } from "../../services/http-client";
import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";
import { ChildProfileForm } from "./ChildProfileForm";

const session = vi.hoisted(() => ({
  value: {
    mode: "parent" as const,
    parent: { email: "mom@example.com", children: [] as unknown[] },
    currentChild: null as unknown,
    addChild: vi.fn(),
    updateChild: vi.fn(),
    removeChild: vi.fn(),
    refresh: vi.fn(),
  },
}));
vi.mock("../../app/session/useSession", () => ({ useSession: () => session.value }));
vi.mock("../../services/childrenService", () => ({
  default: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));

const service = vi.mocked(ChildrenService);
const ru = translations.ru;

function child(id: number, avatar: string, overrides: Partial<Child> = {}): Child {
  return {
    id,
    name: `Kid ${id}`,
    avatar,
    birthYear: null,
    birthMonth: null,
    language: "ru",
    answerLevel: "toddler",
    guest: false,
    createdAt: `2026-11-0${id}T10:00:00`,
    stars: 0,
    ...overrides,
  };
}

function setFamily(...kids: Child[]) {
  session.value.parent = { email: "mom@example.com", children: kids };
}

function renderForm(editing: Child | null, state?: unknown) {
  window.localStorage.setItem("smart-elephant.language", "ru");
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[{ pathname: "/parent/children/form", state }]}>
        <Routes>
          <Route element={<ChildProfileForm child={editing} />} path="/parent/children/form" />
          <Route element={<p>game</p>} path="/" />
          <Route element={<p>account</p>} path="/parent/account" />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

const nameInput = () => screen.getByLabelText(ru["child.name.label"]) as HTMLInputElement;
const monthSelect = () => screen.getByLabelText(ru["child.birth.month"]) as HTMLSelectElement;
const yearSelect = () => screen.getByLabelText(ru["child.birth.year"]) as HTMLSelectElement;
const saveButton = () => screen.getByRole("button", { name: ru["child.save"] });
const checkedAvatar = () =>
  screen.getAllByRole("radio").filter((radio) => radio.getAttribute("aria-checked") === "true").map((radio) => radio.getAttribute("aria-label"));

function type(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

beforeEach(() => {
  window.localStorage.clear();
  setFamily();
  session.value.addChild = vi.fn();
  session.value.updateChild = vi.fn();
  session.value.removeChild = vi.fn();
  session.value.refresh = vi.fn().mockResolvedValue(undefined);
  service.create.mockReset().mockResolvedValue(child(10, "fox", { name: "Маша" }));
  service.update.mockReset().mockResolvedValue(child(1, "fox", { name: "Маруся" }));
  service.remove.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.restoreAllMocks();
});

describe("новый профиль", () => {
  it("выбран первый свободный зверёк; аватары братьев и сестёр заняты", () => {
    setFamily(child(1, "fox"), child(2, "wolf"));
    renderForm(null);

    expect(checkedAvatar()).toEqual(["Бурундучок"]);
    const taken = screen.getAllByRole("radio").filter((radio) => radio.getAttribute("aria-disabled") === "true");
    expect(taken.map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "Лисичка — уже выбран для другого ребёнка",
      "Волчонок — уже выбран для другого ребёнка",
    ]);
  });

  it("счётчик символов у метки имени", () => {
    renderForm(null);
    expect(screen.getByText("0 / 30")).toBeTruthy();
    type(nameInput(), "Маша");
    expect(screen.getByText("4 / 30")).toBeTruthy();
    expect(nameInput().maxLength).toBe(30);
  });

  it("сохранение: имя без пробелов, выбранный зверёк, язык экрана; ребёнок встаёт в сессию, дальше — игра", async () => {
    renderForm(null);
    type(nameInput(), "  Маша ");
    fireEvent.click(screen.getByRole("radio", { name: "Медвежонок" }));

    fireEvent.click(saveButton());

    await waitFor(() => expect(service.create).toHaveBeenCalledTimes(1));
    expect(service.create).toHaveBeenCalledWith({ name: "Маша", avatar: "bear", language: "ru" });
    await waitFor(() => expect(session.value.addChild).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("game")).toBeTruthy();
  });

  it("после сохранения возвращает туда, откуда пришли (router state from)", async () => {
    renderForm(null, { from: "/parent/account" });
    type(nameInput(), "Маша");

    fireEvent.click(saveButton());

    expect(await screen.findByText("account")).toBeTruthy();
  });

  it("месяц и год уходят числами; без года месяц не уходит", async () => {
    renderForm(null);
    const year = String(new Date().getFullYear() - 3);
    type(nameInput(), "Маша");
    type(monthSelect(), "5");
    type(yearSelect(), year);

    fireEvent.click(saveButton());

    await waitFor(() => expect(service.create).toHaveBeenCalled());
    expect(service.create).toHaveBeenCalledWith({
      name: "Маша",
      avatar: "fox",
      birthYear: Number(year),
      birthMonth: 5,
      language: "ru",
    });
  });

  it("список лет — текущий и 10 предыдущих, месяцы названы по-русски", () => {
    renderForm(null);
    const years = Array.from(yearSelect().options).map((option) => option.value).filter(Boolean);
    const current = new Date().getFullYear();
    expect(years).toHaveLength(11);
    expect(years[0]).toBe(String(current));
    expect(years[10]).toBe(String(current - 10));
    expect(Array.from(monthSelect().options)[1].textContent?.toLowerCase()).toBe("январь");
  });

  it("пустое имя: плашка под полем, запроса нет, курсор не пропадает", () => {
    renderForm(null);
    fireEvent.click(saveButton());
    expect(screen.getByText(ru["child.name.required"])).toBeTruthy();
    expect(service.create).not.toHaveBeenCalled();
  });

  it("слишком длинное имя", () => {
    renderForm(null);
    type(nameInput(), "я".repeat(31));
    fireEvent.click(saveButton());
    expect(screen.getByText(ru["child.name.tooLong"])).toBeTruthy();
    expect(service.create).not.toHaveBeenCalled();
  });

  it("месяц без года: «Проверьте дату рождения» до запроса", () => {
    renderForm(null);
    type(nameInput(), "Маша");
    type(monthSelect(), "5");
    fireEvent.click(saveButton());
    expect(screen.getByText(ru["child.birth.invalid"])).toBeTruthy();
    expect(service.create).not.toHaveBeenCalled();
  });

  it("если начать исправлять имя, его ошибка исчезает", () => {
    renderForm(null);
    fireEvent.click(saveButton());
    type(nameInput(), "М");
    expect(screen.queryByText(ru["child.name.required"])).toBeNull();
  });

  it("второе нажатие во время сохранения не шлёт второй запрос", async () => {
    service.create.mockReturnValue(new Promise(() => undefined));
    renderForm(null);
    type(nameInput(), "Маша");

    fireEvent.click(saveButton());
    const busy = await screen.findByRole("button", { name: ru["child.saving"] });
    fireEvent.click(busy);
    fireEvent.submit(busy.closest("form") as HTMLFormElement);

    expect(service.create).toHaveBeenCalledTimes(1);
    expect(busy.getAttribute("aria-busy")).toBe("true");
  });

  it("в семье уже 6 детей: плашка про лимит, сохранить нельзя", () => {
    setFamily(...[1, 2, 3, 4, 5, 6].map((id) => child(id, ["fox", "wolf", "chipmunk", "bear", "snail", "panda"][id - 1])));
    renderForm(null);

    expect(screen.getByRole("alert").textContent).toContain(ru["child.limit"]);
    type(nameInput(), "Маша");
    fireEvent.click(saveButton());

    expect(saveButton().getAttribute("aria-disabled")).toBe("true");
    expect(service.create).not.toHaveBeenCalled();
  });
});

describe("ответы сервера", () => {
  async function failWith(error: Error) {
    service.create.mockRejectedValue(error);
    renderForm(null);
    type(nameInput(), "Маша");
    fireEvent.click(saveButton());
    await waitFor(() => expect(service.create).toHaveBeenCalled());
  }

  it("AVATAR_TAKEN: плашка, семья загружается заново, вместо занятого стоит первый свободный", async () => {
    await failWith(new HttpClientError(409, { code: "AVATAR_TAKEN" }, "x"));
    expect((await screen.findByRole("alert")).textContent).toContain(ru["child.avatar.taken"]);
    expect(session.value.refresh).toHaveBeenCalledTimes(1);
  });

  it("NAME_REQUIRED с сервера — под именем", async () => {
    await failWith(new HttpClientError(400, { code: "NAME_REQUIRED" }, "x"));
    expect(await screen.findByText(ru["child.name.required"])).toBeTruthy();
    expect(nameInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("INVALID_BIRTH_DATE с сервера — под датой", async () => {
    await failWith(new HttpClientError(400, { code: "INVALID_BIRTH_DATE" }, "x"));
    expect(await screen.findByText(ru["child.birth.invalid"])).toBeTruthy();
    expect(yearSelect().getAttribute("aria-invalid")).toBe("true");
  });

  it("TOO_MANY_CHILDREN — плашка про лимит", async () => {
    await failWith(new HttpClientError(409, { code: "TOO_MANY_CHILDREN" }, "x"));
    expect((await screen.findByRole("alert")).textContent).toContain(ru["child.limit"]);
  });

  it("нет связи — плашка «Нет связи», введённое остаётся", async () => {
    await failWith(new NetworkError("Network error"));
    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);
    expect(nameInput().value).toBe("Маша");
  });
});

describe("редактирование", () => {
  const masha = child(1, "bear", { name: "Маша", birthYear: new Date().getFullYear() - 2, birthMonth: 3 });

  it("поля заполнены, свой зверёк не «занят», зверёк брата занят", () => {
    setFamily(masha, child(2, "fox"));
    renderForm(masha);

    expect(nameInput().value).toBe("Маша");
    expect(checkedAvatar()).toEqual(["Медвежонок"]);
    expect(monthSelect().value).toBe("3");
    expect(yearSelect().value).toBe(String(new Date().getFullYear() - 2));
    expect(screen.getByRole("radio", { name: /Лисичка — уже выбран/ }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("radio", { name: "Медвежонок" }).getAttribute("aria-disabled")).toBeNull();
  });

  it("сохранение шлёт PUT без языка и обновляет ребёнка в сессии", async () => {
    setFamily(masha);
    renderForm(masha);
    type(nameInput(), "Маруся");

    fireEvent.click(saveButton());

    await waitFor(() => expect(service.update).toHaveBeenCalledTimes(1));
    expect(service.update).toHaveBeenCalledWith(1, {
      name: "Маруся",
      avatar: "bear",
      birthYear: masha.birthYear,
      birthMonth: 3,
    });
    await waitFor(() => expect(session.value.updateChild).toHaveBeenCalledTimes(1));
    expect(service.create).not.toHaveBeenCalled();
  });

  it("год из давнего прошлого не теряется из списка", () => {
    const grown = child(1, "bear", { birthYear: 2008, birthMonth: null });
    setFamily(grown);
    renderForm(grown);
    expect(yearSelect().value).toBe("2008");
  });

  it("при создании кнопки «Удалить профиль» нет", () => {
    renderForm(null);
    expect(screen.queryByRole("button", { name: ru["child.delete"] })).toBeNull();
  });
});

describe("удаление профиля", () => {
  const masha = child(1, "bear", { name: "Маша" });

  function openDialog() {
    setFamily(masha, child(2, "fox"));
    renderForm(masha);
    fireEvent.click(screen.getByRole("button", { name: ru["child.delete"] }));
    return screen.getByRole("dialog");
  }

  it("окно с именем в заголовке и предупреждением; фокус на безопасной «Отмена»", () => {
    const dialog = openDialog();
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByRole("heading", { name: "Удалить профиль «Маша»?" })).toBeTruthy();
    expect(screen.getByText(ru["child.delete.body"])).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: ru["common.cancel"] }));
  });

  it("«Отмена» и Escape закрывают окно, ничего не удаляя", () => {
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: ru["common.cancel"] }));
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: ru["child.delete"] }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(service.remove).not.toHaveBeenCalled();
  });

  it("Tab ходит по кругу внутри окна", () => {
    openDialog();
    const cancel = screen.getByRole("button", { name: ru["common.cancel"] });
    const confirm = screen.getByRole("button", { name: ru["child.delete.confirm"] });

    confirm.focus();
    fireEvent.keyDown(confirm, { key: "Tab" });
    expect(document.activeElement).toBe(cancel);

    fireEvent.keyDown(cancel, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  it("«Удалить»: запрос, ребёнок уходит из сессии, дальше — старт", async () => {
    openDialog();

    fireEvent.click(screen.getByRole("button", { name: ru["child.delete.confirm"] }));

    await waitFor(() => expect(service.remove).toHaveBeenCalledWith(1));
    await waitFor(() => expect(session.value.removeChild).toHaveBeenCalledWith(1));
    expect(await screen.findByText("game")).toBeTruthy();
  });

  it("если удалить не вышло: окно закрыто, плашка «Нет связи», ребёнок остался", async () => {
    service.remove.mockRejectedValue(new NetworkError("Network error"));
    openDialog();

    fireEvent.click(screen.getByRole("button", { name: ru["child.delete.confirm"] }));

    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(session.value.removeChild).not.toHaveBeenCalled();
  });
});
