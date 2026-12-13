import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCountdownParts,
  getDaysInMonth,
  getISTParts,
  getPrimaryUpcomingExam,
  getStudySundaysLeft,
  getWeekGroupsForMonth,
  isDateCheckable,
  isFutureDateKey,
  isLeapYear,
} from './dateUtils';
import { EXAMS_CONFIG, getResolvedExams } from '../data/exams';

test('leap year and month lengths are exact', () => {
  assert.equal(isLeapYear(2028), true);
  assert.equal(isLeapYear(2027), false);
  assert.equal(isLeapYear(2100), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(getDaysInMonth(2028, 2), 29);
  assert.equal(getDaysInMonth(2027, 2), 28);
  assert.equal(getDaysInMonth(2027, 4), 30);
  assert.equal(getDaysInMonth(2027, 1), 31);
});

test('week groups cover every day of month accurately', () => {
  const jan = getWeekGroupsForMonth(2027, 1);
  assert.equal(jan.length, 5);
  assert.deepEqual(jan[0].days, [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(jan[4].days, [29, 30, 31]);

  const feb = getWeekGroupsForMonth(2027, 2);
  assert.equal(feb.length, 4);
  assert.deepEqual(feb[3].days, [22, 23, 24, 25, 26, 27, 28]);
});

test('IST date parts convert UTC timestamp to Asia/Kolkata (+05:30)', () => {
  // 2026-12-11T20:00:00Z is 2026-12-12 01:30:00 IST
  const ms = Date.parse('2026-12-11T20:00:00Z');
  const ist = getISTParts(ms);
  assert.equal(ist.dateKey, '2026-12-12');
  assert.equal(ist.hour, 1);
  assert.equal(ist.minute, 30);
});

test('countdown parts and auto-switch primary upcoming exam work across exam dates', () => {
  const beforeS1 = Date.parse('2027-01-19T00:00:00+05:30');
  const cd = getCountdownParts('2027-01-20T00:00:00+05:30', beforeS1);
  assert.equal(cd.isPast, false);
  assert.equal(cd.days, 1);
  assert.equal(cd.hours, 0);

  const primaryBeforeS1 = getPrimaryUpcomingExam(EXAMS_CONFIG, beforeS1);
  assert.equal(primaryBeforeS1?.id, 'jee-main-2027-s1');

  // After JEE Main S1 passes, auto-switch to Session 2
  const afterS1 = Date.parse('2027-02-01T12:00:00+05:30');
  const primaryAfterS1 = getPrimaryUpcomingExam(EXAMS_CONFIG, afterS1);
  assert.equal(primaryAfterS1?.id, 'jee-main-2027-s2');
});

test('study Sundays left counts Sundays accurately in IST', () => {
  // 2027-01-01 is Friday; Sundays before 2027-01-20 are Jan 3, Jan 10, Jan 17 => 3 Sundays
  const jan1 = Date.parse('2027-01-01T10:00:00+05:30');
  assert.equal(getStudySundaysLeft('2027-01-20T00:00:00+05:30', jan1), 3);
});

test('WBJEE override updates status to confirmed and target date cleanly', () => {
  const resolved = getResolvedExams({
    'wbjee-2027': { dateIso: '2027-05-16', status: 'confirmed', updatedAt: '2027-01-05' },
  });
  const wbjee = resolved.find((e) => e.id === 'wbjee-2027');
  assert.equal(wbjee?.status, 'confirmed');
  assert.equal(wbjee?.targetIsoIst, '2027-05-16T00:00:00+05:30');
});

test('tomorrow and future dates are locked while today and past dates remain checkable', () => {
  const today = '2026-12-12';
  assert.equal(isFutureDateKey('2026-12-11', today), false);
  assert.equal(isFutureDateKey('2026-12-12', today), false);
  assert.equal(isFutureDateKey('2026-12-13', today), true);
  assert.equal(isFutureDateKey('2027-01-01', today), true);
  assert.equal(isDateCheckable('2026-12-12', today), true);
  assert.equal(isDateCheckable('2026-12-13', today), false);
});
