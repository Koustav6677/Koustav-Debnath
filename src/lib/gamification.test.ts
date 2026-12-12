import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUseStreakFreezeThisWeek,
  computeBadges,
  computeStreaks,
  computeTotalXP,
  getDailyQuestHabitIds,
  getLevelInfo,
} from './gamification';
import { createEmptyState } from './storage';

test('level tiers progress from Rookie to IIT Legend', () => {
  assert.equal(getLevelInfo(0).name, 'Rookie');
  assert.equal(getLevelInfo(500).name, 'Grinder');
  assert.equal(getLevelInfo(1600).name, 'Rank Hunter');
  assert.equal(getLevelInfo(4000).name, 'Topper');
  assert.equal(getLevelInfo(7500).name, 'IIT Legend');
});

test('daily quest deterministically picks 3 distinct active habits per date', () => {
  const state = createEmptyState(true);
  const q1 = getDailyQuestHabitIds(state.habits, '2026-12-11');
  const q2 = getDailyQuestHabitIds(state.habits, '2026-12-11');
  assert.equal(q1.length, 3);
  assert.deepEqual(q1, q2);
  assert.equal(new Set(q1).size, 3);
});

test('streak computation honors 60% completion threshold and weekly streak freeze', () => {
  const state = createEmptyState(true);
  const top8 = state.habits.slice(0, 8).map((h) => h.id); // 8/12 = 66.7% >= 60%
  state.dayLogs = {
    '2026-12-09': { date: '2026-12-09', completedHabitIds: top8 },
    '2026-12-10': { date: '2026-12-10', completedHabitIds: [], streakFreezeUsed: true },
    '2026-12-11': { date: '2026-12-11', completedHabitIds: top8 },
  };

  const { currentStreak, bestStreak } = computeStreaks(state.dayLogs, state.habits, '2026-12-11');
  assert.equal(currentStreak, 3);
  assert.equal(bestStreak, 3);
  assert.equal(canUseStreakFreezeThisWeek(state.dayLogs, '2026-12-11'), false);
  assert.equal(canUseStreakFreezeThisWeek(state.dayLogs, '2026-12-18'), true);
});

test('XP and badges unlock correctly as milestones are achieved', () => {
  const state = createEmptyState(true);
  state.dayLogs['2026-12-11'] = {
    date: '2026-12-11',
    completedHabitIds: state.habits.map((h) => h.id),
  };
  const xp = computeTotalXP(state);
  assert.ok(xp >= 12 * 25 + 50 + 3 * 40);

  const badges = computeBadges(state, '2026-12-11');
  assert.equal(badges.find((b) => b.id === 'first-spark')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'streak-7')?.unlocked, false);
});
