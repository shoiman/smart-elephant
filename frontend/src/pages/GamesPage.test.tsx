import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sayLine } from "../modules/answer-options/flow/hostVoice";
import type { AnswerResponse, GameEndResponse, GameStartResponse, Question } from "../services/api-types";
import { speakText } from "../services/audioService";
import GameService from "../services/gameService";
import QuestionService from "../services/questionService";
import { I18nProvider } from "../shared/i18n";
import { translations } from "../shared/i18n/translations";
import { PageHeaderContext } from "../shared/layout/PageHeaderContext";
import { GamesPage } from "./GamesPage";

type ListenCallbacks = {
  readonly onResult: (transcript: string) => void;
  readonly onError: (error: "no-speech" | "not-allowed" | "failed") => void;
};

// The microphone: the test "speaks" or "stays silent" through the callbacks the page gave to listen()
const speech = vi.hoisted(() => ({ callbacks: null as ListenCallbacks | null }));
vi.mock("../hooks/useSpeechRecognition", () => {
  const stable = {
    isSupported: true,
    isListening: false,
    listen: (callbacks: ListenCallbacks) => {
      speech.callbacks = callbacks;
    },
    stop: () => undefined,
    finish: () => undefined,
  };
  return { useSpeechRecognition: () => stable };
});

vi.mock("../app/session/useSession", () => ({
  useSession: () => ({ mode: "guest", currentChild: { id: 3 } }),
  useCurrentChild: () => ({ id: 3 }),
}));
vi.mock("../modules/answer-options/flow/hostVoice", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../modules/answer-options/flow/hostVoice")>()),
  sayLine: vi.fn(),
  stopHostVoice: vi.fn(),
}));
vi.mock("../services/audioService", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/audioService")>()),
  playAudio: vi.fn(),
  speakText: vi.fn(),
}));
vi.mock("../services/questionService", () => {
  const service = { getNextQuestion: vi.fn(), submitAnswer: vi.fn(), checkAnswer: vi.fn() };
  return { default: service, QuestionService: service };
});
vi.mock("../services/gameService", () => {
  const service = { startGame: vi.fn(), endGame: vi.fn() };
  return { default: service, GameService: service };
});

const ru = translations.ru;
const getNextQuestion = vi.mocked(QuestionService.getNextQuestion);
const submitAnswer = vi.mocked(QuestionService.submitAnswer);
const sayLineMock = vi.mocked(sayLine);
const speakTextMock = vi.mocked(speakText);

/** Texts of the removed buttons in every language: none of them may be on the screen. */
const REMOVED_BUTTONS = ["Ещё раз", "Дальше", "Ще раз", "Далі", "שוב", "הלאה"];

const CORRECT = { isCorrect: true } as AnswerResponse;
const WRONG = { isCorrect: false } as AnswerResponse;

/** A question without answer cards (topic SOUND): the microphone-only screen of the ticket. */
function makeQuestion(id: string, questionText: string, answer: string): Question {
  return {
    questionId: id,
    animalId: 1,
    animalName: "Hippo",
    questionText,
    topic: "SOUND",
    answer,
    remainingQuestions: 3,
    difficulty: "EASY",
    createdAt: "2026-12-13T10:00:00",
  } as Question;
}

const FIRST = makeQuestion("q1", "Как говорит бегемот?", "Бегемот ревёт");
const SECOND = makeQuestion("q2", "Какого цвета бегемот?", "Бегемот серый");

function renderGame() {
  window.localStorage.setItem("smart-elephant.language", "ru");
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={["/games?level=middle"]}>
        <PageHeaderContext.Provider value={{ config: {}, setConfig: vi.fn() }}>
          <GamesPage />
        </PageHeaderContext.Provider>
      </MemoryRouter>
    </I18nProvider>,
  );
}

/** Holds the host's next line until release() is called, so the screen can be checked while she speaks. */
function holdNextLine(): { release: () => void } {
  let release: () => void = () => undefined;
  sayLineMock.mockImplementationOnce(() => new Promise<void>((resolve) => (release = resolve)));
  return { release: () => act(() => release()) };
}

async function childSpeaks(word: string) {
  fireEvent.click(await screen.findByRole("button", { name: ru["game.micStart"] }));
  await act(async () => speech.callbacks?.onResult(word));
}

async function childStaysSilent() {
  fireEvent.click(await screen.findByRole("button", { name: ru["game.micStart"] }));
  await act(async () => speech.callbacks?.onError("no-speech"));
}

function expectNoResultButtons(container: HTMLElement) {
  for (const name of REMOVED_BUTTONS) expect(screen.queryByRole("button", { name })).toBeNull();
  expect(container.querySelector(".game__actions")).toBeNull();
}

function expectHostSaid(text: string) {
  expect(sayLineMock).toHaveBeenCalledWith(expect.objectContaining({ text }), "ru");
}

function timesAsked(questionText: string): number {
  return speakTextMock.mock.calls.filter(([text]) => text === questionText).length;
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  speech.callbacks = null;
  sayLineMock.mockResolvedValue(undefined);
  getNextQuestion.mockResolvedValueOnce(FIRST).mockResolvedValueOnce(SECOND);
  submitAnswer.mockResolvedValue(WRONG);
  vi.mocked(GameService.startGame).mockResolvedValue({ gameSessionId: 1 } as GameStartResponse);
  vi.mocked(GameService.endGame).mockResolvedValue({ correctAnswers: 0, totalQuestions: 4 } as GameEndResponse);
});

afterEach(() => {
  cleanup(); // no vitest globals, so testing-library does not unmount by itself
});

describe("GamesPage: екран мікрофона після відповіді", () => {
  it("Сценарій 1: правильна відповідь → гра сама переходить до наступного запитання, кнопок «Ещё раз» / «Дальше» немає", async () => {
    submitAnswer.mockResolvedValue(CORRECT);
    const { container } = renderGame();
    await screen.findByText(FIRST.questionText);
    const line = holdNextLine();

    await childSpeaks("рычит");

    // The host praises the child and says the right answer; the question screen stays, no buttons
    await waitFor(() => expectHostSaid(`${ru["game.correctTitle"]} ${FIRST.answer}`));
    expectNoResultButtons(container);
    expect(screen.getByText(FIRST.questionText)).toBeTruthy();
    expect(getNextQuestion).toHaveBeenCalledTimes(1);

    // When she has finished, the game goes on by itself
    line.release();
    expect(await screen.findByText(SECOND.questionText)).toBeTruthy();
    expect(getNextQuestion).toHaveBeenCalledTimes(2);
    expectNoResultButtons(container);
  });

  it("Сценарій 2: перша помилка → те саме запитання знову; друга помилка → наступне запитання; кнопок немає", async () => {
    const { container } = renderGame();
    await screen.findByText(FIRST.questionText);
    expect(timesAsked(FIRST.questionText)).toBe(1);
    const encouragement = holdNextLine();

    await childSpeaks("мяу");

    // First miss: "try again", no buttons, the next question is not loaded
    await waitFor(() => expectHostSaid(ru["game.incorrect"]));
    expectNoResultButtons(container);
    expect(getNextQuestion).toHaveBeenCalledTimes(1);

    // The same question is asked again and the microphone waits for the child
    encouragement.release();
    await waitFor(() => expect(timesAsked(FIRST.questionText)).toBe(2));
    expect(screen.getByText(FIRST.questionText)).toBeTruthy();
    expect(getNextQuestion).toHaveBeenCalledTimes(1);

    // Second miss: the host says the answer together with the child and the game moves on
    const together = holdNextLine();
    await childSpeaks("гав");
    await waitFor(() => expectHostSaid(`${ru["game.together"]} ${FIRST.answer}`));
    expectNoResultButtons(container);
    together.release();
    expect(await screen.findByText(SECOND.questionText)).toBeTruthy();
    expectNoResultButtons(container);

    // Two attempts, as before
    expect(submitAnswer.mock.calls.map(([request]) => request.attempt)).toEqual([1, 2]);
  });

  it("Сценарій 3: тиша → зараховується як спроба, запитання повторюється; кнопок немає", async () => {
    const { container } = renderGame();
    await screen.findByText(FIRST.questionText);
    const line = holdNextLine();

    await childStaysSilent();

    // Silence is a miss: nothing is sent to the backend, the host says "did not hear"
    await waitFor(() => expectHostSaid(ru["game.notHeard"]));
    expectNoResultButtons(container);
    expect(submitAnswer).not.toHaveBeenCalled();

    // The same question again
    line.release();
    await waitFor(() => expect(timesAsked(FIRST.questionText)).toBe(2));
    expect(getNextQuestion).toHaveBeenCalledTimes(1);
    expect(screen.getByText(FIRST.questionText)).toBeTruthy();

    // It was a real attempt: the second silence ends the question and the game goes on
    await childStaysSilent();
    expect(await screen.findByText(SECOND.questionText)).toBeTruthy();
    expectHostSaid(`${ru["game.together"]} ${FIRST.answer}`);
    expectNoResultButtons(container);
  });
});
