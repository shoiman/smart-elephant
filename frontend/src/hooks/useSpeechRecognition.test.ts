import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSpeechRecognition } from "./useSpeechRecognition";

/**
 * A fake browser recognizer: the test "speaks" with say(), stays silent, or fails with error().
 * Timings from the hook: wait for speech 6 s, pause after a word 2 s, after a final phrase 0.3 s, max 8 s.
 */
class FakeRecognition {
  static instances: FakeRecognition[] = [];
  static throwOnStart = false;

  lang = "";
  interimResults = false;
  maxAlternatives = 0;
  continuous = false;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  started = 0;
  aborted = 0;
  private segments: { text: string; isFinal: boolean }[] = [];

  constructor() {
    FakeRecognition.instances.push(this);
  }

  start() {
    if (FakeRecognition.throwOnStart) throw new Error("InvalidStateError");
    this.started++;
  }

  abort() {
    this.aborted++;
  }

  /** Adds an interim (or final) phrase, the way Chrome reports it */
  say(text: string, isFinal = false) {
    const last = this.segments[this.segments.length - 1];
    if (last && !last.isFinal) last.text = text;
    else this.segments.push({ text, isFinal });
    if (last && !last.isFinal) last.isFinal = isFinal;
    const results = this.segments.map((s) => Object.assign([{ transcript: s.text }], { isFinal: s.isFinal }));
    this.onresult?.({ results });
  }

  error(error: string) {
    this.onerror?.({ error });
  }
}

const current = () => FakeRecognition.instances[FakeRecognition.instances.length - 1];

function startListening(language = "ru") {
  const onResult = vi.fn();
  const onError = vi.fn();
  const hook = renderHook(({ lang }) => useSpeechRecognition(lang), { initialProps: { lang: language } });
  act(() => hook.result.current.listen({ onResult, onError }));
  return { hook, onResult, onError };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  FakeRecognition.instances = [];
  FakeRecognition.throwOnStart = false;
  vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("настройка распознавания", () => {
  it.each([["ru", "ru-RU"], ["uk", "uk-UA"], ["he", "he-IL"]])("язык %s → %s, continuous + interim", (language, locale) => {
    startListening(language);
    expect(current().lang).toBe(locale);
    expect(current().continuous).toBe(true);
    expect(current().interimResults).toBe(true);
    expect(current().started).toBe(1);
  });

  it("isListening: true во время слушания, false после ответа", () => {
    const { hook } = startListening();
    expect(hook.result.current.isListening).toBe(true);
    act(() => current().say("слон", true));
    wait(300);
    expect(hook.result.current.isListening).toBe(false);
  });
});

describe("ребёнок отвечает", () => {
  it("3.1 сказал «слон» — через 2 с тишины ответ уходит", () => {
    const { onResult } = startListening();
    act(() => current().say("слон"));
    wait(1999);
    expect(onResult).not.toHaveBeenCalled();
    wait(1);
    expect(onResult).toHaveBeenCalledWith("слон");
  });

  it("браузер отметил фразу законченной — ответ уходит через 0,3 с", () => {
    const { onResult } = startListening();
    act(() => current().say("слон", true));
    wait(300);
    expect(onResult).toHaveBeenCalledWith("слон");
  });

  it("3.7 🧸 пауза 1,5 с посреди ответа не обрывает его: «это… слон»", () => {
    const { onResult } = startListening();
    act(() => current().say("это"));
    wait(1500);
    act(() => current().say("это слон"));
    wait(1999);
    expect(onResult).not.toHaveBeenCalled();
    wait(1);
    expect(onResult).toHaveBeenCalledWith("это слон");
  });

  it("шум повторяет тот же текст — таймер паузы не сбрасывается и ответ не зависает", () => {
    const { onResult } = startListening();
    act(() => current().say("слон"));
    for (let i = 0; i < 10; i++) {
      wait(150);
      act(() => current().say("слон"));
    }
    wait(500);
    expect(onResult).toHaveBeenCalledWith("слон");
  });

  it("3.9 второе нажатие на микрофон сразу отправляет услышанное, без второго распознавания", () => {
    const { hook, onResult } = startListening();
    act(() => current().say("жираф"));
    act(() => hook.result.current.finish());

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith("жираф");
    expect(FakeRecognition.instances).toHaveLength(1);
    wait(10_000);
    expect(onResult).toHaveBeenCalledTimes(1);
  });

  it("3.8 говорит без остановки — на 8 с ответ обрезается и проверяется", () => {
    const { onResult } = startListening();
    let words = "слон";
    for (let t = 0; t < 8000; t += 500) {
      words += " и";
      act(() => current().say(words));
      wait(500);
    }
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(current().aborted).toBeGreaterThan(0);
  });

  it("🧸 (к обсуждению) ребёнок начал говорить на 5,5 с — у него остаётся только 2,5 с до лимита 8 с", () => {
    const { onResult } = startListening();
    wait(5500);
    act(() => current().say("сло"));
    wait(2500);
    // Fixes the current behaviour: the answer is cut at 8 s from the start, not from the first word
    expect(onResult).toHaveBeenCalledWith("сло");
  });
});

describe("ребёнок молчит или что-то сломалось", () => {
  it("3.4 тишина 6 с — no-speech (попытка), а не вечное ожидание", () => {
    const { onResult, onError } = startListening();
    wait(5999);
    expect(onError).not.toHaveBeenCalled();
    wait(1);
    expect(onError).toHaveBeenCalledWith("no-speech");
    expect(onResult).not.toHaveBeenCalled();
  });

  it("сообщение отправляется ровно один раз, даже если браузер потом шлёт onend и ошибки", () => {
    const { onResult, onError } = startListening();
    wait(6000);
    const recognizer = current();
    act(() => {
      recognizer.onend?.();
      recognizer.error("no-speech");
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onResult).not.toHaveBeenCalled();
  });

  it("4.1 микрофон запрещён — not-allowed (игра показывает запасной путь)", () => {
    const { onError } = startListening();
    act(() => current().error("not-allowed"));
    expect(onError).toHaveBeenCalledWith("not-allowed");
  });

  it("service-not-allowed (Safari) — тоже not-allowed", () => {
    const { onError } = startListening();
    act(() => current().error("service-not-allowed"));
    expect(onError).toHaveBeenCalledWith("not-allowed");
  });

  it("сеть пропала после слова — услышанное не теряется", () => {
    const { onResult } = startListening();
    act(() => current().say("кошка"));
    act(() => current().error("network"));
    expect(onResult).toHaveBeenCalledWith("кошка");
  });

  it("сеть пропала до слова — failed", () => {
    const { onError } = startListening();
    act(() => current().error("network"));
    expect(onError).toHaveBeenCalledWith("failed");
  });

  it("iOS: браузер сам закончил сессию — используем то, что услышали", () => {
    const { onResult } = startListening();
    act(() => current().say("лев"));
    act(() => current().onend?.());
    expect(onResult).toHaveBeenCalledWith("лев");
  });

  it("start() бросает ошибку — failed, игра не зависает", () => {
    FakeRecognition.throwOnStart = true;
    const { onError, hook } = startListening();
    expect(onError).toHaveBeenCalledWith("failed");
    expect(hook.result.current.isListening).toBe(false);
  });

  it("4.2 Firefox: распознавания нет — isSupported=false и сразу failed", () => {
    vi.unstubAllGlobals();
    const { hook, onError } = startListening();
    expect(hook.result.current.isSupported).toBe(false);
    expect(onError).toHaveBeenCalledWith("failed");
  });
});

describe("ребёнок ушёл посреди вопроса", () => {
  it("stop() молча отменяет ответ: ни «правильно», ни «не услышала»", () => {
    const { hook, onResult, onError } = startListening();
    act(() => current().say("слон"));
    act(() => hook.result.current.stop());
    wait(10_000);
    expect(onResult).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(current().aborted).toBe(1);
  });

  it("размонтирование (ушёл со страницы) останавливает микрофон", () => {
    const { hook, onError } = startListening();
    hook.unmount();
    wait(10_000);
    expect(current().aborted).toBe(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it("смена языка посреди ответа останавливает старое распознавание", () => {
    const { hook, onResult, onError } = startListening("ru");
    act(() => current().say("слон"));
    hook.rerender({ lang: "he" });
    wait(10_000);
    expect(FakeRecognition.instances[0].aborted).toBe(1);
    expect(onResult).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it("новый listen() во время старого — старое распознавание отменяется, ответ один", () => {
    const { hook, onResult } = startListening();
    const second = vi.fn();
    act(() => hook.result.current.listen({ onResult: second, onError: vi.fn() }));
    expect(FakeRecognition.instances[0].aborted).toBe(1);
    act(() => current().say("слон", true));
    wait(300);
    expect(second).toHaveBeenCalledWith("слон");
    expect(onResult).not.toHaveBeenCalled();
  });
});
