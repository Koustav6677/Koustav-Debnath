import React, { useState } from 'react';
import { Check, Flame, Sparkles } from 'lucide-react';
import { DEFAULT_HABITS } from '../data/defaults';
import { TargetExamChoice } from '../types';

interface OnboardingModalProps {
  onComplete: (payload: {
    name: string;
    targetExam: TargetExamChoice;
    selectedHabitIds: string[];
    dailyStudyGoalHours: number;
    useSeedData: boolean;
  }) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('Aarav Sen');
  const [targetExam, setTargetExam] = useState<TargetExamChoice>('both');
  const [selectedIds, setSelectedIds] = useState<string[]>(DEFAULT_HABITS.map((h) => h.id));
  const [dailyGoal, setDailyGoal] = useState(7);
  const [useSeedData, setUseSeedData] = useState(true);

  const toggleHabit = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/90 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-heading"
    >
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl dark:border-slate-800 dark:bg-[#111930]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h2 id="onboarding-heading" className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Welcome to JEE Streak
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Step {step} of 3 · Stays 100% private on your device
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={`h-2 rounded-full transition-all ${
                  s === step ? 'w-7 bg-teal-400' : s < step ? 'w-3 bg-indigo-500' : 'w-3 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Pick Exam */}
        {step === 1 && (
          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="onboard-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Your Name (optional)
              </label>
              <input
                id="onboard-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ritam Chatterjee"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Which 2027 entrance exam(s) are you targeting?
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { id: 'both' as const, title: 'JEE Main + WBJEE', sub: 'Both NTA & WBJEEB' },
                  { id: 'jee_main' as const, title: 'JEE Main 2027', sub: 'Session 1 & 2 (NTA)' },
                  { id: 'wbjee' as const, title: 'WBJEE 2027', sub: 'West Bengal (JU/CU)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetExam(opt.id)}
                    className={`rounded-2xl border p-3.5 text-left transition-all ${
                      targetExam === opt.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-teal-400 dark:bg-indigo-950/50'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {opt.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Pick Habits */}
        {step === 2 && (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Pick your daily JEE habits ({selectedIds.length} selected)
              </p>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === DEFAULT_HABITS.length
                      ? DEFAULT_HABITS.slice(0, 6).map((h) => h.id)
                      : DEFAULT_HABITS.map((h) => h.id)
                  )
                }
                className="text-xs font-semibold text-indigo-600 dark:text-teal-300"
              >
                {selectedIds.length === DEFAULT_HABITS.length ? 'Select core 6' : 'Select all 12'}
              </button>
            </div>
            <div className="mt-3 grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {DEFAULT_HABITS.map((h) => {
                const active = selectedIds.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => toggleHabit(h.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                      active
                        ? 'border-indigo-500/70 bg-indigo-50/70 text-slate-900 dark:border-teal-400/60 dark:bg-teal-950/30 dark:text-white'
                        : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {h.emoji} {h.name}
                    </span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                        active ? 'bg-indigo-600 text-white dark:bg-teal-400 dark:text-slate-950' : 'border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Set Daily Goal */}
        {step === 3 && (
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="onboard-goal" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Daily Self-Study Goal
                </label>
                <span className="font-mono text-lg font-bold text-indigo-600 dark:text-teal-300 tabular-nums">
                  {dailyGoal} hrs / day
                </span>
              </div>
              <input
                id="onboard-goal"
                type="range"
                min={2}
                max={14}
                step={0.5}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="mt-2 w-full accent-indigo-600 dark:accent-teal-400"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>2 hrs (School day)</span>
                <span>7 hrs (Balanced)</span>
                <span>14 hrs (Dropper sprint)</span>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B1020]">
              <input
                type="checkbox"
                checked={useSeedData}
                onChange={(e) => setUseSeedData(e.target.checked)}
                className="mt-1 h-4 w-4 rounded accent-indigo-600 dark:accent-teal-400"
              />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  Preload sample JEE streak & mock scores
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Populates realistic 2-week habits, study hours, and NTA/WBJEE mocks so charts come alive right away. You can clear or toggle this anytime in Settings.
                </p>
              </div>
            </label>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onComplete({
                  name,
                  targetExam,
                  selectedHabitIds: DEFAULT_HABITS.map((h) => h.id),
                  dailyStudyGoalHours: dailyGoal,
                  useSeedData: true,
                })
              }
              className="text-xs font-medium text-slate-500 hover:underline dark:text-slate-400"
            >
              Skip & start with demo data
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              disabled={step === 2 && selectedIds.length === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              Continue →
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onComplete({
                  name,
                  targetExam,
                  selectedHabitIds: selectedIds,
                  dailyStudyGoalHours: dailyGoal,
                  useSeedData,
                })
              }
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Launch My JEE Streak
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
