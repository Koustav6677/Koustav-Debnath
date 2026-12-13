import React, { memo, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Edit2,
  Eraser,
  GripVertical,
  Lock,
  Plus,
  Trash2,
  Flame,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppState, DayLog, Habit } from '../types';
import {
  MONTH_FULL_NAMES,
  MONTH_SHORT_NAMES,
  SHORT_WEEKDAYS,
  formatDateKey,
  getDayOfWeekForDateKey,
  getDaysInMonth,
  getISTParts,
  getWeekGroupsForMonth,
  isFutureDateKey,
} from '../lib/dateUtils';
import { computeStreaks } from '../lib/gamification';
import { HABIT_COLORS, HABIT_EMOJIS } from '../data/defaults';
import { ProgressRing } from '../components/ProgressRing';
import { t } from '../data/i18n';

const MOOD_EMOJIS: Array<{ val: 1 | 2 | 3 | 4 | 5; emoji: string; label: string }> = [
  { val: 1, emoji: '😫', label: 'Struggling' },
  { val: 2, emoji: '😕', label: 'Low' },
  { val: 3, emoji: '😐', label: 'Okay' },
  { val: 4, emoji: '🙂', label: 'Focused' },
  { val: 5, emoji: '🔥', label: 'Locked In' },
];

interface HabitRowProps {
  habit: Habit;
  days: number[];
  year: number;
  month: number;
  todayKey: string;
  dayLogs: Record<string, DayLog>;
  onToggle: (habitId: string, dateKey: string) => void;
  onEdit: (habit: Habit) => void;
  onArchive: (habit: Habit) => void;
  onDelete: (id: string) => void;
  onDragStart: (id: string) => void;
  onDropOn: (targetId: string) => void;
}

const MemoHabitRow = memo<HabitRowProps>(
  ({
    habit,
    days,
    year,
    month,
    todayKey,
    dayLogs,
    onToggle,
    onEdit,
    onArchive,
    onDelete,
    onDragStart,
    onDropOn,
  }) => {
    return (
      <tr
        draggable
        onDragStart={() => onDragStart(habit.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => onDropOn(habit.id)}
        className="group border-b border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-slate-800/70 dark:hover:bg-slate-800/30"
      >
        {/* Sticky Left Column */}
        <td className="sticky left-0 z-10 min-w-[215px] max-w-[240px] border-r border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#111930] group-hover:bg-slate-50 dark:group-hover:bg-[#16203b]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <GripVertical
                className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-400"
                aria-hidden="true"
              />
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: habit.color }}
                aria-hidden="true"
              />
              <span className="text-sm shrink-0" aria-hidden="true">
                {habit.emoji}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {habit.name}
                </div>
                <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {habit.target}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5 opacity-75 group-hover:opacity-100">
              <button
                type="button"
                onClick={() => onEdit(habit)}
                aria-label={`Edit ${habit.name}`}
                className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <Edit2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onArchive(habit)}
                aria-label={`Archive ${habit.name}`}
                className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-amber-600 dark:hover:bg-slate-700"
              >
                <Archive className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(habit.id)}
                aria-label={`Delete ${habit.name}`}
                className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        </td>

        {/* Day Cells */}
        {days.map((day) => {
          const dk = formatDateKey(year, month, day);
          const isToday = dk === todayKey;
          const isFuture = isFutureDateKey(dk, todayKey);
          const done = !isFuture && Boolean(dayLogs[dk]?.completedHabitIds.includes(habit.id));

          return (
            <td
              key={day}
              className={`p-1 text-center ${
                isToday ? 'bg-indigo-50/70 dark:bg-indigo-500/15' : ''
              } ${isFuture ? 'bg-slate-100/40 dark:bg-[#070B16]/60' : ''}`}
            >
              <button
                type="button"
                disabled={isFuture}
                aria-disabled={isFuture}
                onClick={() => {
                  if (!isFuture) onToggle(habit.id, dk);
                }}
                title={
                  isFuture
                    ? `Locked (${dk}) — tomorrow and future dates unlock automatically on that day (IST)`
                    : `${habit.name} on ${dk}`
                }
                aria-label={
                  isFuture
                    ? `${habit.name} on ${dk}: locked future date`
                    : `${habit.name} on ${dk}: ${done ? 'completed' : 'not completed'}`
                }
                aria-pressed={isFuture ? undefined : done}
                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition-all ${
                  isFuture
                    ? 'cursor-not-allowed border-slate-200/70 bg-slate-100/80 text-slate-400 dark:border-slate-800/70 dark:bg-[#080C18] dark:text-slate-600'
                    : done
                    ? 'animate-tick-pop border-transparent text-slate-950 shadow-xs'
                    : 'border-slate-200 bg-slate-50/60 hover:border-indigo-400 dark:border-slate-700/80 dark:bg-[#0B1020]'
                }`}
                style={!isFuture && done ? { backgroundColor: habit.color } : undefined}
              >
                {isFuture ? (
                  <Lock className="h-3 w-3 opacity-65" aria-hidden="true" />
                ) : (
                  done && <Check className="h-3.5 w-3.5 stroke-[3] text-white" />
                )}
              </button>
            </td>
          );
        })}
      </tr>
    );
  }
);

MemoHabitRow.displayName = 'MemoHabitRow';

interface TrackerPageProps {
  state: AppState;
  nowMs: number;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onUpdateWellness: (dateKey: string, patch: { mood?: 1 | 2 | 3 | 4 | 5; sleepHours?: number }) => void;
  onClearToday: (dateKey: string) => void;
  onClearMonth: (year: number, month: number) => void;
  onClearAllLogs: () => void;
  onAddHabit: (habit: Omit<Habit, 'id' | 'order'>) => void;
  onUpdateHabit: (id: string, patch: Partial<Habit>) => void;
  onDeleteHabit: (id: string) => void;
  onReorderHabits: (fromId: string, toId: string) => void;
}

export const TrackerPage: React.FC<TrackerPageProps> = ({
  state,
  nowMs,
  onToggleHabit,
  onUpdateWellness,
  onClearToday,
  onClearMonth,
  onClearAllLogs,
  onAddHabit,
  onUpdateHabit,
  onDeleteHabit,
  onReorderHabits,
}) => {
  const lang = state.profile.language;
  const ist = getISTParts(nowMs);
  const todayKey = ist.dateKey;

  const [selectedYear, setSelectedYear] = useState(ist.year);
  const [selectedMonth, setSelectedMonth] = useState(ist.month);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  // Add / Edit Habit Modal state
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [hName, setHName] = useState('');
  const [hTarget, setHTarget] = useState('1 hr');
  const [hEmoji, setHEmoji] = useState('🎯');
  const [hColor, setHColor] = useState(HABIT_COLORS[0]);

  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [state.habits]
  );
  const archivedHabits = useMemo(
    () => state.habits.filter((h) => h.archived),
    [state.habits]
  );

  const daysInMonth = useMemo(
    () => getDaysInMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );
  const daysArray = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );
  const weekGroups = useMemo(
    () => getWeekGroupsForMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  // Header Stat Cards
  const todayDoneCount = useMemo(() => {
    const doneIds = new Set(state.dayLogs[todayKey]?.completedHabitIds ?? []);
    return activeHabits.filter((h) => doneIds.has(h.id)).length;
  }, [state.dayLogs, todayKey, activeHabits]);

  const todayPct =
    activeHabits.length > 0 ? Math.round((todayDoneCount / activeHabits.length) * 100) : 0;

  const { currentStreak, bestStreak } = useMemo(
    () => computeStreaks(state.dayLogs, activeHabits, todayKey),
    [state.dayLogs, activeHabits, todayKey]
  );

  // Charts Data: Daily Progress, Weekly Progress, Habit Analysis, Wellness
  const dailyChartData = useMemo(() => {
    const activeSet = new Set(activeHabits.map((h) => h.id));
    return daysArray.map((day) => {
      const dk = formatDateKey(selectedYear, selectedMonth, day);
      const log = state.dayLogs[dk];
      const done = log ? log.completedHabitIds.filter((id) => activeSet.has(id)).length : 0;
      const pct = activeHabits.length > 0 ? Math.round((done / activeHabits.length) * 100) : 0;
      return {
        day: String(day),
        pct,
        mood: log?.mood ?? null,
        sleep: log?.sleepHours ?? null,
      };
    });
  }, [daysArray, selectedYear, selectedMonth, state.dayLogs, activeHabits]);

  const weeklyChartData = useMemo(() => {
    return weekGroups.map((wg) => {
      const vals = wg.days.map((d) => dailyChartData[d - 1]?.pct ?? 0);
      const avg = vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
      return { week: wg.label, avgPct: avg };
    });
  }, [weekGroups, dailyChartData]);

  const habitAnalysis = useMemo(() => {
    const isCurrentMonth = selectedYear === ist.year && selectedMonth === ist.month;
    const goal = isCurrentMonth ? Math.max(1, ist.day) : daysInMonth;
    return activeHabits.map((habit) => {
      let actual = 0;
      for (const day of daysArray) {
        const dk = formatDateKey(selectedYear, selectedMonth, day);
        if (state.dayLogs[dk]?.completedHabitIds.includes(habit.id)) {
          actual += 1;
        }
      }
      const pct = goal > 0 ? Math.min(100, Math.round((actual / goal) * 100)) : 0;
      return { habit, goal, actual, pct };
    });
  }, [activeHabits, daysArray, selectedYear, selectedMonth, state.dayLogs, daysInMonth, ist.year, ist.month, ist.day]);

  const openAddModal = () => {
    setEditingHabit(null);
    setHName('');
    setHTarget('1 hr');
    setHEmoji('🎯');
    setHColor(HABIT_COLORS[activeHabits.length % HABIT_COLORS.length]);
    setHabitModalOpen(true);
  };

  const openEditModal = (h: Habit) => {
    setEditingHabit(h);
    setHName(h.name);
    setHTarget(h.target);
    setHEmoji(h.emoji);
    setHColor(h.color);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hName.trim()) return;
    if (editingHabit) {
      onUpdateHabit(editingHabit.id, {
        name: hName.trim(),
        target: hTarget.trim() || 'Daily',
        emoji: hEmoji,
        color: hColor,
      });
    } else {
      onAddHabit({
        name: hName.trim(),
        target: hTarget.trim() || 'Daily',
        emoji: hEmoji,
        color: hColor,
      });
    }
    setHabitModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header + Month/Year Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'monthlyTrackerTitle')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {MONTH_FULL_NAMES[selectedMonth - 1]} {selectedYear} · {daysInMonth} days · Drag habits to reorder ·{' '}
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {t(lang, 'lockedFutureDate')}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select Year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#111930] dark:text-white"
          >
            {[2026, 2027, 2028].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-300 dark:hover:bg-rose-950/60 whitespace-nowrap"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            {t(lang, 'clearAll')}
          </button>

          <button
            type="button"
            onClick={openAddModal}
            disabled={activeHabits.length >= 15}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t(lang, 'addHabit')} ({activeHabits.length}/15)
          </button>
        </div>
      </div>

      {/* Jan–Dec Month Tab Strip */}
      <div
        role="tablist"
        aria-label="Select Month"
        className="flex gap-1.5 overflow-x-auto pb-1 tracker-scroll"
      >
        {MONTH_SHORT_NAMES.map((mName, idx) => {
          const mNum = idx + 1;
          const active = mNum === selectedMonth;
          return (
            <button
              key={mName}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedMonth(mNum)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-indigo-600 text-white dark:bg-teal-400 dark:text-slate-950'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:border-slate-800 dark:bg-[#111930] dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {mName}
            </button>
          );
        })}
      </div>

      {/* Header Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111930]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'totalHabits')}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {activeHabits.length}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111930]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'completedToday')}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-teal-600 dark:text-teal-300">
            {todayDoneCount}/{activeHabits.length}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111930]">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t(lang, 'todayProgress')}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">Live IST</div>
          </div>
          <ProgressRing percent={todayPct} size={54} strokeWidth={5} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111930]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            {t(lang, 'currentStreak')}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {currentStreak}d
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111930]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-300">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {t(lang, 'bestStreak')}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {bestStreak}d
          </div>
        </div>
      </div>

      {/* Monthly Habit Grid */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111930]">
        {activeHabits.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Your habit tracker is empty. Add your first habit to start building your JEE streak.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              + Add First Habit
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto tracker-scroll">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-20 bg-slate-50 dark:bg-[#0E1528]">
                {/* Week 1 .. Week 5 Super Header */}
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th
                    rowSpan={2}
                    className="sticky left-0 z-30 min-w-[215px] border-r border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#0E1528] dark:text-slate-200"
                  >
                    My Habits ({activeHabits.length})
                  </th>
                  {weekGroups.map((wg) => (
                    <th
                      key={wg.label}
                      colSpan={wg.days.length}
                      className="border-r border-slate-200/80 py-1.5 text-center text-[11px] font-bold text-indigo-600 last:border-r-0 dark:border-slate-800 dark:text-teal-300"
                    >
                      {wg.label}
                    </th>
                  ))}
                </tr>
                {/* Day Numbers & Weekday Initials */}
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  {daysArray.map((day) => {
                    const dk = formatDateKey(selectedYear, selectedMonth, day);
                    const isToday = dk === todayKey;
                    const isFuture = isFutureDateKey(dk, todayKey);
                    const dow = SHORT_WEEKDAYS[getDayOfWeekForDateKey(dk)];
                    return (
                      <th
                        key={day}
                        title={isFuture ? `${dk} (Locked)` : isToday ? `${dk} (Today)` : dk}
                        className={`min-w-[36px] px-1 py-1.5 text-center font-mono text-[11px] tabular-nums ${
                          isToday
                            ? 'bg-indigo-600 text-white dark:bg-teal-400 dark:text-slate-950 font-bold'
                            : isFuture
                            ? 'text-slate-400 dark:text-slate-600 font-medium'
                            : 'text-slate-600 dark:text-slate-400 font-medium'
                        }`}
                      >
                        <div>{day}</div>
                        <div className="flex items-center justify-center gap-0.5 text-[9px] opacity-75">
                          <span>{dow}</span>
                          {isFuture && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {activeHabits.map((habit) => (
                  <MemoHabitRow
                    key={habit.id}
                    habit={habit}
                    days={daysArray}
                    year={selectedYear}
                    month={selectedMonth}
                    todayKey={todayKey}
                    dayLogs={state.dayLogs}
                    onToggle={onToggleHabit}
                    onEdit={openEditModal}
                    onArchive={(h) => onUpdateHabit(h.id, { archived: true })}
                    onDelete={onDeleteHabit}
                    onDragStart={(id) => setDraggedId(id)}
                    onDropOn={(targetId) => {
                      if (draggedId && draggedId !== targetId) {
                        onReorderHabits(draggedId, targetId);
                      }
                      setDraggedId(null);
                    }}
                  />
                ))}

                {/* Wellness Row 1: Mood (5 emoji scale) */}
                <tr className="border-t-2 border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-[#0D1426]">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-[#0D1426] dark:text-slate-300">
                    🙂 Daily Mood (1–5)
                  </td>
                  {daysArray.map((day) => {
                    const dk = formatDateKey(selectedYear, selectedMonth, day);
                    const isFuture = isFutureDateKey(dk, todayKey);
                    const mood = isFuture ? 0 : state.dayLogs[dk]?.mood ?? 0;
                    const nextMood = ((mood % 5) + 1) as 1 | 2 | 3 | 4 | 5;
                    const display = MOOD_EMOJIS.find((m) => m.val === mood)?.emoji ?? '·';
                    return (
                      <td key={day} className="p-1 text-center">
                        <button
                          type="button"
                          disabled={isFuture}
                          aria-disabled={isFuture}
                          onClick={() => {
                            if (!isFuture) onUpdateWellness(dk, { mood: nextMood });
                          }}
                          aria-label={
                            isFuture
                              ? `Mood on ${dk}: locked future date`
                              : `Set mood on ${dk}, currently ${mood || 'unset'}`
                          }
                          title={isFuture ? 'Locked future date' : 'Tap to cycle mood (1–5)'}
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg text-sm ${
                            isFuture
                              ? 'cursor-not-allowed text-slate-400 opacity-40 dark:text-slate-600'
                              : 'hover:bg-slate-200/70 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isFuture ? <Lock className="h-3 w-3" aria-hidden="true" /> : display}
                        </button>
                      </td>
                    );
                  })}
                </tr>

                {/* Wellness Row 2: Sleep Hours */}
                <tr className="bg-slate-50/40 dark:bg-[#0D1426]/80">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-[#0D1426] dark:text-slate-300">
                    🌙 Sleep (Hours)
                  </td>
                  {daysArray.map((day) => {
                    const dk = formatDateKey(selectedYear, selectedMonth, day);
                    const isFuture = isFutureDateKey(dk, todayKey);
                    const sleep = isFuture ? undefined : state.dayLogs[dk]?.sleepHours;
                    return (
                      <td key={day} className="p-0.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={16}
                          step={0.5}
                          disabled={isFuture}
                          aria-label={
                            isFuture ? `Sleep hours on ${dk} (locked)` : `Sleep hours on ${dk}`
                          }
                          title={isFuture ? 'Locked future date' : `Sleep hours on ${dk}`}
                          value={sleep ?? ''}
                          placeholder={isFuture ? '·' : '-'}
                          onChange={(e) => {
                            if (isFuture) return;
                            const val = e.target.value === '' ? undefined : Number(e.target.value);
                            onUpdateWellness(dk, { sleepHours: val });
                          }}
                          className={`w-9 px-0 rounded border border-transparent bg-transparent py-1 text-center font-mono text-[11px] tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                            isFuture
                              ? 'cursor-not-allowed text-slate-400 opacity-40 dark:text-slate-600'
                              : 'text-slate-700 hover:border-slate-300 focus:border-indigo-500 focus:bg-white dark:text-slate-300 dark:hover:border-slate-700 dark:focus:bg-[#0B1020]'
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Archived Habits Restore Drawer */}
        {archivedHabits.length > 0 && (
          <div className="border-t border-slate-200 px-4 py-2.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {showArchived ? 'Hide' : 'Show'} archived habits ({archivedHabits.length})
            </button>
            {showArchived && (
              <div className="mt-2 flex flex-wrap gap-2">
                {archivedHabits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onUpdateHabit(h.id, { archived: false })}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:text-slate-300"
                  >
                    {h.emoji} {h.name} · Restore
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Charts Row: Daily Progress & Weekly Progress */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t(lang, 'dailyProgressChart')}
          </h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyChartData}>
                <defs>
                  <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F8FAFC',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="pct"
                  name="Completion %"
                  stroke="#2DD4BF"
                  strokeWidth={2.5}
                  fill="url(#dailyGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t(lang, 'weeklyProgressChart')}
          </h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="avgPct" name="Weekly Avg %" fill="#6366F1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Analysis Panel + Overall Wellness Dual-Axis Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t(lang, 'habitAnalysisTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Red &lt;40% · Amber 40–70% · Green &gt;70%
          </p>

          <div className="mt-4 space-y-3">
            {habitAnalysis.map(({ habit, goal, actual, pct }) => {
              const barColor =
                pct < 40 ? 'bg-rose-500' : pct <= 70 ? 'bg-amber-500' : 'bg-emerald-500';
              const labelTone =
                pct < 40
                  ? 'text-rose-600 dark:text-rose-400'
                  : pct <= 70
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400';

              return (
                <div key={habit.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {habit.emoji} {habit.name}
                    </span>
                    <span className={`font-mono tabular-nums font-semibold ${labelTone}`}>
                      {actual}/{goal}d ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t(lang, 'wellnessChartTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mood scale (1–5) vs Sleep Hours logged in the tracker rows
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dailyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis
                  yAxisId="left"
                  domain={[0, 12]}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  unit="h"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[1, 5]}
                  tick={{ fontSize: 11, fill: '#F59E0B' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F8FAFC',
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="sleep"
                  name="Sleep (hrs)"
                  fill="#6366F1"
                  opacity={0.75}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="mood"
                  name="Mood (1-5)"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  connectNulls
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Add / Edit Habit Modal */}
      {habitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="habit-modal-title"
        >
          <form
            onSubmit={handleSaveHabit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111930]"
          >
            <h3 id="habit-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingHabit ? 'Edit Habit' : 'Add New Habit'}
            </h3>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="habit-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Habit Name
                </label>
                <input
                  id="habit-name"
                  type="text"
                  required
                  value={hName}
                  onChange={(e) => setHName(e.target.value)}
                  placeholder="e.g., Organic Mechanisms Drill"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="habit-target" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Daily Target
                </label>
                <input
                  id="habit-target"
                  type="text"
                  value={hTarget}
                  onChange={(e) => setHTarget(e.target.value)}
                  placeholder="e.g., 45 mins or 25 PYQs"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Emoji</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {HABIT_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setHEmoji(em)}
                      className={`h-8 w-8 rounded-lg border text-base ${
                        hEmoji === em
                          ? 'border-indigo-500 bg-indigo-50 dark:border-teal-400 dark:bg-teal-950/50'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Accent Color</p>
                <div className="mt-1.5 flex gap-2">
                  {HABIT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setHColor(col)}
                      aria-label={`Select color ${col}`}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        hColor === col ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHabitModalOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                Save Habit
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clear All Options Modal */}
      {clearModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-tracker-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111930]">
            <h3
              id="clear-tracker-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t(lang, 'clearAll')}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Choose how much habit check history to clear. Your habit list, syllabus, and mock scores remain intact.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onClearToday(todayKey);
                  setClearModalOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition-colors hover:border-amber-400 hover:bg-amber-50/50 dark:border-slate-800 dark:bg-[#0B1020] dark:hover:border-amber-500/50"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t(lang, 'clearToday')} ({todayKey})
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Uncheck all habits checked for today only
                  </div>
                </div>
                <Eraser className="h-4 w-4 text-amber-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearMonth(selectedYear, selectedMonth);
                  setClearModalOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition-colors hover:border-rose-400 hover:bg-rose-50/50 dark:border-slate-800 dark:bg-[#0B1020] dark:hover:border-rose-500/50"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t(lang, 'clearMonth')} ({MONTH_FULL_NAMES[selectedMonth - 1]} {selectedYear})
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Clear all checkmarks, mood &amp; sleep logged this month
                  </div>
                </div>
                <Eraser className="h-4 w-4 text-rose-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearAllLogs();
                  setClearModalOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-rose-300 bg-rose-50/70 px-4 py-3 text-left transition-colors hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/35 dark:hover:bg-rose-950/60"
              >
                <div>
                  <div className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                    {t(lang, 'clearAllLogs')}
                  </div>
                  <div className="text-xs text-rose-600/80 dark:text-rose-300/75">
                    Clear every habit checkmark across all months
                  </div>
                </div>
                <Trash2 className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
              </button>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setClearModalOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
