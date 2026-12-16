import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FormEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PrimaryButton, SecondaryButton } from "./Buttons";

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("PrimaryButton", () => {
  it("обычное нажатие вызывает onClick", () => {
    const onClick = vi.fn();
    render(<PrimaryButton onClick={onClick}>Go</PrimaryButton>);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("в загрузке: aria-busy, нажатия проглатываются, кнопка остаётся в фокусе-порядке", () => {
    const onClick = vi.fn();
    render(<PrimaryButton loading onClick={onClick}>Go</PrimaryButton>);
    const button = screen.getByRole("button", { name: "Go" });

    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });

  it("выключенная: aria-disabled и нажатия не проходят", () => {
    const onClick = vi.fn();
    render(<PrimaryButton disabled onClick={onClick}>Go</PrimaryButton>);
    const button = screen.getByRole("button", { name: "Go" });

    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  it("выключенная кнопка отправки не отправляет форму", () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PrimaryButton disabled type="submit">Go</PrimaryButton>
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("включённая кнопка отправки отправляет форму", () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PrimaryButton type="submit">Go</PrimaryButton>
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("SecondaryButton", () => {
  it("с to — ссылка на маршрут", () => {
    render(
      <MemoryRouter>
        <SecondaryButton to="/register">Register</SecondaryButton>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Register" }).getAttribute("href")).toBe("/register");
  });

  it("без to — обычная кнопка", () => {
    const onClick = vi.fn();
    render(<SecondaryButton onClick={onClick}>Cancel</SecondaryButton>);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
