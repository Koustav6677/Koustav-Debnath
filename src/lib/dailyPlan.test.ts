import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDailyPlanProgress,
  getGreetingPeriod,
  getUnfinishedTasksFromYesterday,
  shouldPromptDailyPlan,
} from './dailyPlan';
import { DayLog } from '../types';

test('getGreetingPeriod classifies IST hours into morning, afternoon, and evening', () => {
  assert.equal(getGreetingPeriod(5), 'morning');
  assert.equal(getGreetingPeriod(11), 'morning');
  assert.equal(getGreetingPeriod(12), 'afternoon');
  assert.equal(getGreetingPeriod(16), 'afternoon');
  assert.equal(getGreetingPeriod(17), 'evening');
  assert.equal(getGreetingPeriod(23), 'evening');
  assert.equal(getGreetingPeriod(1), 'evening');
});

test('shouldPromptDailyPlan opens automatically on a fresh day and resets on next morning', () => {
  // Never prompt before onboarding finishes
  assert.equal(
    shouldPromptDailyPlan({
      onboardingComplete: false,
      todayKey: '2026-12-13',
    }),
    false
  );

  // Fresh day after onboarding -> prompts automatically
  assert.equal(
    shouldPromptDailyPlan({
      onboardingComplete: true,
      todayKey: '2026-12-13',
    }),
    true
  );

  // Dismissed or saved today -> does not nag again today
  assert.equal(
    shouldPromptDailyPlan({
      onboardingComplete: true,
      todayKey: '2026-12-13',
      lastDailyPlanPromptDate: '2026-12-13',
    }),
    false
  );

  // Already has a saved plan for today -> does not auto-prompt
  const savedLog: DayLog = {
    date: '2026-12-13',
    completedHabitIds: [],
    dailyPlan: {
      focusGoal: 'Finish Electrostatics PYQs',
      tasks: [],
      updatedAt: '2026-12-13T01:00:00Z',
    },
  };
  assert.equal(
    shouldPromptDailyPlan({
      onboardingComplete: true,
      todayKey: '2026-12-13',
      todayLog: savedLog,
    }),
    false
  );

  // Next morning arrives (2026-12-14) -> prompts automatically again!
  assert.equal(
    shouldPromptDailyPlan({
      onboardingComplete: true,
      todayKey: '2026-12-14',
      lastDailyPlanPromptDate: '2026-12-13',
      todayLog: undefined,
    }),
    true
  );
});

test('getUnfinishedTasksFromYesterday returns only unchecked tasks from the previous day', () => {
  const dayLogs: Record<string, DayLog> = {
    '2026-12-12': {
      date: '2026-12-12',
      completedHabitIds: [],
      dailyPlan: {
        focusGoal: 'Electrostatics + Calculus',
        updatedAt: '2026-12-12T02:00:00Z',
        tasks: [
          { id: 't1', text: 'Solve 20 Physics PYQs', category: 'Physics', done: true },
          { id: 't2', text: 'Revise Organic GOC notes', category: 'Chemistry', done: false },
          { id: 't3', text: 'Maths Integration drill', category: 'Maths', done: false },
        ],
      },
    },
  };

  const unfinished = getUnfinishedTasksFromYesterday(dayLogs, '2026-12-13');
  assert.equal(unfinished.length, 2);
  assert.deepEqual(
    unfinished.map((t) => t.id),
    ['t2', 't3']
  );
});

test('getDailyPlanProgress calculates done, total, and percentage accurately', () => {
  assert.deepEqual(getDailyPlanProgress(undefined), { done: 0, total: 0, pct: 0 });
  assert.deepEqual(
    getDailyPlanProgress({
      focusGoal: 'Mock test day',
      updatedAt: '2026-12-13T02:00:00Z',
      tasks: [
        { id: '1', text: 'Task A', category: 'Physics', done: true },
        { id: '2', text: 'Task B', category: 'Maths', done: false },
        { id: '3', text: 'Task C', category: 'Chemistry', done: true },
      ],
    }),
    { done: 2, total: 3, pct: 67 }
  );
});
