import type { AnswerLevel } from '../modules/answer-options/types';

export const QuestionDifficulty = {
  EASY: 'EASY',
  MEDIUM: 'MEDIUM',
  HARD: 'HARD',
} as const;
export type QuestionDifficulty = (typeof QuestionDifficulty)[keyof typeof QuestionDifficulty];

export const Language = {
  HEBREW: 'he',
  RUSSIAN: 'ru',
  UKRAINIAN: 'uk',
} as const;
export type Language = (typeof Language)[keyof typeof Language];

export interface GameStartRequest {
  childId: number;
  numQuestions?: number;
}

export interface GameStartResponse {
  gameSessionId: number;
  childId: number;
  startedAt: string;
  numQuestions: number;
}

export interface GameEndResponse {
  gameSessionId: number;
  completedAt: string;
  totalQuestions: number;
  correctAnswers: number;
  finalScore: number;
}

export interface Question {
  questionId: string;
  animalId: number;
  animalName: string;
  questionText: string;
  /** NAME ("Who is this?") | HABITAT | COLOR | SOUND | DIET | SIZE | UNIQUE */
  topic?: string;
  /** Host's feedback lines with Azure audio, text -> URL ("Попробуем ещё?", "Правильно! Слон серый") */
  feedbackAudio?: Record<string, string>;
  /** How many more questions about this animal can follow (0 = this is the last one) */
  remainingQuestions?: number;
  /** Correct answer in the question's language (null if unknown) */
  answer?: string | null;
  /** mp3 with the answer read aloud (null when backend TTS is off) */
  answerAudioUrl?: string | null;
  difficulty: QuestionDifficulty;
  audioUrl?: string;
  hints?: string[];
  createdAt: string;
}

export interface AnswerRequest {
  gameSessionId: number;
  questionId: string;
  animalId: number;
  answer: string;
  responseTimeMs?: number;
  questionText?: string;
  difficulty?: QuestionDifficulty | string;
  /** Echoed back from Question.topic so the backend knows what was asked */
  topic?: string;
  /** Language the child answered in */
  language?: string;
  /** 1 or 2: which attempt at this question */
  attempt?: number;
  /** "TOGETHER": the child did not answer (silence) and the host said it together; nothing to validate */
  outcome?: "TOGETHER";
}

/** POST /questions/check: validates a word without saving it or changing the score */
export interface AnswerCheckRequest {
  animalId: number;
  topic?: string;
  language?: string;
  answer: string;
}

export interface AnswerCheckResponse {
  isCorrect: boolean;
}

export interface AnswerResponse {
  isCorrect: boolean;
  correctAnswer?: string;
  explanation: string;
  score: number;
  nextQuestionAvailableAt: string;
}

/** Period of the parent's progress screen */
export type ProgressPeriod = 'week' | 'month' | 'all';

/** How a question ended: on their own, after the hint, or said together with the host */
export type TopicStatus = 'CONFIDENT' | 'LEARNING' | 'HARD_FOR_NOW';

/** Question topics, as in the backend's QuestionTemplates.Topic */
export type QuestionTopic = 'NAME' | 'HABITAT' | 'COLOR' | 'SOUND' | 'DIET' | 'SIZE' | 'UNIQUE';

/** GET /progress/{childId}?period=...&tz=...: the parent's progress screen; times are in the client's zone */
export interface ProgressResponse {
  period: ProgressPeriod;
  /** The last finished game, whatever the period */
  lastGameAt: string | null;
  games: number;
  minutes: number;
  animals: number;
  /** Minutes per day (week), per week (month, label = first day) or per month (all, label = "2026-10") */
  activity: { label: string; minutes: number }[];
  answers: { total: number; firstTry: number; secondTry: number; together: number };
  /** Topics with fewer than 3 questions in the period are left out */
  topics: { topic: QuestionTopic; total: number; firstTry: number; status: TopicStatus }[];
  /** Up to 3 hardest (animal, topic) pairs */
  repeat: { animalId: number; animalName: string; topic: QuestionTopic }[];
  /** The last 20 games, newest first, whatever the period */
  recentGames: RecentGame[];
}

export interface RecentGame {
  gameSessionId: number;
  completedAt: string;
  minutes: number;
  /** English animal names, as in questions */
  animals: string[];
  stars: number;
}

export interface AnimalFacts {
  size?: string;
  sound?: string;
  diet?: string;
  lifespan?: string;
  speed?: string;
  [key: string]: string | undefined;
}

export interface Animal {
  id: number;
  name: string;
  habitat: 'savanna' | 'farm' | 'river_lake';
  description: string;
  imageUrl: string;
  facts: AnimalFacts;
  funFacts?: string[];
  relatedAnimals?: number[];
}

export interface AnimalListResponse {
  animals: Animal[];
  total: number;
  page: number;
}

export interface ApiErrorResponse {
  error: string;
  message: string;
  timestamp: string;
  path: string;
  status: number;
}

export interface ApiResponse<T> {
  data: T;
  status: 'success' | 'error';
  timestamp: string;
}

/** GET /children/{childId}/stars: the child's "My stars" screen */
export interface StarsResponse {
  /** One star per game finished today (a game is about one animal) */
  todayStars: number;
  /** Collected animals, the newest first */
  stickers: StarSticker[];
  /** Up to 3 animals not collected yet, in catalog order */
  next: NextAnimal[];
}

export interface StarSticker {
  animalId: number;
  /** English name, the same as Question.animalName */
  animalName: string;
  earnedAt: string;
  /** Earned today in the child's time zone */
  isNew: boolean;
}

export interface NextAnimal {
  animalId: number | null;
  animalName: string;
}

// ---- Parent account and child profiles (auth) ----

/** A child profile; the guest of a session has name and avatar = null */
export interface Child {
  id: number;
  name: string | null;
  /** Avatar id ("fox"); the 12 ids are in data/avatars */
  avatar: string | null;
  birthYear: number | null;
  birthMonth: number | null;
  language: Language;
  answerLevel: AnswerLevel;
  guest: boolean;
  createdAt: string;
  /** Finished games of this child, one star each (the same count as on the "My stars" screen) */
  stars: number;
}

/** GET /auth/me, also the answer of register and login */
export interface Me {
  email: string;
  children: Child[];
}

export interface RegisterForm {
  email: string;
  password: string;
  privacyConsent: boolean;
}

export interface LoginForm {
  email: string;
  password: string;
}

/** The profile form behind the parent gate (create and edit) */
export interface ChildProfileForm {
  name: string;
  avatar: string;
  birthYear?: number;
  birthMonth?: number;
  language?: Language;
}

/** What a child changes on the main screen; a missing field stays as it is */
export interface ChildSettings {
  language?: Language;
  answerLevel?: AnswerLevel;
}

/** Every `code` the backend can send in an error body; the UI shows its text by the code */
export type ApiErrorCode =
  | 'INVALID_EMAIL'
  | 'PASSWORD_TOO_SHORT'
  | 'PASSWORD_TOO_LONG'
  | 'CONSENT_REQUIRED'
  | 'EMAIL_TAKEN'
  | 'INVALID_CREDENTIALS'
  | 'NOT_LOGGED_IN'
  | 'TOO_MANY_ATTEMPTS'
  | 'WRONG_PASSWORD'
  | 'NAME_REQUIRED'
  | 'NAME_TOO_LONG'
  | 'INVALID_AVATAR'
  | 'AVATAR_TAKEN'
  | 'INVALID_BIRTH_DATE'
  | 'TOO_MANY_CHILDREN'
  | 'INVALID_LANGUAGE'
  | 'INVALID_ANSWER_LEVEL';
