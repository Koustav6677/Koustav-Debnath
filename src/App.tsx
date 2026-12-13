import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Flame,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavPage } from './types';
import { useAppState } from './hooks/useAppState';
import { useISTClock } from './hooks/useISTClock';
import { getResolvedExams } from './data/exams';
import { t } from './data/i18n';
import { DashboardPage } from './pages/DashboardPage';
import { TrackerPage } from './pages/TrackerPage';
import { StudyPage } from './pages/StudyPage';
import { RoomsPage } from './pages/RoomsPage';
import { ExamsPage } from './pages/ExamsPage';
import { InsightsPage } from './pages/InsightsPage';
import { SettingsPage } from './pages/SettingsPage';
import { OnboardingModal } from './components/OnboardingModal';
import { MorningPlanModal } from './components/MorningPlanModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { getISTParts } from './lib/dateUtils';
import { getUnfinishedTasksFromYesterday, shouldPromptDailyPlan } from './lib/dailyPlan';

export default function App() {
  const {
    state,
    storageError,
    celebrationBanner,
    dismissCelebration,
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
  } = useAppState();

  const { nowMs } = useISTClock();
  const [page, setPage] = useState<NavPage>('dashboard');
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [manualPlanModalOpen, setManualPlanModalOpen] = useState(false);

  const ist = getISTParts(nowMs);
  const todayKey = ist.dateKey;
  const lang = state.profile.language;
  const exams = useMemo(
    () => getResolvedExams(state.examOverrides),
    [state.examOverrides]
  );

  const autoPromptDailyPlan = useMemo(
    () =>
      shouldPromptDailyPlan({
        onboardingComplete: state.profile.onboardingComplete,
        todayKey,
        lastDailyPlanPromptDate: state.lastDailyPlanPromptDate,
        todayLog: state.dayLogs[todayKey],
      }),
    [state.profile.onboardingComplete, todayKey, state.lastDailyPlanPromptDate, state.dayLogs]
  );

  const yesterdayUnfinished = useMemo(
    () => getUnfinishedTasksFromYesterday(state.dayLogs, todayKey),
    [state.dayLogs, todayKey]
  );

  const showMorningPlanModal =
    state.profile.onboardingComplete && (autoPromptDailyPlan || manualPlanModalOpen);

  const navItems: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: t(lang, 'navDashboard'), icon: LayoutDashboard },
    { id: 'tracker', label: t(lang, 'navTracker'), icon: CheckSquare },
    { id: 'study', label: t(lang, 'navStudy'), icon: BookOpen },
    { id: 'rooms', label: t(lang, 'navRooms'), icon: Users },
    { id: 'exams', label: t(lang, 'navExams'), icon: CalendarClock },
    { id: 'insights', label: t(lang, 'navInsights'), icon: Award },
    { id: 'settings', label: t(lang, 'navSettings'), icon: Settings },
  ];

  // Primary 4 mobile bottom tabs + More trigger (keeps bottom bar spacious and ergonomic)
  const mobilePrimaryTabs: NavPage[] = ['dashboard', 'tracker', 'study', 'exams'];

  const toggleTheme = () => {
    updateProfile({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' });
  };

  const toggleLanguage = () => {
    updateProfile({ language: lang === 'en' ? 'bn' : 'en' });
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 dark:bg-[#0B1020] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#0E1528] md:flex">
        <div>
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-sm">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                {t(lang, 'appName')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                <div className="truncate">{t(lang, 'tagline')}</div>
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-indigo-400/40 bg-gradient-to-r from-indigo-500/15 via-violet-500/15 to-teal-400/15 px-2 py-0.5 shadow-[0_0_12px_rgba(45,212,191,0.18)] dark:border-teal-400/35 dark:from-indigo-500/20 dark:via-violet-500/20 dark:to-teal-400/20">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 shadow-[0_0_6px_rgba(45,212,191,0.9)] dark:bg-teal-300"
                    aria-hidden="true"
                  />
                  <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 bg-clip-text font-mono text-[10px] font-bold tracking-wide text-transparent dark:from-indigo-300 dark:via-violet-300 dark:to-teal-300">
                    Koustav 1.0.1
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="mt-7 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500/20 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {state.profile.theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" /> Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-500" /> Dark
                </>
              )}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Switch language between English and Bengali"
              className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
          </div>
          <PWAInstallButton label={t(lang, 'offlineOneClick')} compact />
        </div>
      </aside>

      {/* Mobile Compact Top Header (<= 52px so header + bottom bar stays well under 15% mobile height cap) */}
      <header className="no-print sticky top-0 z-30 flex h-13 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#0E1528]/90 md:hidden">
        <span className="font-display text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
          {t(lang, 'appName')}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label="Toggle language"
            className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            {state.profile.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 md:ml-64 md:pb-12 md:pt-8">
        {storageError && (
          <div
            role="alert"
            className="no-print mb-4 rounded-xl border border-rose-400/50 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-200"
          >
            Storage notice: {storageError}
          </div>
        )}

        {celebrationBanner && (
          <div
            role="status"
            className="no-print mb-5 flex items-center justify-between gap-3 rounded-2xl border border-teal-400/50 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
          >
            <span>🎉 {celebrationBanner}</span>
            <button
              type="button"
              onClick={dismissCelebration}
              aria-label="Dismiss celebration banner"
              className="rounded-lg p-1 hover:bg-teal-200/50 dark:hover:bg-teal-800/50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {page === 'dashboard' && (
          <DashboardPage
            state={state}
            exams={exams}
            nowMs={nowMs}
            onToggleHabit={toggleHabitOnDate}
            onClearToday={clearDayLogsForDate}
            onApplyStreakFreeze={applyStreakFreeze}
            onSaveExamDate={setExamDateOverride}
            onResetExamDate={clearExamDateOverride}
            onOpenMorningPlan={() => setManualPlanModalOpen(true)}
            onToggleDailyPlanTask={toggleDailyPlanTask}
            onAddDailyPlanTask={addDailyPlanTask}
            onDeleteDailyPlanTask={deleteDailyPlanTask}
            onNavigate={setPage}
          />
        )}

        {page === 'tracker' && (
          <TrackerPage
            state={state}
            nowMs={nowMs}
            onToggleHabit={toggleHabitOnDate}
            onUpdateWellness={updateWellness}
            onClearToday={clearDayLogsForDate}
            onClearMonth={clearDayLogsForMonth}
            onClearAllLogs={clearAllDayLogs}
            onAddHabit={addHabit}
            onUpdateHabit={updateHabit}
            onDeleteHabit={deleteHabit}
            onReorderHabits={reorderHabits}
          />
        )}

        {page === 'study' && (
          <StudyPage
            state={state}
            nowMs={nowMs}
            onAddStudySession={addStudySession}
            onDeleteStudySession={deleteStudySession}
            onSetSyllabusStatus={setSyllabusStatus}
            onAddSyllabusChapter={addSyllabusChapter}
            onEditSyllabusChapter={editSyllabusChapter}
            onDeleteSyllabusChapter={deleteSyllabusChapter}
            onAddMockTest={addMockTest}
            onDeleteMockTest={deleteMockTest}
            onAddWeakTopic={addWeakTopic}
            onToggleWeakTopicResolved={toggleWeakTopicResolved}
            onUpdateWeakTopicDate={updateWeakTopicDate}
            onDeleteWeakTopic={deleteWeakTopic}
            onAddQuickNote={addQuickNote}
            onDeleteQuickNote={deleteQuickNote}
          />
        )}

        {page === 'rooms' && (
          <RoomsPage
            state={state}
            nowMs={nowMs}
            onUpdateHandle={(handle) => updateProfile({ anonymousHandle: handle })}
            onLogPomodoroToLocal={addStudySession}
          />
        )}

        {page === 'exams' && (
          <ExamsPage
            exams={exams}
            nowMs={nowMs}
            lang={lang}
            onSaveExamDate={setExamDateOverride}
            onResetExamDate={clearExamDateOverride}
          />
        )}

        {page === 'insights' && (
          <InsightsPage
            state={state}
            nowMs={nowMs}
            onToggleHabit={toggleHabitOnDate}
            onApplyStreakFreeze={applyStreakFreeze}
          />
        )}

        {page === 'settings' && (
          <SettingsPage
            state={state}
            onUpdateProfile={updateProfile}
            onToggleDemoSeed={toggleDemoSeed}
            onImportState={replaceState}
            onResetAllData={resetAllData}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0E1528]/95 md:hidden"
      >
        {mobilePrimaryTabs.map((id) => {
          const item = navItems.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = page === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPage(id);
                setMobileMoreOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex h-full flex-col items-center justify-center gap-0.5 ${
                active
                  ? 'text-indigo-600 dark:text-teal-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          aria-expanded={mobileMoreOpen}
          className={`flex h-full flex-col items-center justify-center gap-0.5 ${
            ['rooms', 'insights', 'settings'].includes(page)
              ? 'text-indigo-600 dark:text-teal-300'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Users className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-semibold">More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div
          className="no-print fixed inset-x-0 bottom-16 z-40 rounded-t-3xl border-t border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-[#111930] md:hidden"
          role="dialog"
          aria-label="More pages"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
          <div className="grid grid-cols-3 gap-2">
            {(['rooms', 'insights', 'settings'] as NavPage[]).map((id) => {
              const item = navItems.find((n) => n.id === id)!;
              const Icon = item.icon;
              const active = page === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setPage(id);
                    setMobileMoreOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border py-3.5 text-xs font-semibold ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-teal-400 dark:bg-teal-950/35 dark:text-teal-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* First-Run 3-Step Onboarding */}
      {!state.profile.onboardingComplete && (
        <OnboardingModal onComplete={completeOnboarding} />
      )}

      {/* Automatic Fresh-Day / Morning Check-In ("What is your today's plan?") */}
      {showMorningPlanModal && (
        <MorningPlanModal
          key={`${todayKey}-${manualPlanModalOpen ? 'edit' : 'auto'}`}
          studentName={state.profile.name}
          todayKey={todayKey}
          istHour={ist.hour}
          lang={lang}
          existingPlan={state.dayLogs[todayKey]?.dailyPlan}
          yesterdayUnfinished={yesterdayUnfinished}
          isEditMode={manualPlanModalOpen && !autoPromptDailyPlan}
          onSave={(payload) => {
            saveDailyPlan(todayKey, payload);
            setManualPlanModalOpen(false);
          }}
          onDismiss={() => {
            if (autoPromptDailyPlan) {
              dismissDailyPlanPrompt(todayKey);
            }
            setManualPlanModalOpen(false);
          }}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
