import { DailyPlan, DailyPlanTask, DayLog } from '../types';
import { addDaysToDateKey } from './dateUtils';

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening';

/**
 * Determines the time-of-day greeting period from an IST hour (0-23).
 */
export function getGreetingPeriod(istHour: number): GreetingPeriod {
  if (istHour >= 4 && istHour < 12) return 'morning';
  if (istHour >= 12 && istHour < 17) return 'afternoon';
  return 'evening';
}

/**
 * Returns true when the automatic daily check-in modal ("What is your today's plan?")
 * should open for the user on a fresh day / new morning session.
 */
export function shouldPromptDailyPlan(params: {
  onboardingComplete: boolean;
  todayKey: string;
  lastDailyPlanPromptDate?: string;
  todayLog?: DayLog;
}): boolean {
  if (!params.onboardingComplete) return false;
  if (params.lastDailyPlanPromptDate === params.todayKey) return false;
  const plan = params.todayLog?.dailyPlan;
  if (plan && (plan.focusGoal.trim().length > 0 || plan.tasks.length > 0 || (plan.routineNote?.trim().length ?? 0) > 0)) {
    return false;
  }
  return true;
}

/**
 * Returns unfinished tasks from yesterday's daily plan so the user can carry them
 * into today's routine with one click on a fresh morning.
 */
export function getUnfinishedTasksFromYesterday(
  dayLogs: Record<string, DayLog>,
  todayKey: string
): DailyPlanTask[] {
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const yesterdayTasks = dayLogs[yesterdayKey]?.dailyPlan?.tasks ?? [];
  return yesterdayTasks.filter((task) => !task.done && task.text.trim().length > 0);
}

/**
 * Computes completion stats for a day's routine plan tasks.
 */
export function getDailyPlanProgress(plan?: DailyPlan): {
  done: number;
  total: number;
  pct: number;
} {
  const tasks = plan?.tasks ?? [];
  const total = tasks.length;
  if (total === 0) return { done: 0, total: 0, pct: 0 };
  const done = tasks.filter((t) => t.done).length;
  return {
    done,
    total,
    pct: Math.round((done / total) * 100),
  };
}
