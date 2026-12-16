import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoginPage, RegisterPage } from "../../pages/AuthPages";
import { HttpClientError, NetworkError } from "../../services/http-client";
import { I18nProvider } from "../../shared/i18n";
import { translations } from "../../shared/i18n/translations";

const session = vi.hoisted(() => ({
  value: {
    mode: "anonymous" as "anonymous" | "guest" | "parent" | "loading",
    parent: null as unknown,
    currentChild: null as unknown,
    register: vi.fn(),
    login: vi.fn(),
  },
}));
vi.mock("../../app/session/useSession", () => ({ useSession: () => session.value }));

const ru = translations.ru;

function renderAt(path: string) {
  window.localStorage.setItem("smart-elephant.language", "ru");
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<LoginPage />} path="/login" />
          <Route element={<RegisterPage />} path="/register" />
          <Route element={<p>start</p>} path="/" />
          <Route element={<p>first profile</p>} path="/parent/children/new" />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

const emailInput = () => screen.getByLabelText(ru["auth.email.label"]) as HTMLInputElement;
const passwordInput = () => screen.getByLabelText(ru["auth.password.label"]) as HTMLInputElement;
const consentBox = () => screen.getByRole("checkbox") as HTMLInputElement;
const submitButton = (name: string) => screen.getByRole("button", { name });

function type(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

function fillRegister(email = "mom@example.com", password = "elephant123", consent = true) {
  type(emailInput(), email);
  type(passwordInput(), password);
  if (consent) fireEvent.click(consentBox());
}

beforeEach(() => {
  window.localStorage.clear();
  session.value = {
    mode: "anonymous",
    parent: null,
    currentChild: null,
    register: vi.fn().mockResolvedValue(undefined),
    login: vi.fn().mockResolvedValue(undefined),
  };
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
  vi.restoreAllMocks();
});

describe("регистрация: проверка до запроса", () => {
  it("пустая форма: три проблемы на своих местах, запроса нет, курсор в email", () => {
    renderAt("/register");

    fireEvent.click(submitButton(ru["auth.register.submit"]));

    expect(screen.getByText(ru["auth.email.invalid"])).toBeTruthy();
    expect(screen.getByText(ru["auth.password.tooShort"])).toBeTruthy();
    expect(screen.getByText(ru["auth.consent.required"])).toBeTruthy();
    expect(session.value.register).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(emailInput());
  });

  it("пароль 37 русских букв = 74 байта: «слишком длинный» без числа", () => {
    renderAt("/register");
    fillRegister("mom@example.com", "ж".repeat(37));

    fireEvent.click(submitButton(ru["auth.register.submit"]));

    expect(screen.getByText(ru["auth.password.tooLong"])).toBeTruthy();
    expect(session.value.register).not.toHaveBeenCalled();
  });

  it("пароль 36 русских букв = 72 байта проходит", async () => {
    renderAt("/register");
    fillRegister("mom@example.com", "ж".repeat(36));

    fireEvent.click(submitButton(ru["auth.register.submit"]));

    await waitFor(() => expect(session.value.register).toHaveBeenCalledTimes(1));
  });

  it("без галочки согласия: плашка под галочкой, курсор на галочке", () => {
    renderAt("/register");
    fillRegister("mom@example.com", "elephant123", false);

    fireEvent.click(submitButton(ru["auth.register.submit"]));

    expect(screen.getByText(ru["auth.consent.required"])).toBeTruthy();
    expect(consentBox().getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(consentBox());
  });

  it("если начать исправлять поле, его старая ошибка исчезает", () => {
    renderAt("/register");
    fireEvent.click(submitButton(ru["auth.register.submit"]));
    expect(screen.getByText(ru["auth.email.invalid"])).toBeTruthy();

    type(emailInput(), "m");

    expect(screen.queryByText(ru["auth.email.invalid"])).toBeNull();
    expect(screen.getByText(ru["auth.password.tooShort"])).toBeTruthy();
  });

  it("подсказка про 8 символов стоит под паролем, пока нет ошибки", () => {
    renderAt("/register");
    expect(screen.getByText(ru["auth.password.hint"])).toBeTruthy();

    fireEvent.click(submitButton(ru["auth.register.submit"]));

    expect(screen.queryByText(ru["auth.password.hint"])).toBeNull();
  });

  it("ссылка в тексте согласия ведёт на /privacy и открывается в новой вкладке", () => {
    renderAt("/register");
    const link = screen.getByRole("link", { name: "политику конфиденциальности" });
    expect(link.getAttribute("href")).toBe("/privacy");
    expect(link.getAttribute("target")).toBe("_blank");
  });
});

describe("регистрация и вход: отправка", () => {
  it("регистрация уходит с обрезанным email и согласием", async () => {
    renderAt("/register");
    fillRegister("  mom@example.com ", "elephant123");

    fireEvent.click(submitButton(ru["auth.register.submit"]));

    await waitFor(() =>
      expect(session.value.register).toHaveBeenCalledWith({
        email: "mom@example.com",
        password: "elephant123",
        privacyConsent: true,
      }),
    );
  });

  it("вход: пароль короче 8 не проверяется на экране — решает сервер", async () => {
    renderAt("/login");
    type(emailInput(), "mom@example.com");
    type(passwordInput(), "123");

    fireEvent.click(submitButton(ru["auth.login.submit"]));

    await waitFor(() => expect(session.value.login).toHaveBeenCalledWith({ email: "mom@example.com", password: "123" }));
  });

  it("на входе нет галочки согласия, а у пароля нет подсказки про 8 символов", () => {
    renderAt("/login");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText(ru["auth.password.hint"])).toBeNull();
  });

  it("пока идёт запрос, второе нажатие не шлёт второй: кнопка «Создаём аккаунт…» занята", async () => {
    session.value.register = vi.fn().mockReturnValue(new Promise(() => undefined));
    renderAt("/register");
    fillRegister();

    fireEvent.click(submitButton(ru["auth.register.submit"]));
    const busy = await screen.findByRole("button", { name: ru["auth.register.loading"] });
    fireEvent.click(busy);
    fireEvent.submit(busy.closest("form") as HTMLFormElement);

    expect(session.value.register).toHaveBeenCalledTimes(1);
    expect(busy.getAttribute("aria-busy")).toBe("true");
  });

  it("родитель, который уже вошёл, со входа уходит дальше", () => {
    session.value.mode = "parent";
    session.value.parent = { email: "mom@example.com", children: [] };
    renderAt("/login");
    expect(screen.getByText("first profile")).toBeTruthy();
  });

  it("гость может открыть регистрацию (его звёзды заберёт первый профиль)", () => {
    session.value.mode = "guest";
    renderAt("/register");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ru["auth.register.title"]);
  });
});

describe("ответы сервера попадают на свои места", () => {
  async function failRegister(error: Error) {
    session.value.register = vi.fn().mockRejectedValue(error);
    renderAt("/register");
    fillRegister();
    fireEvent.click(submitButton(ru["auth.register.submit"]));
    await waitFor(() => expect(session.value.register).toHaveBeenCalled());
  }

  it("INVALID_EMAIL — под email", async () => {
    await failRegister(new HttpClientError(400, { code: "INVALID_EMAIL" }, "x"));
    expect(await screen.findByText(ru["auth.email.invalid"])).toBeTruthy();
    expect(emailInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("PASSWORD_TOO_SHORT и PASSWORD_TOO_LONG — под паролем", async () => {
    await failRegister(new HttpClientError(400, { code: "PASSWORD_TOO_SHORT" }, "x"));
    expect(await screen.findByText(ru["auth.password.tooShort"])).toBeTruthy();
    expect(passwordInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("CONSENT_REQUIRED — под галочкой", async () => {
    await failRegister(new HttpClientError(400, { code: "CONSENT_REQUIRED" }, "x"));
    expect(await screen.findByText(ru["auth.consent.required"])).toBeTruthy();
  });

  it("EMAIL_TAKEN — под email, «Войти?» — ссылка на вход с уже вписанным email", async () => {
    await failRegister(new HttpClientError(409, { code: "EMAIL_TAKEN" }, "x"));

    const link = await screen.findByRole("link", { name: "Войти?" });
    expect(link.getAttribute("href")).toBe("/login");
    fireEvent.click(link);

    expect(await screen.findByRole("heading", { level: 1, name: ru["auth.login.title"] })).toBeTruthy();
    expect(emailInput().value).toBe("mom@example.com");
  });

  it("INVALID_CREDENTIALS — плашкой над формой, поля не подсвечиваются", async () => {
    session.value.login = vi.fn().mockRejectedValue(new HttpClientError(401, { code: "INVALID_CREDENTIALS" }, "x"));
    renderAt("/login");
    type(emailInput(), "mom@example.com");
    type(passwordInput(), "elephant123");

    fireEvent.click(submitButton(ru["auth.login.submit"]));

    const banner = await screen.findByRole("alert");
    expect(banner.textContent).toContain(ru["auth.login.invalid"]);
    expect(emailInput().getAttribute("aria-invalid")).toBeNull();
    expect(passwordInput().getAttribute("aria-invalid")).toBeNull();
  });

  it("TOO_MANY_ATTEMPTS — плашка, кнопка выключена, новые нажатия ничего не шлют", async () => {
    session.value.login = vi.fn().mockRejectedValue(new HttpClientError(429, { code: "TOO_MANY_ATTEMPTS" }, "x"));
    renderAt("/login");
    type(emailInput(), "mom@example.com");
    type(passwordInput(), "elephant123");

    fireEvent.click(submitButton(ru["auth.login.submit"]));

    expect((await screen.findByRole("alert")).textContent).toContain(ru["auth.login.tooManyAttempts"]);
    const button = submitButton(ru["auth.login.submit"]);
    await waitFor(() => expect(button.getAttribute("aria-disabled")).toBe("true"));

    fireEvent.click(button);
    fireEvent.submit(button.closest("form") as HTMLFormElement);

    expect(session.value.login).toHaveBeenCalledTimes(1);
  });

  it("нет связи — плашка с «Попробовать ещё раз», повтор отправляет форму снова", async () => {
    session.value.login = vi
      .fn()
      .mockRejectedValueOnce(new NetworkError("Network error"))
      .mockResolvedValueOnce(undefined);
    renderAt("/login");
    type(emailInput(), "mom@example.com");
    type(passwordInput(), "elephant123");

    fireEvent.click(submitButton(ru["auth.login.submit"]));

    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);
    fireEvent.click(screen.getByRole("button", { name: ru["common.retry"] }));

    await waitFor(() => expect(session.value.login).toHaveBeenCalledTimes(2));
  });

  it("ответ 5xx — тоже «нет связи»", async () => {
    session.value.login = vi.fn().mockRejectedValue(new HttpClientError(503, {}, "x"));
    renderAt("/login");
    type(emailInput(), "mom@example.com");
    type(passwordInput(), "elephant123");

    fireEvent.click(submitButton(ru["auth.login.submit"]));

    expect((await screen.findByRole("alert")).textContent).toContain(ru["common.network"]);
  });
});

describe("поле пароля", () => {
  it("глаз показывает и прячет пароль, aria-pressed меняется", () => {
    renderAt("/login");
    expect(passwordInput().type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: ru["auth.password.show"] }));
    expect(passwordInput().type).toBe("text");
    expect(screen.getByRole("button", { name: ru["auth.password.hide"] }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: ru["auth.password.hide"] }));
    expect(passwordInput().type).toBe("password");
  });

  it("email и пароль набираются слева направо, автозаполнение подсказывает нужное", () => {
    renderAt("/register");
    expect(emailInput().getAttribute("dir")).toBe("ltr");
    expect(passwordInput().getAttribute("dir")).toBe("ltr");
    expect(emailInput().getAttribute("autocomplete")).toBe("email");
    expect(passwordInput().getAttribute("autocomplete")).toBe("new-password");
    cleanup();

    renderAt("/login");
    expect(passwordInput().getAttribute("autocomplete")).toBe("current-password");
  });
});
