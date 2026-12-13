import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Edit3,
  Eraser,
  Flame,
  Plus,
  Quote,
  Snowflake,
  Sparkles,
  Sunrise,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { AppState, DailyPlanCategory, Exam, NavPage } from '../types';
import { ExamCountdownStrip } from '../components/ExamCountdownStrip';
import { ProgressRing } from '../components/ProgressRing';
import {
  canUseStreakFreezeThisWeek,
  computeStreaks,
  computeTotalXP,
  getDailyQuestHabitIds,
  getLevelInfo,
} from '../lib/gamification';
import { addDaysToDateKey, getISTParts } from '../lib/dateUtils';
import { getDailyPlanProgress } from '../lib/dailyPlan';
import { MOTIVATIONAL_QUOTES } from '../data/defaults';
import { t } from '../data/i18n';

interface DashboardPageProps {
  state: AppState;
  exams: Exam[];
  nowMs: number;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onClearToday: (dateKey: string) => void;
  onApplyStreakFreeze: (dateKey: string) => boolean;
  onSaveExamDate: (examId: string, dateIso: string) => void;
  onResetExamDate: (examId: string) => void;
  onOpenMorningPlan: () => void;
  onToggleDailyPlanTask: (dateKey: string, taskId: string) => void;
  onAddDailyPlanTask: (
    dateKey: string,
    task: { text: string; category: DailyPlanCategory; timeSlot?: string }
  ) => void;
  onDeleteDailyPlanTask: (dateKey: string, taskId: string) => void;
  onNavigate: (page: NavPage) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  state,
  exams,
  nowMs,
  onToggleHabit,
  onClearToday,
  onApplyStreakFreeze,
  onSaveExamDate,
  onResetExamDate,
  onOpenMorningPlan,
  onToggleDailyPlanTask,
  onAddDailyPlanTask,
  onDeleteDailyPlanTask,
  onNavigate,
}) => {
  const lang = state.profile.language;
  const ist = getISTParts(nowMs);
  const todayKey = ist.dateKey;
  const [confirmClearToday, setConfirmClearToday] = useState(false);
  const [quickTaskText, setQuickTaskText] = useState('');
  const [quickTaskCategory, setQuickTaskCategory] = useState<DailyPlanCategory>('Physics');

  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [state.habits]
  );

  const todayLog = state.dayLogs[todayKey];
  const completedTodaySet = useMemo(
    () => new Set(todayLog?.completedHabitIds ?? []),
    [todayLog]
  );

  const completedCount = activeHabits.filter((h) => completedTodaySet.has(h.id)).length;
  const todayPct = activeHabits.length > 0 ? Math.round((completedCount / activeHabits.length) * 100) : 0;

  const { currentStreak, bestStreak } = useMemo(
    () => computeStreaks(state.dayLogs, activeHabits, todayKey),
    [state.dayLogs, activeHabits, todayKey]
  );

  const xp = useMemo(() => computeTotalXP(state), [state]);
  const level = useMemo(() => getLevelInfo(xp), [xp]);
  const questIds = useMemo(
    () => new Set(getDailyQuestHabitIds(activeHabits, todayKey)),
    [activeHabits, todayKey]
  );
  const freezeAvailable = useMemo(
    () => canUseStreakFreezeThisWeek(state.dayLogs, todayKey),
    [state.dayLogs, todayKey]
  );

  // This week's study hours (last 7 IST days)
  const weeklyStudyData = useMemo(() => {
    const days: Array<{ label: string; hours: number }> = [];
    let totalMin = 0;
    for (let i = 6; i >= 0; i--) {
      const dk = addDaysToDateKey(todayKey, -i);
      const mins = state.studySessions
        .filter((s) => s.date === dk)
        .reduce((acc, s) => acc + s.minutes, 0);
      totalMin += mins;
      days.push({
        label: dk.slice(8),
        hours: Number((mins / 60).toFixed(1)),
      });
    }
    return { days, totalHours: Number((totalMin / 60).toFixed(1)) };
  }, [state.studySessions, todayKey]);

  // Syllabus completion stats
  const syllabusStats = useMemo(() => {
    const total = state.syllabus.length;
    const revised = state.syllabus.filter((c) => c.status === 'revised').length;
    const inProgress = state.syllabus.filter((c) => c.status === 'in_progress').length;
    const pct = total > 0 ? Math.round(((revised + inProgress * 0.4) / total) * 100) : 0;

    const bySubject = (['Physics', 'Chemistry', 'Maths'] as const).map((sub) => {
      const items = state.syllabus.filter((c) => c.subject === sub);
      const rev = items.filter((c) => c.status === 'revised').length;
      return {
        subject: sub,
        pct: items.length > 0 ? Math.round((rev / items.length) * 100) : 0,
        revised: rev,
        total: items.length,
      };
    });
    return { total, revised, inProgress, pct, bySubject };
  }, [state.syllabus]);

  const latestMock = state.mockTests.length > 0 ? state.mockTests[state.mockTests.length - 1] : null;
  const prevMock = state.mockTests.length > 1 ? state.mockTests[state.mockTests.length - 2] : null;

  const quoteIndex = (ist.day + ist.month * 3) % MOTIVATIONAL_QUOTES.length;
  const quote = MOTIVATIONAL_QUOTES[quoteIndex];

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {todayKey} · IST (Asia/Kolkata) · {state.profile.targetGoal}
          </p>
          <h1 className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {lang === 'bn' ? `স্বাগতম, ${state.profile.name}` : `Welcome back, ${state.profile.name}`}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('tracker')}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
        >
          Open Monthly Grid →
        </button>
      </div>

      {/* 1. Exam Countdown Cards */}
      <ExamCountdownStrip
        exams={exams}
        nowMs={nowMs}
        lang={lang}
        compact
        onSaveExamDate={onSaveExamDate}
        onResetExamDate={onResetExamDate}
        onOpenExamsPage={() => onNavigate('exams')}
      />

      {/* 1B. Today's Morning Plan & Routine */}
      {(() => {
        const plan = todayLog?.dailyPlan;
        const planStats = getDailyPlanProgress(plan);
        const hasPlan =
          Boolean(plan?.focusGoal?.trim()) ||
          (plan?.tasks.length ?? 0) > 0 ||
          Boolean(plan?.routineNote?.trim());

        const handleQuickAdd = (e: React.FormEvent) => {
          e.preventDefault();
          if (!quickTaskText.trim()) return;
          onAddDailyPlanTask(todayKey, {
            text: quickTaskText.trim(),
            category: quickTaskCategory,
          });
          setQuickTaskText('');
        };

        return (
          <section
            aria-label={t(lang, 'todayPlanTitle')}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300">
                  <Sunrise className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {t(lang, 'todayPlanTitle')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {hasPlan && planStats.total > 0 ? (
                      <>
                        <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                          {planStats.done}/{planStats.total}
                        </span>{' '}
                        routine tasks done ({planStats.pct}%)
                      </>
                    ) : (
                      t(lang, 'whatsYourPlanToday')
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenMorningPlan}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-teal-400/30 dark:bg-teal-950/35 dark:text-teal-300 dark:hover:bg-teal-950/60 whitespace-nowrap shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                {hasPlan ? t(lang, 'editTodayPlan') : t(lang, 'setTodayPlan')}
              </button>
            </div>

            {!hasPlan ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3.5 dark:border-slate-700">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {t(lang, 'noPlanYet')}
                </p>
                <button
                  type="button"
                  onClick={onOpenMorningPlan}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap"
                >
                  {t(lang, 'setTodayPlan')}
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3.5">
                {plan?.focusGoal && (
                  <div className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-[#0B1020]/70">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {t(lang, 'mainFocusLabel')}
                    </div>
                    <div className="mt-0.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                      {plan.focusGoal}
                    </div>
                    {plan.routineNote && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-teal-300" aria-hidden="true" />
                        <span>{plan.routineNote}</span>
                      </div>
                    )}
                  </div>
                )}

                {!plan?.focusGoal && plan?.routineNote && (
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs text-slate-700 dark:bg-[#0B1020]/70 dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-teal-300" aria-hidden="true" />
                    <span>{plan.routineNote}</span>
                  </div>
                )}

                {plan && plan.tasks.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {plan.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                          task.done
                            ? 'border-teal-400/50 bg-teal-50/70 dark:border-teal-400/35 dark:bg-teal-950/30'
                            : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-[#0B1020]/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleDailyPlanTask(todayKey, task.id)}
                          aria-pressed={task.done}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              task.done
                                ? 'animate-tick-pop border-teal-500 bg-teal-500 text-slate-950'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {task.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`truncate text-sm font-medium ${
                                task.done
                                  ? 'text-slate-500 line-through dark:text-slate-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {task.text}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {task.category}
                              {task.timeSlot ? ` · ${task.timeSlot}` : ''}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDailyPlanTask(todayKey, task.id)}
                          aria-label={`Delete task ${task.text}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Add Task inline */}
                <form onSubmit={handleQuickAdd} className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={quickTaskText}
                    onChange={(e) => setQuickTaskText(e.target.value)}
                    placeholder={t(lang, 'routineTaskPlaceholder')}
                    aria-label="Quick add routine task"
                    className="min-w-[180px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:border-slate-800 dark:bg-[#0B1020] dark:text-white dark:focus:border-teal-400 dark:focus:bg-[#0E1528]"
                  />
                  <select
                    aria-label="Quick task subject"
                    value={quickTaskCategory}
                    onChange={(e) => setQuickTaskCategory(e.target.value as DailyPlanCategory)}
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#0B1020] dark:text-slate-200"
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Maths">Maths</option>
                    <option value="Revision">Revision</option>
                    <option value="General">General</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(lang, 'addTask')}
                  </button>
                </form>
              </div>
            )}
          </section>
        );
      })()}

      {/* 2. Today's Habits Checklist + Progress Ring & 3. Streak & XP */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {t(lang, 'todayHabits')}
                </h2>
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearToday(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300/70 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-300 dark:hover:bg-rose-950/60"
                  >
                    <Eraser className="h-3 w-3" aria-hidden="true" />
                    {t(lang, 'clearToday')}
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                  {completedCount}/{activeHabits.length}
                </span>{' '}
                done today · Tap to check off · ★ indicates Daily Quest (+40 XP)
              </p>
            </div>
            <ProgressRing
              percent={todayPct}
              size={76}
              strokeWidth={7}
              sublabel="Today"
              accentColor={todayPct === 100 ? '#2DD4BF' : '#6366F1'}
            />
          </div>

          {activeHabits.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No active habits yet. Add your first JEE routine in the Tracker.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Add Habits
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeHabits.map((habit) => {
                const done = completedTodaySet.has(habit.id);
                const isQuest = questIds.has(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit(habit.id, todayKey)}
                    aria-pressed={done}
                    className={`flex min-h-[48px] items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      done
                        ? 'border-teal-400/50 bg-teal-50/70 dark:border-teal-400/35 dark:bg-teal-950/30'
                        : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 dark:border-slate-800 dark:bg-[#0B1020]/60 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="text-base" aria-hidden="true">
                        {habit.emoji}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`truncate text-sm font-medium ${
                            done
                              ? 'text-slate-500 line-through dark:text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {habit.name}
                          {isQuest && (
                            <span
                              className="ml-1.5 text-amber-500"
                              title="Daily Quest (+40 bonus XP)"
                            >
                              ★
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {habit.target}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-transform ${
                        done
                          ? 'animate-tick-pop border-teal-500 bg-teal-500 text-slate-950'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {done && <Check className="h-4 w-4 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Streak & XP */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {t(lang, 'streakAndXp')}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('insights')}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-teal-300"
              >
                Badges & Quest →
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-amber-50/80 p-4 dark:bg-amber-500/10">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <Flame className="h-5 w-5 animate-flame" aria-hidden="true" />
                  <span className="text-xs font-semibold">{t(lang, 'currentStreak')}</span>
                </div>
                <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {currentStreak}
                  <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">
                    days
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-indigo-50/80 p-4 dark:bg-indigo-500/10">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-300">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold">{t(lang, 'bestStreak')}</span>
                </div>
                <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {bestStreak}
                  <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">
                    days
                  </span>
                </div>
              </div>
            </div>

            {/* Level Progress */}
            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Level {level.index + 1} · {level.name}
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-indigo-600 dark:text-teal-300">
                  {level.xp} XP {level.nextXp ? `/ ${level.nextXp}` : '(MAX)'}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-teal-400 transition-all duration-500"
                  style={{ width: `${level.progressPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Rookie → Grinder → Rank Hunter → Topper → IIT Legend
              </p>
            </div>
          </div>

          {/* Streak Freeze Action */}
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-800 dark:bg-[#0B1020]">
            <div className="flex items-center gap-2.5">
              <Snowflake className="h-4 w-4 text-sky-500 shrink-0" aria-hidden="true" />
              <div className="text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {t(lang, 'streakFreeze')} (1/week)
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  {todayLog?.streakFreezeUsed
                    ? 'Active for today'
                    : freezeAvailable
                    ? 'Ready to protect today if sick/exam day'
                    : 'Used this week'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!freezeAvailable || Boolean(todayLog?.streakFreezeUsed)}
              onClick={() => onApplyStreakFreeze(todayKey)}
              className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-40 whitespace-nowrap"
            >
              {todayLog?.streakFreezeUsed ? 'Protected' : 'Use Freeze'}
            </button>
          </div>
        </section>
      </div>

      {/* 4. This Week's Study Hours · 5. Syllabus Completion · 6. Latest Mock Score */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Study Hours */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-teal-500" aria-hidden="true" />
              {t(lang, 'weeklyStudyHours')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('study')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-teal-300"
            >
              Log →
            </button>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {weeklyStudyData.totalHours}h
            <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
              / {state.profile.dailyStudyGoalHours * 7}h weekly target
            </span>
          </div>
          <div className="mt-3 h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyStudyData.days}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(99,102,241,0.12)' }}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="hours" fill="#6366F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Syllabus Completion */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              {t(lang, 'syllabusProgress')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('study')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-teal-300"
            >
              Update →
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {syllabusStats.pct}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {syllabusStats.revised} revised · {syllabusStats.inProgress} in progress
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {syllabusStats.bySubject.map((sub) => (
              <div key={sub.subject}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {sub.subject}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {sub.revised}/{sub.total} ({sub.pct}%)
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-400"
                    style={{ width: `${sub.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Latest Mock Score */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-500" aria-hidden="true" />
              {t(lang, 'latestMock')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('study')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-teal-300"
            >
              Mocks →
            </button>
          </div>

          {latestMock ? (
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {latestMock.total}
                  <span className="text-sm font-normal text-slate-500">/{latestMock.maxMarks}</span>
                </span>
                {latestMock.percentile !== undefined && (
                  <span className="text-xs font-semibold text-teal-600 dark:text-teal-300">
                    {latestMock.percentile}%ile
                  </span>
                )}
                {prevMock && prevMock.maxMarks === latestMock.maxMarks && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                      latestMock.total >= prevMock.total ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    <TrendingUp className="h-3 w-3" />
                    {latestMock.total >= prevMock.total ? '+' : ''}
                    {latestMock.total - prevMock.total}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                {latestMock.name} · {latestMock.date}
              </p>
              <div className="mt-3 flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                <span>P: {latestMock.physics}</span>
                <span>·</span>
                <span>C: {latestMock.chemistry}</span>
                <span>·</span>
                <span>M: {latestMock.maths}</span>
              </div>
              {latestMock.mistakesNote && (
                <p className="mt-3 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  Fix next: {latestMock.mistakesNote}
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              No mock tests logged yet. Record your first NTA or WBJEE mock to track score momentum.
            </div>
          )}
        </section>
      </div>

      {/* 7. Motivational Quote of the Day */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
        <div className="flex items-start gap-3">
          <Quote className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500 dark:text-teal-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t(lang, 'dailyQuote')}
            </p>
            <blockquote className="mt-1 text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              &ldquo;{lang === 'bn' ? quote.bn : quote.en}&rdquo;
            </blockquote>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">— {quote.author}</p>
          </div>
        </div>
      </section>

      {confirmClearToday && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-today-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111930]">
            <h3
              id="clear-today-dialog-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t(lang, 'clearToday')}?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Uncheck all habits completed on {todayKey}? Past days stay untouched.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearToday(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearToday(todayKey);
                  setConfirmClearToday(false);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
              >
                {t(lang, 'clearToday')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
