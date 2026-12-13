import { AppState, DayLog, MockTest, QuickNote, StudySession, WeakTopic } from '../types';
import { DEFAULT_HABITS, DEFAULT_SYLLABUS } from '../data/defaults';
import { addDaysToDateKey, getISTParts } from './dateUtils';

export const STORAGE_KEY = 'jee_streak_app_state';
export const SCHEMA_VERSION = 2;

const HANDLES = [
  'KolkataPhoton', 'HowrahEuler', 'SaltLakeGauss', 'DurgapurTesla',
  'JadavpurVector', 'BallygungeWave', 'SiliguriMatrix', 'KharagpurOrbit',
];

export function generateAnonymousHandle(): string {
  const prefix = HANDLES[Math.floor(Math.random() * HANDLES.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}${num}`;
}

export function createEmptyState(onboardingComplete = false): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      name: 'Aspirant',
      targetExam: 'both',
      targetGoal: '99.2%ile / JU CSE',
      dailyStudyGoalHours: 7,
      reminderTime: '20:30',
      remindersEnabled: false,
      language: 'en',
      theme: 'dark',
      onboardingComplete,
      demoSeedEnabled: false,
      anonymousHandle: generateAnonymousHandle(),
    },
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    dayLogs: {},
    examOverrides: {},
    studySessions: [],
    syllabus: DEFAULT_SYLLABUS.map((c) => ({ ...c, status: 'not_started' })),
    mockTests: [],
    weakTopics: [],
    quickNotes: [],
  };
}

/**
 * Deterministic demo/seed data anchored to today (IST) so the app looks richly alive on first open.
 */
export function createSeedState(onboardingComplete = false): AppState {
  const today = getISTParts().dateKey;
  const habits = DEFAULT_HABITS.map((h) => ({ ...h }));
  const dayLogs: Record<string, DayLog> = {};

  // Generate 16 days of realistic habit completion, mood & sleep leading up to today
  for (let offset = 15; offset >= 0; offset--) {
    const dateKey = addDaysToDateKey(today, -offset);
    const seed = offset * 17 + 7;
    const completedHabitIds: string[] = [];

    habits.forEach((h, idx) => {
      // Keep today partially done so the user can check off remaining habits and hit 100%
      if (offset === 0) {
        if (idx < 7) completedHabitIds.push(h.id);
        return;
      }
      // Realistic strong consistency (~75-92%) for a 9-day active streak
      const threshold = offset <= 8 ? 0.22 : 0.42;
      const hashVal = ((seed * (idx + 3) * 31) % 100) / 100;
      if (hashVal >= threshold) {
        completedHabitIds.push(h.id);
      }
    });

    const moodOptions: Array<1 | 2 | 3 | 4 | 5> = [3, 4, 4, 5, 4, 3, 5, 4];
    dayLogs[dateKey] = {
      date: dateKey,
      completedHabitIds,
      mood: moodOptions[offset % moodOptions.length],
      sleepHours: Number((6.5 + ((offset * 3) % 4) * 0.5).toFixed(1)),
    };
  }

  const studySessions: StudySession[] = [
    { id: 'ss-1', date: addDaysToDateKey(today, -6), subject: 'Physics', minutes: 140, source: 'pomodoro', note: 'Electrostatics PYQs', createdAt: new Date().toISOString() },
    { id: 'ss-2', date: addDaysToDateKey(today, -6), subject: 'Maths', minutes: 150, source: 'manual', note: 'Definite Integration drills', createdAt: new Date().toISOString() },
    { id: 'ss-3', date: addDaysToDateKey(today, -5), subject: 'Chemistry', minutes: 120, source: 'timer', note: 'NCERT Coordination Compounds', createdAt: new Date().toISOString() },
    { id: 'ss-4', date: addDaysToDateKey(today, -5), subject: 'Maths', minutes: 135, source: 'pomodoro', note: 'WBJEE Vector 3D sheet', createdAt: new Date().toISOString() },
    { id: 'ss-5', date: addDaysToDateKey(today, -4), subject: 'Physics', minutes: 165, source: 'pomodoro', note: 'Rotational inertia problems', createdAt: new Date().toISOString() },
    { id: 'ss-6', date: addDaysToDateKey(today, -4), subject: 'Chemistry', minutes: 110, source: 'manual', note: 'Chemical Kinetics graphs', createdAt: new Date().toISOString() },
    { id: 'ss-7', date: addDaysToDateKey(today, -3), subject: 'Maths', minutes: 180, source: 'timer', note: 'Conic Sections PYQs', createdAt: new Date().toISOString() },
    { id: 'ss-8', date: addDaysToDateKey(today, -3), subject: 'Physics', minutes: 120, source: 'pomodoro', note: 'Current Electricity circuits', createdAt: new Date().toISOString() },
    { id: 'ss-9', date: addDaysToDateKey(today, -2), subject: 'Chemistry', minutes: 150, source: 'pomodoro', note: 'GOC stability & acidity', createdAt: new Date().toISOString() },
    { id: 'ss-10', date: addDaysToDateKey(today, -2), subject: 'Maths', minutes: 120, source: 'manual', note: 'Matrices & Determinants', createdAt: new Date().toISOString() },
    { id: 'ss-11', date: addDaysToDateKey(today, -1), subject: 'Physics', minutes: 155, source: 'pomodoro', note: 'Modern Physics dual nature', createdAt: new Date().toISOString() },
    { id: 'ss-12', date: addDaysToDateKey(today, -1), subject: 'Chemistry', minutes: 130, source: 'manual', note: 'Electrochemistry Nernst eq', createdAt: new Date().toISOString() },
    { id: 'ss-13', date: today, subject: 'Maths', minutes: 110, source: 'pomodoro', note: 'Calculus morning sprint', createdAt: new Date().toISOString() },
    { id: 'ss-14', date: today, subject: 'Physics', minutes: 90, source: 'timer', note: 'Magnetism moving charges', createdAt: new Date().toISOString() },
  ];

  const mockTests: MockTest[] = [
    {
      id: 'mt-1',
      date: addDaysToDateKey(today, -28),
      name: 'NTA Full Syllabus Mock #1',
      examType: 'JEE Main',
      physics: 58,
      chemistry: 64,
      maths: 42,
      maxMarks: 300,
      total: 164,
      percentile: 96.4,
      mistakesNote: 'Silly sign errors in Electrostatics; spent too long on Conic Sections Q19.',
    },
    {
      id: 'mt-2',
      date: addDaysToDateKey(today, -18),
      name: 'WBJEE Practice Paper #1',
      examType: 'WBJEE',
      physics: 34,
      chemistry: 38,
      maths: 62,
      maxMarks: 200,
      total: 134,
      percentile: 98.1,
      mistakesNote: 'Category-3 multi-correct questions in Physics need careful elimination.',
    },
    {
      id: 'mt-3',
      date: addDaysToDateKey(today, -9),
      name: 'NTA Full Syllabus Mock #2',
      examType: 'JEE Main',
      physics: 68,
      chemistry: 72,
      maths: 52,
      maxMarks: 300,
      total: 192,
      percentile: 98.3,
      mistakesNote: 'Much cleaner Chemistry accuracy; revise Ionic Equilibrium buffer formulas.',
    },
    {
      id: 'mt-4',
      date: addDaysToDateKey(today, -2),
      name: 'NTA Full Syllabus Mock #3',
      examType: 'JEE Main',
      physics: 74,
      chemistry: 76,
      maths: 60,
      maxMarks: 300,
      total: 210,
      percentile: 99.1,
      mistakesNote: 'Avoid guessing integer-type Optics questions; keep 20 mins buffer for Maths review.',
    },
  ];

  const weakTopics: WeakTopic[] = [
    {
      id: 'wt-1',
      subject: 'Physics',
      topic: 'Rotational Motion — Rolling on Inclined Plane',
      reviseOn: addDaysToDateKey(today, 2),
      notes: 'Practice friction direction cases + instantaneous axis of rotation.',
      resolved: false,
    },
    {
      id: 'wt-2',
      subject: 'Chemistry',
      topic: 'Ionic Equilibrium — Salt Hydrolysis & Buffer pH',
      reviseOn: addDaysToDateKey(today, 3),
      notes: 'Memorize Henderson-Hasselbalch edge cases & Ksp precipitation.',
      resolved: false,
    },
    {
      id: 'wt-3',
      subject: 'Maths',
      topic: 'Definite Integration — King Property & Walli Formula',
      reviseOn: addDaysToDateKey(today, 1),
      notes: 'Solve 20 JEE Main 2023–2026 PYQs timed at 2 min each.',
      resolved: false,
    },
  ];

  const quickNotes: QuickNote[] = [
    {
      id: 'qn-1',
      title: 'WBJEE Paper-I Strategy (Maths)',
      content: 'Category 1 (1 mark): finish 45+ Qs in 65 mins. Category 2 (2 marks): high ROI on Vectors & Matrices. Never blind-guess Category 3.',
      color: 'indigo',
      pinned: true,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'qn-2',
      title: 'High-Yield NCERT Chemistry Exceptions',
      content: 'Cr & Cu electronic config, B2 paramagnetism, anomalous hydration enthalpy of Li+, d-block lanthanoid contraction.',
      color: 'teal',
      pinned: false,
      updatedAt: new Date().toISOString(),
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      name: 'Aarav Sen',
      targetExam: 'both',
      targetGoal: '99.5%ile / JU CSE',
      dailyStudyGoalHours: 7,
      reminderTime: '20:30',
      remindersEnabled: false,
      language: 'en',
      theme: 'dark',
      onboardingComplete,
      demoSeedEnabled: true,
      anonymousHandle: generateAnonymousHandle(),
    },
    habits,
    dayLogs,
    examOverrides: {},
    studySessions,
    syllabus: DEFAULT_SYLLABUS.map((c) => ({ ...c })),
    mockTests,
    weakTopics,
    quickNotes,
  };
}

export function loadAppState(): AppState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createSeedState(false);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState(false);
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') {
      return createSeedState(false);
    }
    const fallback = createEmptyState(true);
    return {
      schemaVersion: SCHEMA_VERSION,
      profile: {
        ...fallback.profile,
        ...(parsed.profile ?? {}),
        anonymousHandle: parsed.profile?.anonymousHandle || generateAnonymousHandle(),
      },
      habits: Array.isArray(parsed.habits) && parsed.habits.length > 0 ? parsed.habits : fallback.habits,
      dayLogs: parsed.dayLogs && typeof parsed.dayLogs === 'object' ? parsed.dayLogs : {},
      examOverrides: parsed.examOverrides && typeof parsed.examOverrides === 'object' ? parsed.examOverrides : {},
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
      syllabus: Array.isArray(parsed.syllabus) && parsed.syllabus.length > 0 ? parsed.syllabus : DEFAULT_SYLLABUS,
      mockTests: Array.isArray(parsed.mockTests) ? parsed.mockTests : [],
      weakTopics: Array.isArray(parsed.weakTopics) ? parsed.weakTopics : [],
      quickNotes: Array.isArray(parsed.quickNotes) ? parsed.quickNotes : [],
      lastCelebratedDate: parsed.lastCelebratedDate,
      lastDailyPlanPromptDate: parsed.lastDailyPlanPromptDate,
    };
  } catch {
    return createSeedState(false);
  }
}

export function saveAppState(state: AppState): { ok: boolean; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ok: true };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, schemaVersion: SCHEMA_VERSION }));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save to localStorage (storage quota may be full).',
    };
  }
}

export function validateImportedBackup(jsonText: string): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.habits) || !parsed.profile) {
      return { ok: false, error: 'Invalid JEE Streak backup file structure.' };
    }
    const fallback = createEmptyState(true);
    const merged: AppState = {
      schemaVersion: SCHEMA_VERSION,
      profile: { ...fallback.profile, ...parsed.profile, onboardingComplete: true },
      habits: parsed.habits,
      dayLogs: parsed.dayLogs && typeof parsed.dayLogs === 'object' ? parsed.dayLogs : {},
      examOverrides: parsed.examOverrides && typeof parsed.examOverrides === 'object' ? parsed.examOverrides : {},
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
      syllabus: Array.isArray(parsed.syllabus) && parsed.syllabus.length > 0 ? parsed.syllabus : DEFAULT_SYLLABUS,
      mockTests: Array.isArray(parsed.mockTests) ? parsed.mockTests : [],
      weakTopics: Array.isArray(parsed.weakTopics) ? parsed.weakTopics : [],
      quickNotes: Array.isArray(parsed.quickNotes) ? parsed.quickNotes : [],
      lastCelebratedDate: parsed.lastCelebratedDate,
      lastDailyPlanPromptDate: parsed.lastDailyPlanPromptDate,
    };
    return { ok: true, state: merged };
  } catch {
    return { ok: false, error: 'Could not parse JSON file. Please choose a valid exported backup.' };
  }
}
