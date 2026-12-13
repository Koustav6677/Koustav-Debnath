import { useCallback, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AppState,
  DailyPlan,
  DailyPlanCategory,
  DailyPlanTask,
  Habit,
  MockTest,
  QuickNote,
  StudySession,
  Subject,
  SyllabusChapter,
  SyllabusStatus,
  UserProfile,
  WeakTopic,
} from '../types';
import {
  createEmptyState,
  createSeedState,
  loadAppState,
  saveAppState,
} from '../lib/storage';
import { getISTParts, isFutureDateKey } from '../lib/dateUtils';
import { canUseStreakFreezeThisWeek } from '../lib/gamification';

function fireCelebrationConfetti() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    confetti({
      particleCount: 80,
      spread: 68,
      origin: { y: 0.65 },
      colors: ['#2DD4BF', '#6366F1', '#F59E0B', '#A855F7'],
    });
  } catch {
    // Ignore canvas errors in headless environments
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadAppState();
    // Respect ?autostart=1 to skip onboarding cleanly for direct entry or tests
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' && !loaded.profile.onboardingComplete) {
        return {
          ...loaded,
          profile: { ...loaded.profile, onboardingComplete: true },
        };
      }
    }
    return loaded;
  });

  const [storageError, setStorageError] = useState<string | null>(null);
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.profile.theme]);

  // Persist state safely to localStorage
  useEffect(() => {
    const res = saveAppState(state);
    setStorageError(res.ok ? null : res.error ?? 'Storage write failed.');
  }, [state]);

  // Optional browser Notification API daily study reminder checker
  useEffect(() => {
    if (!state.profile.remindersEnabled || typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    let lastNotifiedDate = '';
    const checkInterval = window.setInterval(() => {
      if (Notification.permission !== 'granted') return;
      const ist = getISTParts();
      const hhmm = `${String(ist.hour).padStart(2, '0')}:${String(ist.minute).padStart(2, '0')}`;
      if (hhmm === state.profile.reminderTime && lastNotifiedDate !== ist.dateKey) {
        lastNotifiedDate = ist.dateKey;
        new Notification('JEE Streak Reminder', {
          body: 'Time to check off today’s habits and protect your study streak!',
          icon: '/pwa-192x192.png',
        });
      }
    }, 30_000);
    return () => window.clearInterval(checkInterval);
  }, [state.profile.remindersEnabled, state.profile.reminderTime]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const toggleHabitOnDate = useCallback((habitId: string, dateKey: string) => {
    const todayKey = getISTParts().dateKey;
    if (isFutureDateKey(dateKey, todayKey)) {
      return; // Tomorrow and future dates are locked
    }

    setState((prev) => {
      const existing = prev.dayLogs[dateKey] ?? { date: dateKey, completedHabitIds: [] };
      const has = existing.completedHabitIds.includes(habitId);
      const nextIds = has
        ? existing.completedHabitIds.filter((id) => id !== habitId)
        : [...existing.completedHabitIds, habitId];

      const activeHabits = prev.habits.filter((h) => !h.archived);
      const activeSet = new Set(activeHabits.map((h) => h.id));
      const doneActive = nextIds.filter((id) => activeSet.has(id)).length;

      let lastCelebratedDate = prev.lastCelebratedDate;
      if (
        !has &&
        dateKey === todayKey &&
        activeHabits.length > 0 &&
        doneActive >= activeHabits.length &&
        prev.lastCelebratedDate !== todayKey
      ) {
        lastCelebratedDate = todayKey;
        setTimeout(() => {
          fireCelebrationConfetti();
          setCelebrationBanner('100% Day Complete! +50 Bonus XP unlocked — unstoppable JEE momentum!');
        }, 40);
      }

      return {
        ...prev,
        lastCelebratedDate,
        dayLogs: {
          ...prev.dayLogs,
          [dateKey]: { ...existing, completedHabitIds: nextIds },
        },
      };
    });
  }, []);

  const updateWellness = useCallback(
    (dateKey: string, patch: { mood?: 1 | 2 | 3 | 4 | 5; sleepHours?: number }) => {
      const todayKey = getISTParts().dateKey;
      if (isFutureDateKey(dateKey, todayKey)) {
        return; // Tomorrow and future dates are locked
      }
      setState((prev) => {
        const existing = prev.dayLogs[dateKey] ?? { date: dateKey, completedHabitIds: [] };
        return {
          ...prev,
          dayLogs: {
            ...prev.dayLogs,
            [dateKey]: { ...existing, ...patch },
          },
        };
      });
    },
    []
  );

  const clearDayLogsForDate = useCallback((dateKey: string) => {
    setState((prev) => {
      const nextLogs = { ...prev.dayLogs };
      const existingPlan = prev.dayLogs[dateKey]?.dailyPlan;
      if (existingPlan) {
        // Keep today's saved morning plan intact when clearing habit checkmarks
        nextLogs[dateKey] = {
          date: dateKey,
          completedHabitIds: [],
          dailyPlan: existingPlan,
        };
      } else {
        delete nextLogs[dateKey];
      }
      return {
        ...prev,
        lastCelebratedDate: prev.lastCelebratedDate === dateKey ? undefined : prev.lastCelebratedDate,
        dayLogs: nextLogs,
      };
    });
  }, []);

  const saveDailyPlan = useCallback(
    (
      dateKey: string,
      payload: { focusGoal: string; routineNote?: string; tasks: DailyPlanTask[] }
    ) => {
      setState((prev) => {
        const existing = prev.dayLogs[dateKey] ?? { date: dateKey, completedHabitIds: [] };
        const nextPlan: DailyPlan = {
          focusGoal: payload.focusGoal.trim(),
          routineNote: payload.routineNote?.trim() || undefined,
          tasks: payload.tasks,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          lastDailyPlanPromptDate: dateKey,
          dayLogs: {
            ...prev.dayLogs,
            [dateKey]: {
              ...existing,
              dailyPlan: nextPlan,
            },
          },
        };
      });
    },
    []
  );

  const dismissDailyPlanPrompt = useCallback((dateKey: string) => {
    setState((prev) => ({
      ...prev,
      lastDailyPlanPromptDate: dateKey,
    }));
  }, []);

  const toggleDailyPlanTask = useCallback((dateKey: string, taskId: string) => {
    setState((prev) => {
      const existing = prev.dayLogs[dateKey];
      if (!existing?.dailyPlan) return prev;
      return {
        ...prev,
        dayLogs: {
          ...prev.dayLogs,
          [dateKey]: {
            ...existing,
            dailyPlan: {
              ...existing.dailyPlan,
              updatedAt: new Date().toISOString(),
              tasks: existing.dailyPlan.tasks.map((task) =>
                task.id === taskId ? { ...task, done: !task.done } : task
              ),
            },
          },
        },
      };
    });
  }, []);

  const addDailyPlanTask = useCallback(
    (
      dateKey: string,
      task: { text: string; category: DailyPlanCategory; timeSlot?: string }
    ) => {
      const clean = task.text.trim();
      if (!clean) return;
      setState((prev) => {
        const existing = prev.dayLogs[dateKey] ?? { date: dateKey, completedHabitIds: [] };
        const existingPlan: DailyPlan = existing.dailyPlan ?? {
          focusGoal: '',
          tasks: [],
          updatedAt: new Date().toISOString(),
        };
        const newTask: DailyPlanTask = {
          id: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          text: clean,
          category: task.category,
          timeSlot: task.timeSlot,
          done: false,
        };
        return {
          ...prev,
          lastDailyPlanPromptDate: dateKey,
          dayLogs: {
            ...prev.dayLogs,
            [dateKey]: {
              ...existing,
              dailyPlan: {
                ...existingPlan,
                updatedAt: new Date().toISOString(),
                tasks: [...existingPlan.tasks, newTask],
              },
            },
          },
        };
      });
    },
    []
  );

  const deleteDailyPlanTask = useCallback((dateKey: string, taskId: string) => {
    setState((prev) => {
      const existing = prev.dayLogs[dateKey];
      if (!existing?.dailyPlan) return prev;
      return {
        ...prev,
        dayLogs: {
          ...prev.dayLogs,
          [dateKey]: {
            ...existing,
            dailyPlan: {
              ...existing.dailyPlan,
              updatedAt: new Date().toISOString(),
              tasks: existing.dailyPlan.tasks.filter((task) => task.id !== taskId),
            },
          },
        },
      };
    });
  }, []);

  const clearDayLogsForMonth = useCallback((year: number, month: number) => {
    const prefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-`;
    setState((prev) => {
      const nextLogs: typeof prev.dayLogs = {};
      for (const [key, val] of Object.entries(prev.dayLogs)) {
        if (!key.startsWith(prefix)) {
          nextLogs[key] = val;
        }
      }
      return {
        ...prev,
        lastCelebratedDate: prev.lastCelebratedDate?.startsWith(prefix)
          ? undefined
          : prev.lastCelebratedDate,
        dayLogs: nextLogs,
      };
    });
  }, []);

  const clearAllDayLogs = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lastCelebratedDate: undefined,
      dayLogs: {},
    }));
  }, []);

  const applyStreakFreeze = useCallback((dateKey: string): boolean => {
    let applied = false;
    setState((prev) => {
      if (!canUseStreakFreezeThisWeek(prev.dayLogs, dateKey)) return prev;
      applied = true;
      const existing = prev.dayLogs[dateKey] ?? { date: dateKey, completedHabitIds: [] };
      return {
        ...prev,
        dayLogs: {
          ...prev.dayLogs,
          [dateKey]: { ...existing, streakFreezeUsed: true },
        },
      };
    });
    return applied;
  }, []);

  const addHabit = useCallback((habit: Omit<Habit, 'id' | 'order'>) => {
    setState((prev) => {
      const activeCount = prev.habits.filter((h) => !h.archived).length;
      if (activeCount >= 15) return prev;
      const next: Habit = {
        ...habit,
        id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        order: prev.habits.length,
      };
      return { ...prev, habits: [...prev.habits, next] };
    });
  }, []);

  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  }, []);

  const reorderHabits = useCallback((fromId: string, toId: string) => {
    setState((prev) => {
      const list = [...prev.habits].sort((a, b) => a.order - b.order);
      const fromIdx = list.findIndex((h) => h.id === fromId);
      const toIdx = list.findIndex((h) => h.id === toId);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return prev;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return {
        ...prev,
        habits: list.map((h, idx) => ({ ...h, order: idx })),
      };
    });
  }, []);

  const setExamDateOverride = useCallback((examId: string, dateIso: string) => {
    setState((prev) => ({
      ...prev,
      examOverrides: {
        ...prev.examOverrides,
        [examId]: {
          dateIso,
          status: 'confirmed',
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }, []);

  const clearExamDateOverride = useCallback((examId: string) => {
    setState((prev) => {
      const next = { ...prev.examOverrides };
      delete next[examId];
      return { ...prev, examOverrides: next };
    });
  }, []);

  const addStudySession = useCallback((session: Omit<StudySession, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      studySessions: [
        {
          ...session,
          id: `ss-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.studySessions,
      ],
    }));
  }, []);

  const deleteStudySession = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      studySessions: prev.studySessions.filter((s) => s.id !== id),
    }));
  }, []);

  const setSyllabusStatus = useCallback((id: string, status: SyllabusStatus) => {
    setState((prev) => ({
      ...prev,
      syllabus: prev.syllabus.map((c) => (c.id === id ? { ...c, status } : c)),
    }));
  }, []);

  const addSyllabusChapter = useCallback(
    (chapter: Omit<SyllabusChapter, 'id'>) => {
      setState((prev) => ({
        ...prev,
        syllabus: [
          ...prev.syllabus,
          { ...chapter, id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
        ],
      }));
    },
    []
  );

  const editSyllabusChapter = useCallback((id: string, patch: Partial<SyllabusChapter>) => {
    setState((prev) => ({
      ...prev,
      syllabus: prev.syllabus.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteSyllabusChapter = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      syllabus: prev.syllabus.filter((c) => c.id !== id),
    }));
  }, []);

  const addMockTest = useCallback((mock: Omit<MockTest, 'id'>) => {
    setState((prev) => ({
      ...prev,
      mockTests: [
        ...prev.mockTests,
        { ...mock, id: `mt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    }));
  }, []);

  const deleteMockTest = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mockTests: prev.mockTests.filter((m) => m.id !== id),
    }));
  }, []);

  const addWeakTopic = useCallback((topic: Omit<WeakTopic, 'id'>) => {
    setState((prev) => ({
      ...prev,
      weakTopics: [
        { ...topic, id: `wt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
        ...prev.weakTopics,
      ],
    }));
  }, []);

  const toggleWeakTopicResolved = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      weakTopics: prev.weakTopics.map((w) =>
        w.id === id ? { ...w, resolved: !w.resolved } : w
      ),
    }));
  }, []);

  const deleteWeakTopic = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      weakTopics: prev.weakTopics.filter((w) => w.id !== id),
    }));
  }, []);

  const addQuickNote = useCallback((note: Omit<QuickNote, 'id' | 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      quickNotes: [
        {
          ...note,
          id: `qn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          updatedAt: new Date().toISOString(),
        },
        ...prev.quickNotes,
      ],
    }));
  }, []);

  const deleteQuickNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quickNotes: prev.quickNotes.filter((n) => n.id !== id),
    }));
  }, []);

  const toggleDemoSeed = useCallback((enable: boolean) => {
    setState((prev) => {
      const next = enable ? createSeedState(true) : createEmptyState(true);
      return {
        ...next,
        profile: {
          ...next.profile,
          name: prev.profile.name,
          targetExam: prev.profile.targetExam,
          targetGoal: prev.profile.targetGoal,
          dailyStudyGoalHours: prev.profile.dailyStudyGoalHours,
          language: prev.profile.language,
          theme: prev.profile.theme,
          anonymousHandle: prev.profile.anonymousHandle,
          onboardingComplete: true,
          demoSeedEnabled: enable,
        },
      };
    });
  }, []);

  const replaceState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = createEmptyState(true);
    setState((prev) => ({
      ...fresh,
      profile: {
        ...fresh.profile,
        theme: prev.profile.theme,
        language: prev.profile.language,
      },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (payload: {
      name: string;
      targetExam: UserProfile['targetExam'];
      selectedHabitIds: string[];
      dailyStudyGoalHours: number;
      useSeedData: boolean;
    }) => {
      setState((prev) => {
        const base = payload.useSeedData ? createSeedState(true) : createEmptyState(true);
        const filteredHabits = base.habits
          .filter((h) => payload.selectedHabitIds.includes(h.id))
          .map((h, i) => ({ ...h, order: i }));
        return {
          ...base,
          habits: filteredHabits.length > 0 ? filteredHabits : base.habits,
          profile: {
            ...base.profile,
            name: payload.name.trim() || 'Aspirant',
            targetExam: payload.targetExam,
            dailyStudyGoalHours: payload.dailyStudyGoalHours,
            language: prev.profile.language,
            theme: prev.profile.theme,
            onboardingComplete: true,
            demoSeedEnabled: payload.useSeedData,
          },
        };
      });
    },
    []
  );

  const updateWeakTopicDate = useCallback((id: string, reviseOn: string) => {
    setState((prev) => ({
      ...prev,
      weakTopics: prev.weakTopics.map((w) => (w.id === id ? { ...w, reviseOn } : w)),
    }));
  }, []);

  const updateSubjectTarget = useCallback((_subject: Subject) => {}, []);

  return {
    state,
    storageError,
    celebrationBanner,
    dismissCelebration: () => setCelebrationBanner(null),
    updateProfile,
    toggleHabitOnDate,
    updateWellness,
    clearDayLogsForDate,
    clearDayLogsForMonth,
    clearAllDayLogs,
    saveDailyPlan,
    dismissDailyPlanPrompt,
    toggleDailyPlanTask,
    addDailyPlanTask,
    deleteDailyPlanTask,
    applyStreakFreeze,
    addHabit,
    updateHabit,
    deleteHabit,
    reorderHabits,
    setExamDateOverride,
    clearExamDateOverride,
    addStudySession,
    deleteStudySession,
    setSyllabusStatus,
    addSyllabusChapter,
    editSyllabusChapter,
    deleteSyllabusChapter,
    addMockTest,
    deleteMockTest,
    addWeakTopic,
    toggleWeakTopicResolved,
    updateWeakTopicDate,
    deleteWeakTopic,
    addQuickNote,
    deleteQuickNote,
    toggleDemoSeed,
    replaceState,
    resetAllData,
    completeOnboarding,
    updateSubjectTarget,
  };
}
