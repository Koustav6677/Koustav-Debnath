import React, { useState } from 'react';
import {
  Check,
  Clock,
  Plus,
  RotateCcw,
  Sun,
  Sunrise,
  Trash2,
  X,
} from 'lucide-react';
import { DailyPlan, DailyPlanCategory, DailyPlanTask, Language } from '../types';
import { getGreetingPeriod } from '../lib/dailyPlan';
import { formatReadableDate } from '../data/exams';
import { t } from '../data/i18n';

interface MorningPlanModalProps {
  studentName: string;
  todayKey: string;
  istHour: number;
  lang: Language;
  existingPlan?: DailyPlan;
  yesterdayUnfinished: DailyPlanTask[];
  isEditMode?: boolean;
  onSave: (payload: { focusGoal: string; routineNote?: string; tasks: DailyPlanTask[] }) => void;
  onDismiss: () => void;
}

const CATEGORIES: DailyPlanCategory[] = ['Physics', 'Chemistry', 'Maths', 'Revision', 'General'];
const TIME_SLOTS = ['Morning', 'Afternoon', 'Evening'];

const QUICK_GOALS = [
  'Solve 40 JEE Main PYQs + Formula Revision',
  'Physics Electrostatics + 2 hrs Maths Practice',
  'WBJEE Paper-I Maths + NCERT Chemistry',
  'Full 3-Hr Mock Test & Mistake Analysis',
];

const CATEGORY_TEXT_COLORS: Record<DailyPlanCategory, string> = {
  Physics: 'text-teal-600 dark:text-teal-300',
  Chemistry: 'text-purple-600 dark:text-purple-300',
  Maths: 'text-indigo-600 dark:text-indigo-300',
  Revision: 'text-amber-600 dark:text-amber-300',
  General: 'text-slate-500 dark:text-slate-400',
};

export const MorningPlanModal: React.FC<MorningPlanModalProps> = ({
  studentName,
  todayKey,
  istHour,
  lang,
  existingPlan,
  yesterdayUnfinished,
  isEditMode = false,
  onSave,
  onDismiss,
}) => {
  const [focusGoal, setFocusGoal] = useState(existingPlan?.focusGoal ?? '');
  const [routineNote, setRoutineNote] = useState(existingPlan?.routineNote ?? '');
  const [tasks, setTasks] = useState<DailyPlanTask[]>(existingPlan?.tasks ?? []);
  const [taskInput, setTaskInput] = useState('');
  const [taskCategory, setTaskCategory] = useState<DailyPlanCategory>('Physics');
  const [taskSlot, setTaskSlot] = useState<string>('Morning');
  const [validationError, setValidationError] = useState<string | null>(null);

  const period = getGreetingPeriod(istHour);
  const greetingText =
    period === 'morning'
      ? t(lang, 'goodMorning')
      : period === 'afternoon'
      ? t(lang, 'goodAfternoon')
      : t(lang, 'goodEvening');

  const handleAddTask = () => {
    const clean = taskInput.trim();
    if (!clean) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text: clean,
        category: taskCategory,
        timeSlot: taskSlot,
        done: false,
      },
    ]);
    setTaskInput('');
    setValidationError(null);
  };

  const handleCarryOver = (oldTask: DailyPlanTask) => {
    const alreadyExists = tasks.some(
      (item) => item.text.trim().toLowerCase() === oldTask.text.trim().toLowerCase()
    );
    if (alreadyExists) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `dp-carry-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text: oldTask.text,
        category: oldTask.category,
        timeSlot: oldTask.timeSlot || 'Morning',
        done: false,
      },
    ]);
    setValidationError(null);
  };

  const handleToggleDraftTask = (id: string) => {
    setTasks((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  const handleRemoveDraftTask = (id: string) => {
    setTasks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pendingTask = taskInput.trim();
    const finalTasks = pendingTask
      ? [
          ...tasks,
          {
            id: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            text: pendingTask,
            category: taskCategory,
            timeSlot: taskSlot,
            done: false,
          },
        ]
      : tasks;

    if (!focusGoal.trim() && finalTasks.length === 0 && !routineNote.trim()) {
      setValidationError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আজকের পরিকল্পনা বা অন্তত একটি কাজ লিখুন (অথবা নিচ থেকে বাদ দিন)।'
          : "Please enter today's main plan or at least one routine task (or click Skip for today)."
      );
      return;
    }

    onSave({
      focusGoal: focusGoal.trim(),
      routineNote: routineNote.trim() || undefined,
      tasks: finalTasks,
    });
  };

  const availableCarryover = yesterdayUnfinished.filter(
    (old) => !tasks.some((cur) => cur.text.trim().toLowerCase() === old.text.trim().toLowerCase())
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="morning-plan-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111930]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-indigo-600 text-white shadow-sm">
              {period === 'morning' ? (
                <Sunrise className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {formatReadableDate(todayKey)} · {greetingText}, {studentName}
              </p>
              <h2
                id="morning-plan-title"
                className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white"
              >
                {t(lang, 'whatsYourPlanToday')}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {t(lang, 'morningSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close daily plan dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* 1. Main Plan / Focus Goal */}
            <div>
              <label
                htmlFor="morning-focus-goal"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                {t(lang, 'mainFocusLabel')}
              </label>
              <input
                id="morning-focus-goal"
                type="text"
                autoFocus
                value={focusGoal}
                onChange={(e) => {
                  setFocusGoal(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={t(lang, 'mainFocusPlaceholder')}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1020] dark:text-white dark:focus:border-teal-400 dark:focus:bg-[#0E1528]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_GOALS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setFocusGoal(preset);
                      setValidationError(null);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-800 dark:bg-[#0B1020]/70 dark:text-slate-300 dark:hover:border-teal-400/60 dark:hover:text-teal-300"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Yesterday's Unfinished Carryover (if any) */}
            {availableCarryover.length > 0 && (
              <div className="rounded-2xl border border-amber-300/60 bg-amber-50/70 p-3.5 dark:border-amber-500/30 dark:bg-amber-950/25">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t(lang, 'yesterdayCarryover')}</span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {availableCarryover.map((old) => (
                    <div
                      key={old.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs dark:bg-[#0B1020]/80"
                    >
                      <span className="truncate text-slate-700 dark:text-slate-200">
                        {old.text} ·{' '}
                        <span className={CATEGORY_TEXT_COLORS[old.category]}>{old.category}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCarryOver(old)}
                        className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                      >
                        + {t(lang, 'carryOver')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Today's Routine Tasks */}
            <div>
              <label
                htmlFor="morning-routine-task"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                {t(lang, 'routineTasksLabel')}
              </label>

              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="morning-routine-task"
                  type="text"
                  value={taskInput}
                  onChange={(e) => {
                    setTaskInput(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTask();
                    }
                  }}
                  placeholder={t(lang, 'routineTaskPlaceholder')}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1020] dark:text-white dark:focus:border-teal-400 dark:focus:bg-[#0E1528]"
                />
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Task subject or category"
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value as DailyPlanCategory)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-[#0B1020] dark:text-slate-200"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Time of day"
                    value={taskSlot}
                    onChange={(e) => setTaskSlot(e.target.value)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-[#0B1020] dark:text-slate-200"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddTask}
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(lang, 'addTask')}
                  </button>
                </div>
              </div>

              {tasks.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {tasks.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-[#0B1020]/70"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleDraftTask(item.id)}
                        aria-pressed={item.done}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            item.done
                              ? 'border-teal-500 bg-teal-500 text-slate-950'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`truncate text-sm font-medium ${
                              item.done
                                ? 'text-slate-400 line-through'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {item.text}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            <span className={CATEGORY_TEXT_COLORS[item.category]}>
                              {item.category}
                            </span>
                            {item.timeSlot && (
                              <>
                                {' '}
                                · <span>{item.timeSlot}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveDraftTask(item.id)}
                        aria-label={`Remove ${item.text}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* 3. Optional Routine Schedule Note */}
            <div>
              <label
                htmlFor="morning-routine-note"
                className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                <Clock className="h-3.5 w-3.5 text-indigo-500 dark:text-teal-300" aria-hidden="true" />
                {t(lang, 'routineNoteLabel')}
              </label>
              <input
                id="morning-routine-note"
                type="text"
                value={routineNote}
                onChange={(e) => {
                  setRoutineNote(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={t(lang, 'routineNotePlaceholder')}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B1020] dark:text-white dark:focus:border-teal-400 dark:focus:bg-[#0E1528]"
              />
            </div>

            {validationError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/50 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/35 dark:text-rose-200"
              >
                {validationError}
              </p>
            )}
          </div>

          {/* Sticky Footer Actions */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6 dark:border-slate-800 dark:bg-[#0E1528]">
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[42px] rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {isEditMode ? 'Cancel' : t(lang, 'skipForToday')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 px-4 py-2.5 sm:px-5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
            >
              {isEditMode ? t(lang, 'saveTodayPlan') : t(lang, 'startTodaySession')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
