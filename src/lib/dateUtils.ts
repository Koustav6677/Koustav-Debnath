import { Exam } from '../types';

export const IST_TIMEZONE = 'Asia/Kolkata';

export interface ISTDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number;
  minute: number;
  second: number;
  weekday: number; // 0 = Sun, 6 = Sat
  dateKey: string; // YYYY-MM-DD
}

const istFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  weekday: 'short',
  hour12: false,
});

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getISTParts(nowMs: number = Date.now()): ISTDateParts {
  const parts = istFormatter.formatToParts(new Date(nowMs));
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  const second = Number(map.second);
  const weekday = WEEKDAY_MAP[map.weekday] ?? 0;
  const dateKey = formatDateKey(year, month, day);
  return { year, month, day, hour, minute, second, weekday, dateKey };
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[(month - 1) % 12] ?? 30;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return formatDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getDayOfWeekForDateKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Returns true if dateKey (YYYY-MM-DD) is strictly after todayKey (tomorrow or later).
 * Tomorrow and future dates are locked so habits can only be checked for today or past days.
 */
export function isFutureDateKey(dateKey: string, todayKey: string): boolean {
  return dateKey > todayKey;
}

export function isDateCheckable(dateKey: string, todayKey: string): boolean {
  return !isFutureDateKey(dateKey, todayKey);
}

export interface CountdownParts {
  isPast: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export function getCountdownParts(targetIsoIst: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = new Date(targetIsoIst).getTime();
  const diff = targetMs - nowMs;
  if (Number.isNaN(targetMs) || diff <= 0) {
    return { isPast: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { isPast: false, days, hours, minutes, seconds, totalMs: diff };
}

/**
 * Counts how many Sundays lie strictly between today (IST) and the target exam date (IST).
 */
export function getStudySundaysLeft(targetIsoIst: string, nowMs: number = Date.now()): number {
  const todayKey = getISTParts(nowMs).dateKey;
  const targetKey = targetIsoIst.slice(0, 10);
  if (targetKey <= todayKey) return 0;

  let cursor = addDaysToDateKey(todayKey, 1);
  let sundays = 0;
  let guard = 0;
  while (cursor <= targetKey && guard < 1500) {
    if (getDayOfWeekForDateKey(cursor) === 0) {
      sundays += 1;
    }
    cursor = addDaysToDateKey(cursor, 1);
    guard += 1;
  }
  return sundays;
}

/**
 * Auto-switches to the earliest upcoming exam whose targetIsoIst has not passed.
 */
export function getPrimaryUpcomingExam(exams: Exam[], nowMs: number = Date.now()): Exam | null {
  const sorted = [...exams].sort(
    (a, b) => new Date(a.targetIsoIst).getTime() - new Date(b.targetIsoIst).getTime()
  );
  const upcoming = sorted.find((ex) => !getCountdownParts(ex.targetIsoIst, nowMs).isPast);
  return upcoming ?? sorted[sorted.length - 1] ?? null;
}

export interface WeekGroup {
  weekIndex: number; // 1..5
  label: string;
  days: number[];
}

export function getWeekGroupsForMonth(year: number, month: number): WeekGroup[] {
  const totalDays = getDaysInMonth(year, month);
  const groups: WeekGroup[] = [];
  for (let w = 0; w < 5; w++) {
    const start = w * 7 + 1;
    if (start > totalDays) break;
    const end = Math.min(totalDays, start + 6);
    const days: number[] = [];
    for (let d = start; d <= end; d++) days.push(d);
    groups.push({ weekIndex: w + 1, label: `Week ${w + 1}`, days });
  }
  return groups;
}

export function getISOWeekKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const MONTH_FULL_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const SHORT_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
