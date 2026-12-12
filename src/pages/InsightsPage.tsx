import React, { useMemo } from 'react';
import { Award, CheckCircle2, Flame, Snowflake, Sparkles, Star } from 'lucide-react';
import { AppState } from '../types';
import {
  LEVELS,
  canUseStreakFreezeThisWeek,
  computeBadges,
  computeStreaks,
  computeTotalXP,
  getDailyQuestHabitIds,
  getLevelInfo,
} from '../lib/gamification';
import { getISTParts } from '../lib/dateUtils';
import { t } from '../data/i18n';

interface InsightsPageProps {
  state: AppState;
  nowMs: number;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onApplyStreakFreeze: (dateKey: string) => boolean;
}

export const InsightsPage: React.FC<InsightsPageProps> = ({
  state,
  nowMs,
  onToggleHabit,
  onApplyStreakFreeze,
}) => {
  const lang = state.profile.language;
  const todayKey = getISTParts(nowMs).dateKey;

  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [state.habits]
  );

  const xp = useMemo(() => computeTotalXP(state), [state]);
  const level = useMemo(() => getLevelInfo(xp), [xp]);
  const { currentStreak, bestStreak } = useMemo(
    () => computeStreaks(state.dayLogs, activeHabits, todayKey),
    [state.dayLogs, activeHabits, todayKey]
  );
  const badges = useMemo(() => computeBadges(state, todayKey), [state, todayKey]);
  const questIds = useMemo(
    () => getDailyQuestHabitIds(activeHabits, todayKey),
    [activeHabits, todayKey]
  );
  const questHabits = activeHabits.filter((h) => questIds.includes(h.id));
  const todayDone = new Set(state.dayLogs[todayKey]?.completedHabitIds ?? []);
  const freezeAvailable = canUseStreakFreezeThisWeek(state.dayLogs, todayKey);
  const todayFrozen = Boolean(state.dayLogs[todayKey]?.streakFreezeUsed);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {t(lang, 'insightsTitle')}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Turn every JEE Main & WBJEE study block into XP, levels, quests, and badges
        </p>
      </div>

      {/* Level Ladder Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111930]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-teal-300">
              Current Rank Tier
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {level.name}{' '}
              <span className="font-mono text-base font-semibold text-slate-500 dark:text-slate-400">
                · {level.xp} XP
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-center justify-end gap-1 font-mono text-xl font-bold tabular-nums text-amber-500">
                <Flame className="h-5 w-5 animate-flame" />
                {currentStreak}d
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Best: {bestStreak}d
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {LEVELS.map((tier, idx) => {
            const reached = xp >= tier.minXp;
            const current = idx === level.index;
            return (
              <div
                key={tier.name}
                className={`rounded-xl border p-3 transition-colors ${
                  current
                    ? 'border-indigo-500 bg-indigo-50/70 dark:border-teal-400 dark:bg-teal-950/35'
                    : reached
                    ? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B1020]'
                    : 'border-slate-200/70 opacity-60 dark:border-slate-800/70'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Lv {idx + 1}
                </div>
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {tier.name}
                </div>
                <div className="mt-1 font-mono text-[11px] tabular-nums text-indigo-600 dark:text-teal-300">
                  {tier.minXp} XP
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Quest + Streak Freeze */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500" aria-hidden="true" />
              {t(lang, 'dailyQuest')} ({todayKey})
            </h2>
            <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
              +40 Bonus XP each
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Three habits randomly picked for today. Complete all 3 to earn +120 bonus XP.
          </p>

          <div className="mt-4 space-y-2.5">
            {questHabits.map((h) => {
              const done = todayDone.has(h.id);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onToggleHabit(h.id, todayKey)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                    done
                      ? 'border-teal-400/50 bg-teal-50/60 dark:border-teal-400/35 dark:bg-teal-950/30'
                      : 'border-slate-200 hover:border-indigo-400 dark:border-slate-800 dark:bg-[#0B1020]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{h.emoji}</span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {h.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{h.target}</div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      done ? 'text-teal-600 dark:text-teal-300' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {done ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Claimed
                      </>
                    ) : (
                      '+40 XP'
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
          <div>
            <div className="flex items-center gap-2">
              <Snowflake className="h-5 w-5 text-sky-500" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {t(lang, 'streakFreeze')}
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Board practicals, travel, or fever? You get <strong>1 Streak Freeze per week</strong>{' '}
              so an unavoidable off-day never breaks your hard-earned JEE streak.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              disabled={!freezeAvailable || todayFrozen}
              onClick={() => onApplyStreakFreeze(todayKey)}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-45"
            >
              {todayFrozen
                ? 'Today Is Protected by Freeze'
                : freezeAvailable
                ? 'Activate Freeze for Today'
                : 'Weekly Freeze Already Used'}
            </button>
          </div>
        </section>
      </div>

      {/* Badge Shelf */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-indigo-500 dark:text-teal-400" aria-hidden="true" />
            {t(lang, 'badgeShelf')}
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {badges.filter((b) => b.unlocked).length} / {badges.length} unlocked
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {badges.map((badge) => {
            const pct = Math.min(100, Math.round((badge.progress / badge.target) * 100));
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 transition-colors ${
                  badge.unlocked
                    ? 'border-amber-400/50 bg-amber-50/40 dark:border-amber-400/35 dark:bg-amber-950/20'
                    : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-[#0B1020]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl" aria-hidden="true">
                    {badge.icon}
                  </span>
                  {badge.unlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      <Sparkles className="h-3 w-3" /> Unlocked
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {badge.progress}/{badge.target}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                  {badge.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {badge.description}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      badge.unlocked ? 'bg-amber-400' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
