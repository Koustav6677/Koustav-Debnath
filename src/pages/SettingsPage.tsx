import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Download,
  Globe,
  Moon,
  Printer,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppState, TargetExamChoice, UserProfile } from '../types';
import { validateImportedBackup } from '../lib/storage';
import { MONTH_FULL_NAMES, formatDateKey, getDaysInMonth, getISTParts } from '../lib/dateUtils';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { t } from '../data/i18n';

interface SettingsPageProps {
  state: AppState;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onToggleDemoSeed: (enable: boolean) => void;
  onImportState: (next: AppState) => void;
  onResetAllData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  onUpdateProfile,
  onToggleDemoSeed,
  onImportState,
  onResetAllData,
}) => {
  const lang = state.profile.language;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const ist = getISTParts();
  const daysInCurrMonth = getDaysInMonth(ist.year, ist.month);

  // Print report summary calculations
  const printSummary = useMemo(() => {
    const activeHabits = state.habits.filter((h) => !h.archived);
    const habitRows = activeHabits.map((h) => {
      let done = 0;
      for (let d = 1; d <= daysInCurrMonth; d++) {
        const dk = formatDateKey(ist.year, ist.month, d);
        if (state.dayLogs[dk]?.completedHabitIds.includes(h.id)) done += 1;
      }
      return { name: h.name, done, total: daysInCurrMonth, pct: Math.round((done / daysInCurrMonth) * 100) };
    });

    const subjectHours = { Physics: 0, Chemistry: 0, Maths: 0 };
    const monthPrefix = `${ist.year}-${String(ist.month).padStart(2, '0')}`;
    for (const s of state.studySessions) {
      if (s.date.startsWith(monthPrefix)) {
        subjectHours[s.subject] += s.minutes / 60;
      }
    }

    return { habitRows, subjectHours };
  }, [state, ist.year, ist.month, daysInCurrMonth]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jee-streak-backup-${ist.dateKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: 'JSON backup exported (habits, study logs, syllabus, mocks, weak topics).' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = validateImportedBackup(text);
      if (!result.ok) {
        setFeedback({ type: 'err', text: result.error });
        return;
      }
      onImportState(result.state);
      setFeedback({ type: 'ok', text: 'Backup restored successfully!' });
    } catch {
      setFeedback({ type: 'err', text: 'Could not read the selected file.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleToggleReminders = async () => {
    if (state.profile.remindersEnabled) {
      onUpdateProfile({ remindersEnabled: false });
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setFeedback({ type: 'err', text: 'Browser notifications are not supported on this device.' });
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateProfile({ remindersEnabled: true });
      setFeedback({
        type: 'ok',
        text: `Daily reminder enabled for ${state.profile.reminderTime} IST.`,
      });
    } else {
      setFeedback({
        type: 'err',
        text: 'Notification permission was declined. You can enable it anytime in browser settings.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t(lang, 'settingsTitle')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'settingsSubtitle')}
          </p>
        </div>
        <PWAInstallButton label={t(lang, 'offlineOneClick')} />
      </div>

      {feedback && (
        <div
          role="status"
          className={`no-print rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-teal-400/50 bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-200'
              : 'border-rose-400/50 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Profile Settings */}
      <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {t(lang, 'profileSection')}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t(lang, 'yourName')}
            </label>
            <input
              id="prof-name"
              type="text"
              value={state.profile.name}
              onChange={(e) => onUpdateProfile({ name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="prof-exam" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t(lang, 'targetExamsLabel')}
            </label>
            <select
              id="prof-exam"
              value={state.profile.targetExam}
              onChange={(e) => onUpdateProfile({ targetExam: e.target.value as TargetExamChoice })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            >
              <option value="both">Both JEE Main & WBJEE</option>
              <option value="jee_main">JEE Main 2027</option>
              <option value="wbjee">WBJEE 2027</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-goal" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t(lang, 'targetGoalLabel')}
            </label>
            <input
              id="prof-goal"
              type="text"
              value={state.profile.targetGoal}
              onChange={(e) => onUpdateProfile({ targetGoal: e.target.value })}
              placeholder="e.g., 99.5%ile / JU CSE"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="prof-hours" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t(lang, 'dailyGoalLabel')} ({state.profile.dailyStudyGoalHours} hrs)
            </label>
            <input
              id="prof-hours"
              type="range"
              min={2}
              max={14}
              step={0.5}
              value={state.profile.dailyStudyGoalHours}
              onChange={(e) => onUpdateProfile({ dailyStudyGoalHours: Number(e.target.value) })}
              className="mt-3 w-full accent-indigo-600 dark:accent-teal-400"
            />
          </div>

          <div>
            <label htmlFor="prof-handle" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t(lang, 'anonHandleLabel')}
            </label>
            <input
              id="prof-handle"
              type="text"
              value={state.profile.anonymousHandle}
              onChange={(e) => onUpdateProfile({ anonymousHandle: e.target.value.slice(0, 28) })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* Appearance, Language & Reminders */}
      <div className="no-print grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-[#111930]">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-500" />
              {t(lang, 'languageLabel')} &amp; {t(lang, 'themeLabel')}
            </h2>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-slate-700 dark:text-slate-300">{t(lang, 'languageShort')}</span>
            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-[#0B1020]">
              <button
                type="button"
                onClick={() => onUpdateProfile({ language: 'en' })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-indigo-600 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onUpdateProfile({ language: 'bn' })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  lang === 'bn'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-indigo-600 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-slate-700 dark:text-slate-300">{t(lang, 'themeShort')}</span>
            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-[#0B1020]">
              <button
                type="button"
                onClick={() => onUpdateProfile({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  state.profile.theme === 'dark'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                {t(lang, 'darkMode')}
              </button>
              <button
                type="button"
                onClick={() => onUpdateProfile({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  state.profile.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                {t(lang, 'lightMode')}
              </button>
            </div>
          </div>
        </section>

        {/* Browser Reminders */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-[#111930]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-500" />
            {t(lang, 'remindersSection')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'remindersDesc')}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="time"
              aria-label="Daily reminder time"
              value={state.profile.reminderTime}
              onChange={(e) => onUpdateProfile({ reminderTime: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
            />
            <button
              type="button"
              onClick={handleToggleReminders}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                state.profile.remindersEnabled
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {state.profile.remindersEnabled ? t(lang, 'remindersActive') : t(lang, 'enableReminder')}
            </button>
          </div>
        </section>
      </div>

      {/* Backup, Print, Demo Data & Reset */}
      <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {t(lang, 'backupSection')}
        </h2>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Download className="h-4 w-4" />
            {t(lang, 'exportJson')}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1020] dark:text-slate-100"
          >
            <Upload className="h-4 w-4" />
            {t(lang, 'importJson')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1020] dark:text-slate-100"
          >
            <Printer className="h-4 w-4" />
            {t(lang, 'printReport')}
          </button>

          <button
            type="button"
            onClick={() => onToggleDemoSeed(!state.profile.demoSeedEnabled)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-50/70 px-4 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-300"
          >
            <Sparkles className="h-4 w-4" />
            {state.profile.demoSeedEnabled ? t(lang, 'switchToBlank') : t(lang, 'loadDemoData')}
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <Trash2 className="h-4 w-4" />
            {t(lang, 'resetAllData')}
          </button>
        </div>

        {/* Privacy Note */}
        <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-[#0B1020] dark:text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" aria-hidden="true" />
          <p>{t(lang, 'privacyNote')}</p>
        </div>
      </section>

      {/* Print-Friendly Monthly Report (Visible on Print) */}
      <section className="print-only hidden rounded-2xl border border-slate-300 bg-white p-6 text-slate-900">
        <h1 className="font-display text-2xl font-bold">
          JEE Streak — Monthly Prep Report ({MONTH_FULL_NAMES[ist.month - 1]} {ist.year})
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Aspirant: {state.profile.name} · Target: {state.profile.targetGoal}
        </p>

        <h2 className="mt-6 font-display text-lg font-bold">1. Monthly Habit Consistency</h2>
        <table className="mt-2 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-left">
              <th className="py-1.5">Habit</th>
              <th className="py-1.5 text-right">Days Done</th>
              <th className="py-1.5 text-right">Completion %</th>
            </tr>
          </thead>
          <tbody>
            {printSummary.habitRows.map((row) => (
              <tr key={row.name} className="border-b border-slate-200">
                <td className="py-1.5">{row.name}</td>
                <td className="py-1.5 text-right font-mono">{row.done}/{row.total}</td>
                <td className="py-1.5 text-right font-mono">{row.pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="mt-6 font-display text-lg font-bold">2. Study Hours This Month</h2>
        <p className="mt-1 font-mono text-sm">
          Physics: {printSummary.subjectHours.Physics.toFixed(1)}h · Chemistry:{' '}
          {printSummary.subjectHours.Chemistry.toFixed(1)}h · Maths:{' '}
          {printSummary.subjectHours.Maths.toFixed(1)}h
        </p>

        <h2 className="mt-6 font-display text-lg font-bold">3. Recent Mock Test Scores</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {state.mockTests.map((m) => (
            <li key={m.id}>
              {m.date} — {m.name} ({m.examType}): <strong>{m.total}/{m.maxMarks}</strong> (P:{m.physics}, C:{m.chemistry}, M:{m.maths})
            </li>
          ))}
        </ul>
      </section>

      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111930]">
            <h3 id="reset-confirm-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Reset all local data?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              This clears all habits, daily logs, study sessions, syllabus progress, and mock scores stored on this device. Export a JSON backup first if you want to keep a copy.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmResetOpen(false);
                  setFeedback({ type: 'ok', text: 'All local JEE Streak data has been reset.' });
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
              >
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
