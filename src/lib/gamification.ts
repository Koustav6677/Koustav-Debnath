import { AppState, BadgeInfo, DayLog, Habit, LevelInfo } from '../types';
import { addDaysToDateKey, getISOWeekKey, getISTParts } from './dateUtils';

export const LEVELS = [
  { name: 'Rookie', minXp: 0 },
  { name: 'Grinder', minXp: 500 },
  { name: 'Rank Hunter', minXp: 1500 },
  { name: 'Topper', minXp: 3500 },
  { name: 'IIT Legend', minXp: 7000 },
];

export const STREAK_THRESHOLD_RATIO = 0.6;

/**
 * Computes total XP from habits, 100% days, daily quests, study hours, and mock tests.
 */
export function computeTotalXP(state: AppState): number {
  const activeHabits = state.habits.filter((h) => !h.archived);
  const activeCount = Math.max(activeHabits.length, 1);
  let xp = 0;

  for (const log of Object.values(state.dayLogs)) {
    const done = log.completedHabitIds.length;
    xp += done * 25;
    if (done >= activeCount && activeCount > 0) {
      xp += 50; // 100% day bonus
    }
    const questIds = getDailyQuestHabitIds(activeHabits, log.date);
    for (const qId of questIds) {
      if (log.completedHabitIds.includes(qId)) {
        xp += 40;
      }
    }
  }

  const totalMinutes = state.studySessions.reduce((acc, s) => acc + s.minutes, 0);
  xp += Math.floor((totalMinutes / 60) * 10);
  xp += state.mockTests.length * 75;

  return xp;
}

export function getLevelInfo(xp: number): LevelInfo {
  let currentIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) currentIdx = i;
  }
  const curr = LEVELS[currentIdx];
  const next = LEVELS[currentIdx + 1] ?? null;
  const progressPct = next
    ? Math.min(100, Math.round(((xp - curr.minXp) / (next.minXp - curr.minXp)) * 100))
    : 100;

  return {
    name: curr.name,
    index: currentIdx,
    minXp: curr.minXp,
    nextXp: next ? next.minXp : null,
    xp,
    progressPct,
  };
}

/**
 * Deterministic daily quest: picks 3 active habits for the given IST dateKey.
 */
export function getDailyQuestHabitIds(activeHabits: Habit[], dateKey: string): string[] {
  if (activeHabits.length <= 3) return activeHabits.map((h) => h.id);
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const pool = [...activeHabits];
  const chosen: string[] = [];
  let seed = Math.abs(hash);
  for (let k = 0; k < 3; k++) {
    const idx = seed % pool.length;
    chosen.push(pool[idx].id);
    pool.splice(idx, 1);
    seed = Math.abs(Math.imul(seed ^ 0x9e3779b9, 2654435761));
  }
  return chosen;
}

export function isDaySuccessful(log: DayLog | undefined, activeHabits: Habit[]): boolean {
  if (!log) return false;
  if (log.streakFreezeUsed) return true;
  if (activeHabits.length === 0) return false;
  const activeSet = new Set(activeHabits.map((h) => h.id));
  const doneActive = log.completedHabitIds.filter((id) => activeSet.has(id)).length;
  return doneActive / activeHabits.length >= STREAK_THRESHOLD_RATIO;
}

export function computeStreaks(
  dayLogs: Record<string, DayLog>,
  activeHabits: Habit[],
  todayKey: string = getISTParts().dateKey
): { currentStreak: number; bestStreak: number } {
  if (activeHabits.length === 0) return { currentStreak: 0, bestStreak: 0 };

  // Compute current streak walking backwards from today (or yesterday if today isn't complete yet)
  let currentStreak = 0;
  let cursor = isDaySuccessful(dayLogs[todayKey], activeHabits)
    ? todayKey
    : addDaysToDateKey(todayKey, -1);

  for (let i = 0; i < 400; i++) {
    if (isDaySuccessful(dayLogs[cursor], activeHabits)) {
      currentStreak += 1;
      cursor = addDaysToDateKey(cursor, -1);
    } else {
      break;
    }
  }

  // Compute best streak across all logged dates
  const dates = Object.keys(dayLogs).sort();
  let bestStreak = currentStreak;
  let running = 0;
  let prevDate: string | null = null;

  for (const d of dates) {
    if (!isDaySuccessful(dayLogs[d], activeHabits)) {
      running = 0;
      prevDate = d;
      continue;
    }
    if (prevDate && addDaysToDateKey(prevDate, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevDate = d;
  }

  return { currentStreak, bestStreak };
}

/**
 * Checks whether a streak freeze is still available for the current ISO week (1 per week).
 */
export function canUseStreakFreezeThisWeek(
  dayLogs: Record<string, DayLog>,
  todayKey: string = getISTParts().dateKey
): boolean {
  const currentWeek = getISOWeekKey(todayKey);
  for (const log of Object.values(dayLogs)) {
    if (log.streakFreezeUsed && getISOWeekKey(log.date) === currentWeek) {
      return false;
    }
  }
  return true;
}

export function computeBadges(state: AppState, todayKey: string = getISTParts().dateKey): BadgeInfo[] {
  const activeHabits = state.habits.filter((h) => !h.archived);
  const { bestStreak } = computeStreaks(state.dayLogs, activeHabits, todayKey);

  const totalHabitChecks = Object.values(state.dayLogs).reduce(
    (sum, l) => sum + l.completedHabitIds.length,
    0
  );

  // Count wake-up habit days (looks for h-wake or any habit mentioning Wake)
  const wakeHabitIds = new Set(
    state.habits
      .filter((h) => h.id === 'h-wake' || /wake/i.test(h.name))
      .map((h) => h.id)
  );
  const earlyBirdDays = Object.values(state.dayLogs).filter((l) =>
    l.completedHabitIds.some((id) => wakeHabitIds.has(id))
  ).length;

  // Count PYQ habit days
  const pyqHabitIds = new Set(
    state.habits
      .filter((h) => h.id === 'h-pyq' || /pyq/i.test(h.name))
      .map((h) => h.id)
  );
  const pyqDays = Object.values(state.dayLogs).filter((l) =>
    l.completedHabitIds.some((id) => pyqHabitIds.has(id))
  ).length;

  // Perfect week: 7 consecutive days with >= 80% habits completed
  const sortedDates = Object.keys(state.dayLogs).sort();
  let bestPerfectRun = 0;
  let run = 0;
  let prev: string | null = null;
  const activeSet = new Set(activeHabits.map((h) => h.id));
  for (const d of sortedDates) {
    const done = state.dayLogs[d].completedHabitIds.filter((id) => activeSet.has(id)).length;
    const ratio = activeHabits.length > 0 ? done / activeHabits.length : 0;
    if (ratio >= 0.85) {
      run = prev && addDaysToDateKey(prev, 1) === d ? run + 1 : 1;
      if (run > bestPerfectRun) bestPerfectRun = run;
    } else {
      run = 0;
    }
    prev = d;
  }

  const syllabusDone = state.syllabus.filter((c) => c.status === 'revised').length;
  const syllabusPct = state.syllabus.length > 0 ? Math.round((syllabusDone / state.syllabus.length) * 100) : 0;

  return [
    {
      id: 'first-spark',
      title: 'First Spark',
      description: 'Complete your very first habit check',
      icon: '⚡',
      unlocked: totalHabitChecks >= 1,
      progress: Math.min(totalHabitChecks, 1),
      target: 1,
    },
    {
      id: 'streak-7',
      title: '7-Day Streak',
      description: 'Maintain a 7-day consistency streak',
      icon: '🔥',
      unlocked: bestStreak >= 7,
      progress: Math.min(bestStreak, 7),
      target: 7,
    },
    {
      id: 'streak-30',
      title: '30-Day Streak',
      description: 'Unstoppable 30-day JEE grind',
      icon: '🏆',
      unlocked: bestStreak >= 30,
      progress: Math.min(bestStreak, 30),
      target: 30,
    },
    {
      id: 'perfect-week',
      title: 'Perfect Week',
      description: '7 consecutive days above 85% completion',
      icon: '💎',
      unlocked: bestPerfectRun >= 7,
      progress: Math.min(bestPerfectRun, 7),
      target: 7,
    },
    {
      id: 'early-bird',
      title: 'Early Bird',
      description: 'Log the 5:30 AM wake-up habit for 14 days',
      icon: '🌅',
      unlocked: earlyBirdDays >= 14,
      progress: Math.min(earlyBirdDays, 14),
      target: 14,
    },
    {
      id: 'mock-master',
      title: 'Mock Master',
      description: 'Log and analyze 3 or more full mock tests',
      icon: '🎯',
      unlocked: state.mockTests.length >= 3,
      progress: Math.min(state.mockTests.length, 3),
      target: 3,
    },
    {
      id: 'pyq-warrior',
      title: 'PYQ Warrior',
      description: 'Solve Previous Year Questions on 10 days',
      icon: '📝',
      unlocked: pyqDays >= 10,
      progress: Math.min(pyqDays, 10),
      target: 10,
    },
    {
      id: 'syllabus-50',
      title: 'Halfway to IIT',
      description: 'Mark 50% of PCM syllabus chapters as Revised',
      icon: '🚀',
      unlocked: syllabusPct >= 50,
      progress: Math.min(syllabusPct, 50),
      target: 50,
    },
  ];
}
