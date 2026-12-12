import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Brain,
  Check,
  Clock,
  Edit2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StickyNote,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AppState,
  MockTest,
  QuickNote,
  StudySession,
  Subject,
  SyllabusChapter,
  SyllabusStatus,
  WeakTopic,
} from '../types';
import { addDaysToDateKey, getISTParts } from '../lib/dateUtils';
import { AIStudyAssistantPanel } from '../components/AIStudyAssistantPanel';
import { WorkspaceTasksNotesPanel } from '../components/WorkspaceTasksNotesPanel';
import { t } from '../data/i18n';

type StudyTab = 'timer' | 'syllabus' | 'mocks' | 'ai' | 'workspace';

interface StudyPageProps {
  state: AppState;
  nowMs: number;
  onAddStudySession: (session: Omit<StudySession, 'id' | 'createdAt'>) => void;
  onDeleteStudySession: (id: string) => void;
  onSetSyllabusStatus: (id: string, status: SyllabusStatus) => void;
  onAddSyllabusChapter: (ch: Omit<SyllabusChapter, 'id'>) => void;
  onEditSyllabusChapter: (id: string, patch: Partial<SyllabusChapter>) => void;
  onDeleteSyllabusChapter: (id: string) => void;
  onAddMockTest: (mock: Omit<MockTest, 'id'>) => void;
  onDeleteMockTest: (id: string) => void;
  onAddWeakTopic: (topic: Omit<WeakTopic, 'id'>) => void;
  onToggleWeakTopicResolved: (id: string) => void;
  onUpdateWeakTopicDate: (id: string, reviseOn: string) => void;
  onDeleteWeakTopic: (id: string) => void;
  onAddQuickNote: (note: Omit<QuickNote, 'id' | 'updatedAt'>) => void;
  onDeleteQuickNote: (id: string) => void;
}

export const StudyPage: React.FC<StudyPageProps> = ({
  state,
  nowMs,
  onAddStudySession,
  onDeleteStudySession,
  onSetSyllabusStatus,
  onAddSyllabusChapter,
  onEditSyllabusChapter,
  onDeleteSyllabusChapter,
  onAddMockTest,
  onDeleteMockTest,
  onAddWeakTopic,
  onToggleWeakTopicResolved,
  onUpdateWeakTopicDate,
  onDeleteWeakTopic,
  onAddQuickNote,
  onDeleteQuickNote,
}) => {
  const lang = state.profile.language;
  const todayKey = getISTParts(nowMs).dateKey;
  const [activeTab, setActiveTab] = useState<StudyTab>('timer');

  // --- 1. Study Timer & Pomodoro ---
  const [subject, setSubject] = useState<Subject>('Physics');
  const [preset, setPreset] = useState<'25/5' | '50/10'>('25/5');
  const [pomoPhase, setPomoPhase] = useState<'focus' | 'break'>('focus');
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  // Simple stopwatch logger
  const [stopWatchSec, setStopWatchSec] = useState(0);
  const [stopWatchRunning, setStopWatchRunning] = useState(false);

  // Manual entry
  const [manualMinutes, setManualMinutes] = useState(60);
  const [manualNote, setManualNote] = useState('');
  const [timerToast, setTimerToast] = useState<string | null>(null);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSec((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          if (pomoPhase === 'focus') {
            const mins = preset === '50/10' ? 50 : 25;
            onAddStudySession({
              date: getISTParts().dateKey,
              subject,
              minutes: mins,
              source: 'pomodoro',
              note: `Completed ${preset} Pomodoro focus`,
            });
            setTimerToast(`Logged ${mins} mins of ${subject} automatically!`);
            setPomoPhase('break');
            return preset === '50/10' ? 10 * 60 : 5 * 60;
          } else {
            setPomoPhase('focus');
            return preset === '50/10' ? 50 * 60 : 25 * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, pomoPhase, preset, subject, onAddStudySession]);

  useEffect(() => {
    if (!stopWatchRunning) return;
    const id = window.setInterval(() => setStopWatchSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [stopWatchRunning]);

  const switchPreset = (next: '25/5' | '50/10') => {
    setPreset(next);
    setPomoRunning(false);
    setPomoPhase('focus');
    setPomoSec(next === '50/10' ? 50 * 60 : 25 * 60);
  };

  const handleStopAndLogStopwatch = () => {
    setStopWatchRunning(false);
    const mins = Math.max(1, Math.round(stopWatchSec / 60));
    if (stopWatchSec >= 10) {
      onAddStudySession({
        date: todayKey,
        subject,
        minutes: mins,
        source: 'timer',
        note: 'Timed focus session',
      });
      setTimerToast(`Logged ${mins} mins of ${subject} from stopwatch.`);
    }
    setStopWatchSec(0);
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualMinutes <= 0) return;
    onAddStudySession({
      date: todayKey,
      subject,
      minutes: manualMinutes,
      source: 'manual',
      note: manualNote.trim() || `${subject} self-study`,
    });
    setManualNote('');
    setTimerToast(`Added ${manualMinutes} mins to ${subject}.`);
  };

  const todayMinutes = useMemo(
    () =>
      state.studySessions
        .filter((s) => s.date === todayKey)
        .reduce((acc, s) => acc + s.minutes, 0),
    [state.studySessions, todayKey]
  );

  const dailyGoalPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(state.profile.dailyStudyGoalHours * 60, 1)) * 100)
  );

  const weeklyStackedData = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const dk = addDaysToDateKey(todayKey, -i);
      const daySessions = state.studySessions.filter((s) => s.date === dk);
      const sumSub = (sub: Subject) =>
        Number(
          (
            daySessions.filter((s) => s.subject === sub).reduce((a, b) => a + b.minutes, 0) / 60
          ).toFixed(2)
        );
      arr.push({
        day: dk.slice(5),
        Physics: sumSub('Physics'),
        Chemistry: sumSub('Chemistry'),
        Maths: sumSub('Maths'),
      });
    }
    return arr;
  }, [state.studySessions, todayKey]);

  // --- 2. Syllabus Tracker ---
  const [sylSubject, setSylSubject] = useState<Subject>('Physics');
  const [sylClass, setSylClass] = useState<'all' | '11' | '12'>('all');
  const [newChName, setNewChName] = useState('');
  const [newChClass, setNewChClass] = useState<'11' | '12'>('12');
  const [editingChId, setEditingChId] = useState<string | null>(null);
  const [editingChText, setEditingChText] = useState('');

  const syllabusMetrics = useMemo(() => {
    const calc = (items: SyllabusChapter[]) => {
      const rev = items.filter((c) => c.status === 'revised').length;
      const ip = items.filter((c) => c.status === 'in_progress').length;
      const pct = items.length > 0 ? Math.round(((rev + ip * 0.4) / items.length) * 100) : 0;
      return { rev, ip, total: items.length, pct };
    };
    return {
      overall: calc(state.syllabus),
      Physics: calc(state.syllabus.filter((c) => c.subject === 'Physics')),
      Chemistry: calc(state.syllabus.filter((c) => c.subject === 'Chemistry')),
      Maths: calc(state.syllabus.filter((c) => c.subject === 'Maths')),
    };
  }, [state.syllabus]);

  const filteredChapters = useMemo(
    () =>
      state.syllabus.filter(
        (c) => c.subject === sylSubject && (sylClass === 'all' || c.classLevel === sylClass)
      ),
    [state.syllabus, sylSubject, sylClass]
  );

  // --- 3. Mock Tests & Weak Topics ---
  const [mDate, setMDate] = useState(todayKey);
  const [mName, setMName] = useState('');
  const [mExamType, setMExamType] = useState<'JEE Main' | 'WBJEE'>('JEE Main');
  const [mPhy, setMPhy] = useState(65);
  const [mChem, setMChem] = useState(70);
  const [mMath, setMMath] = useState(55);
  const [mPercentile, setMPercentile] = useState('');
  const [mNotes, setMNotes] = useState('');

  const [wSubject, setWSubject] = useState<Subject>('Physics');
  const [wTopic, setWTopic] = useState('');
  const [wDate, setWDate] = useState(addDaysToDateKey(todayKey, 3));
  const [wNotes, setWNotes] = useState('');

  const handleAddMock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    const maxMarks = mExamType === 'WBJEE' ? 200 : 300;
    const total = Number(mPhy) + Number(mChem) + Number(mMath);
    onAddMockTest({
      date: mDate,
      name: mName.trim(),
      examType: mExamType,
      physics: Number(mPhy),
      chemistry: Number(mChem),
      maths: Number(mMath),
      maxMarks,
      total,
      percentile: mPercentile ? Number(mPercentile) : undefined,
      mistakesNote: mNotes.trim(),
    });
    setMName('');
    setMPercentile('');
    setMNotes('');
  };

  const handleAddWeak = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wTopic.trim()) return;
    onAddWeakTopic({
      subject: wSubject,
      topic: wTopic.trim(),
      reviseOn: wDate,
      notes: wNotes.trim(),
      resolved: false,
    });
    setWTopic('');
    setWNotes('');
  };

  const formatTimer = (secs: number) => {
    const mm = Math.floor(secs / 60);
    const ss = secs % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          JEE Study Hub
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pomodoro &amp; hours logger · PCM syllabus · Mock tests &amp; weak topics · AI Study Assistant · Google Tasks
        </p>
      </div>

      {/* Study Section Tabs */}
      <div
        role="tablist"
        aria-label="Study tools"
        className="flex gap-1.5 overflow-x-auto pb-1 tracker-scroll"
      >
        {[
          { id: 'timer' as const, label: t(lang, 'studyTabTimer'), icon: Clock },
          { id: 'syllabus' as const, label: t(lang, 'studyTabSyllabus'), icon: BookOpen },
          { id: 'mocks' as const, label: t(lang, 'studyTabMocks'), icon: Target },
          { id: 'ai' as const, label: t(lang, 'studyTabAI'), icon: Brain },
          { id: 'workspace' as const, label: t(lang, 'studyTabWorkspace'), icon: StickyNote },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-indigo-600 text-white dark:bg-teal-400 dark:text-slate-950'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111930] dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: STUDY TIMER & HOURS LOG */}
      {activeTab === 'timer' && (
        <div className="space-y-5">
          {timerToast && (
            <div
              role="status"
              className="flex items-center justify-between rounded-xl border border-teal-400/40 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-800 dark:bg-teal-950/40 dark:text-teal-200"
            >
              <span>{timerToast}</span>
              <button type="button" onClick={() => setTimerToast(null)} className="underline">
                Dismiss
              </button>
            </div>
          )}

          {/* Daily Study-Hours Goal Bar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'dailyGoalProgress')} ({todayKey})
              </h2>
              <span className="font-mono text-sm font-bold tabular-nums text-indigo-600 dark:text-teal-300">
                {(todayMinutes / 60).toFixed(1)}h / {state.profile.dailyStudyGoalHours}h ({dailyGoalPct}%)
              </span>
            </div>
            <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-teal-400 transition-all duration-500"
                style={{ width: `${dailyGoalPct}%` }}
              />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Pomodoro Timer */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {t(lang, 'pomodoroTitle')}
                </h2>
                <div className="flex gap-1.5">
                  {(['25/5', '50/10'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => switchPreset(p)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                        preset === p
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-[#0B1020] dark:text-slate-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject selector */}
              <div className="mt-4 flex gap-2">
                {(['Physics', 'Chemistry', 'Maths'] as Subject[]).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubject(sub)}
                    className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition-colors ${
                      subject === sub
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-teal-400 dark:bg-teal-950/35 dark:text-teal-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>

              <div className="mt-6 text-center">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-teal-300">
                  {pomoPhase === 'focus' ? `Focus · ${subject}` : 'Short Break'}
                </span>
                <div className="mt-1 font-mono text-5xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatTimer(pomoSec)}
                </div>
                <div className="mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPomoRunning((r) => !r)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    {pomoRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {pomoRunning ? t(lang, 'pauseTimer') : t(lang, 'startTimer')}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchPreset(preset)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t(lang, 'resetTimer')}
                  </button>
                </div>
                <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Completed focus rounds automatically log to {subject}.
                </p>
              </div>
            </section>

            {/* Stopwatch + Manual Entry */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-6">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Free-Run Study Stopwatch ({subject})
                </h2>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-[#0B1020]">
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatTimer(stopWatchSec)}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStopWatchRunning((r) => !r)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {stopWatchRunning ? 'Pause' : 'Start'}
                    </button>
                    <button
                      type="button"
                      disabled={stopWatchSec === 0}
                      onClick={handleStopAndLogStopwatch}
                      className="rounded-lg bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-40"
                    >
                      Stop &amp; Log
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {t(lang, 'manualEntryTitle')}
                </h3>
                <form onSubmit={handleManualLog} className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="manual-sub" className="block text-xs font-medium text-slate-500">
                        Subject
                      </label>
                      <select
                        id="manual-sub"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value as Subject)}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                      >
                        <option value="Physics">Physics</option>
                        <option value="Chemistry">Chemistry</option>
                        <option value="Maths">Maths</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="manual-mins" className="block text-xs font-medium text-slate-500">
                        Minutes
                      </label>
                      <input
                        id="manual-mins"
                        type="number"
                        min={5}
                        max={600}
                        value={manualMinutes}
                        onChange={(e) => setManualMinutes(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    placeholder="Topic studied (e.g., Electrostatics PYQs)"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    {t(lang, 'logStudyBtn')}
                  </button>
                </form>
              </div>
            </section>
          </div>

          {/* Weekly Stacked Bar Chart of Study Hours by Subject */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {t(lang, 'weeklyHoursBySubject')}
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyStackedData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} unit="h" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#F8FAFC',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Physics" stackId="a" fill="#2DD4BF" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Chemistry" stackId="a" fill="#A855F7" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Maths" stackId="a" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {state.studySessions.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500">Recent Study Sessions</p>
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                  {state.studySessions.slice(0, 6).map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {s.subject}
                        </span>{' '}
                        <span className="text-slate-500">
                          · {s.note || s.source} · {s.date}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono font-semibold text-indigo-600 dark:text-teal-300 tabular-nums">
                          {s.minutes}m
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteStudySession(s.id)}
                          aria-label={`Delete study session ${s.subject}`}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: SYLLABUS TRACKER */}
      {activeTab === 'syllabus' && (
        <div className="space-y-5">
          {/* Overall + Per-Subject Progress Bars */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'syllabusTitle')}
              </h2>
              <span className="font-mono text-sm font-bold text-indigo-600 dark:text-teal-300 tabular-nums">
                Overall: {syllabusMetrics.overall.pct}% ({syllabusMetrics.overall.rev}/{syllabusMetrics.overall.total} Revised)
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-teal-400 transition-all"
                style={{ width: `${syllabusMetrics.overall.pct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(['Physics', 'Chemistry', 'Maths'] as Subject[]).map((sub) => {
                const m = syllabusMetrics[sub];
                return (
                  <div
                    key={sub}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#0B1020]"
                  >
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-800 dark:text-slate-200">{sub}</span>
                      <span className="font-mono text-teal-600 dark:text-teal-300 tabular-nums">
                        {m.pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-teal-400" style={{ width: `${m.pct}%` }} />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {m.rev} revised · {m.ip} in progress · {m.total} total
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Filters + Add Chapter */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['Physics', 'Chemistry', 'Maths'] as Subject[]).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSylSubject(sub)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                      sylSubject === sub
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-[#0B1020] dark:text-slate-300'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
                {(['all', '11', '12'] as const).map((cl) => (
                  <button
                    key={cl}
                    type="button"
                    onClick={() => setSylClass(cl)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      sylClass === cl
                        ? 'border-teal-400 bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {cl === 'all' ? 'All Classes' : `Class ${cl}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Add custom chapter */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChName.trim()) return;
                onAddSyllabusChapter({
                  subject: sylSubject,
                  classLevel: newChClass,
                  name: newChName.trim(),
                  status: 'not_started',
                  weightage: 'Medium',
                });
                setNewChName('');
              }}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <select
                aria-label="New chapter class"
                value={newChClass}
                onChange={(e) => setNewChClass(e.target.value as '11' | '12')}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              >
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
              <input
                type="text"
                value={newChName}
                onChange={(e) => setNewChName(e.target.value)}
                placeholder={`Add a ${sylSubject} chapter…`}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" /> {t(lang, 'addChapter')}
              </button>
            </form>

            {/* Chapter Rows */}
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {filteredChapters.map((ch) => (
                <div
                  key={ch.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    {editingChId === ch.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingChText}
                          onChange={(e) => setEditingChText(e.target.value)}
                          className="flex-1 rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-xs text-slate-900 dark:bg-[#0B1020] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingChText.trim()) {
                              onEditSyllabusChapter(ch.id, { name: editingChText.trim() });
                            }
                            setEditingChId(null);
                          }}
                          className="rounded-lg bg-teal-500 px-2.5 py-1 text-xs font-semibold text-slate-950"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-400">
                          C{ch.classLevel}
                        </span>
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {ch.name}
                        </span>
                        <span className="text-[11px] text-slate-400">· {ch.weightage}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'not_started', label: t(lang, 'notStarted') },
                        { id: 'in_progress', label: t(lang, 'inProgress') },
                        { id: 'revised', label: t(lang, 'revised') },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSetSyllabusStatus(ch.id, st.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          ch.status === st.id
                            ? st.id === 'revised'
                              ? 'bg-emerald-500 text-slate-950'
                              : st.id === 'in_progress'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#0B1020] dark:text-slate-400'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingChId(ch.id);
                        setEditingChText(ch.name);
                      }}
                      aria-label={`Edit chapter ${ch.name}`}
                      className="rounded p-1 text-slate-400 hover:text-indigo-500"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSyllabusChapter(ch.id)}
                      aria-label={`Delete chapter ${ch.name}`}
                      className="rounded p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: MOCK TEST LOG & WEAK TOPICS */}
      {activeTab === 'mocks' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Add Mock Form */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-5">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'addMockTest')}
              </h2>
              <form onSubmit={handleAddMock} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="m-date" className="block text-xs font-medium text-slate-500">
                      Date
                    </label>
                    <input
                      id="m-date"
                      type="date"
                      value={mDate}
                      onChange={(e) => setMDate(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="m-type" className="block text-xs font-medium text-slate-500">
                      Exam Pattern
                    </label>
                    <select
                      id="m-type"
                      value={mExamType}
                      onChange={(e) => setMExamType(e.target.value as 'JEE Main' | 'WBJEE')}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                    >
                      <option value="JEE Main">JEE Main (/300)</option>
                      <option value="WBJEE">WBJEE (/200)</option>
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  placeholder="Test name (e.g., Allen Full Test #4)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                />

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'm-phy', label: 'Physics', val: mPhy, set: setMPhy },
                    { id: 'm-chem', label: 'Chemistry', val: mChem, set: setMChem },
                    { id: 'm-math', label: 'Maths', val: mMath, set: setMMath },
                  ].map((f) => (
                    <div key={f.id}>
                      <label htmlFor={f.id} className="block text-[11px] font-medium text-slate-500">
                        {f.label}
                      </label>
                      <input
                        id={f.id}
                        type="number"
                        value={f.val}
                        onChange={(e) => f.set(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-100 px-3 py-2 dark:bg-[#0B1020]">
                    <div className="text-[10px] text-slate-500">Total Score</div>
                    <div className="font-mono text-base font-bold text-indigo-600 dark:text-teal-300">
                      {Number(mPhy) + Number(mChem) + Number(mMath)} / {mExamType === 'WBJEE' ? 200 : 300}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="m-pct" className="block text-[11px] font-medium text-slate-500">
                      Percentile (optional)
                    </label>
                    <input
                      id="m-pct"
                      type="number"
                      step="0.01"
                      max={100}
                      min={0}
                      value={mPercentile}
                      onChange={(e) => setMPercentile(e.target.value)}
                      placeholder="98.6"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  placeholder="Mistakes to avoid next time…"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
                />

                <button
                  type="submit"
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Save Mock Score (+75 XP)
                </button>
              </form>
            </section>

            {/* Score Over Time Line Chart + Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930] lg:col-span-7">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'scoreTrendTitle')}
              </h2>
              {state.mockTests.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  Log your first mock test to plot your score progression.
                </p>
              ) : (
                <>
                  <div className="mt-3 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={state.mockTests}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            border: '1px solid #334155',
                            borderRadius: 10,
                            fontSize: 12,
                            color: '#F8FAFC',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="total"
                          name="Total Score"
                          stroke="#2DD4BF"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#6366F1' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-4 space-y-2 max-h-56 overflow-y-auto pr-1">
                    {[...state.mockTests].reverse().map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-[#0B1020]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {m.name}
                            </span>{' '}
                            <span className="text-slate-500">
                              · {m.examType} · {m.date}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-teal-600 dark:text-teal-300 tabular-nums">
                              {m.total}/{m.maxMarks}
                            </span>
                            {m.percentile !== undefined && (
                              <span className="font-mono text-indigo-500">{m.percentile}%ile</span>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteMockTest(m.id)}
                              aria-label={`Delete mock ${m.name}`}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-500">
                          Physics {m.physics} · Chemistry {m.chemistry} · Maths {m.maths}
                        </div>
                        {m.mistakesNote && (
                          <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                            Mistakes to avoid: {m.mistakesNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>

          {/* Weak Topics List with "Revise again on" date */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              {t(lang, 'weakTopicsTitle')}
            </h2>

            <form onSubmit={handleAddWeak} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <select
                aria-label="Weak topic subject"
                value={wSubject}
                onChange={(e) => setWSubject(e.target.value as Subject)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white sm:col-span-2"
              >
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Maths">Maths</option>
              </select>
              <input
                type="text"
                required
                value={wTopic}
                onChange={(e) => setWTopic(e.target.value)}
                placeholder="Weak chapter or sub-topic"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white sm:col-span-4"
              />
              <input
                type="text"
                value={wNotes}
                onChange={(e) => setWNotes(e.target.value)}
                placeholder="Action note (optional)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white sm:col-span-3"
              />
              <input
                type="date"
                aria-label="Revise again on"
                value={wDate}
                onChange={(e) => setWDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white sm:col-span-2"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 sm:col-span-1"
              >
                Add
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {state.weakTopics.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  No weak topics queued. Add tricky sub-topics from mocks so you revise them on schedule.
                </p>
              ) : (
                state.weakTopics.map((w) => {
                  const overdue = !w.resolved && w.reviseOn < todayKey;
                  return (
                    <div
                      key={w.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                        w.resolved
                          ? 'border-slate-200 opacity-60 dark:border-slate-800'
                          : overdue
                          ? 'border-amber-400/50 bg-amber-50/40 dark:bg-amber-950/20'
                          : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-[#0B1020]'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleWeakTopicResolved(w.id)}
                          aria-label={`Mark ${w.topic} resolved`}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            w.resolved
                              ? 'border-teal-500 bg-teal-500 text-slate-950'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {w.resolved && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </button>
                        <div>
                          <div
                            className={`font-semibold ${
                              w.resolved
                                ? 'line-through text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {w.subject} · {w.topic}
                          </div>
                          {w.notes && (
                            <p className="mt-0.5 text-slate-500 dark:text-slate-400">{w.notes}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-[11px] text-slate-500">
                          {t(lang, 'reviseOn')}:
                          <input
                            type="date"
                            value={w.reviseOn}
                            onChange={(e) => onUpdateWeakTopicDate(w.id, e.target.value)}
                            className="ml-1.5 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-800 dark:border-slate-700 dark:bg-[#111930] dark:text-slate-200"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => onDeleteWeakTopic(w.id)}
                          aria-label={`Delete weak topic ${w.topic}`}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: AI STUDY ASSISTANT */}
      {activeTab === 'ai' && <AIStudyAssistantPanel state={state} />}

      {/* TAB 5: GOOGLE TASKS & QUICK NOTES */}
      {activeTab === 'workspace' && (
        <WorkspaceTasksNotesPanel
          state={state}
          onAddQuickNote={onAddQuickNote}
          onDeleteQuickNote={onDeleteQuickNote}
        />
      )}
    </div>
  );
};
