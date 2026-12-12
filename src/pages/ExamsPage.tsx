import React from 'react';
import { CalendarCheck2, CheckCircle2, Circle, Clock, ExternalLink } from 'lucide-react';
import { Exam, Language } from '../types';
import { ExamCountdownStrip } from '../components/ExamCountdownStrip';
import { getISTParts } from '../lib/dateUtils';
import { t } from '../data/i18n';

interface ExamsPageProps {
  exams: Exam[];
  nowMs: number;
  lang: Language;
  onSaveExamDate: (examId: string, dateIso: string) => void;
  onResetExamDate: (examId: string) => void;
}

export const ExamsPage: React.FC<ExamsPageProps> = ({
  exams,
  nowMs,
  lang,
  onSaveExamDate,
  onResetExamDate,
}) => {
  const todayKey = getISTParts(nowMs).dateKey;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {t(lang, 'examsTitle')}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Live IST countdowns (Asia/Kolkata) · Auto-switches primary countdown once an exam passes
        </p>
      </div>

      {/* Hero Countdown Strip */}
      <ExamCountdownStrip
        exams={exams}
        nowMs={nowMs}
        lang={lang}
        onSaveExamDate={onSaveExamDate}
        onResetExamDate={onResetExamDate}
      />

      {/* Vertical Key Dates Timeline per Exam */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {t(lang, 'keyDatesTimeline')}
        </h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {exams.map((exam) => {
            const firstUpcomingIdx = exam.timeline.findIndex((m) => m.isoDate >= todayKey);

            return (
              <div
                key={exam.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111930]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {exam.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{exam.board}</p>
                  </div>
                  <a
                    href={exam.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${exam.officialDomain}`}
                    className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-teal-300 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>

                {exam.patternNote && (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-[#0B1020] dark:text-slate-300">
                    {exam.patternNote}
                  </p>
                )}

                {/* Vertical Milestone List */}
                <ol className="mt-5 space-y-4">
                  {exam.timeline.map((milestone, idx) => {
                    const isPast = milestone.isoDate < todayKey;
                    const isNext = idx === firstUpcomingIdx;

                    return (
                      <li key={milestone.id} className="relative flex gap-3">
                        {idx < exam.timeline.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[9px] top-5 h-[calc(100%+4px)] w-px ${
                              isPast ? 'bg-slate-300 dark:bg-slate-700' : 'bg-indigo-200 dark:bg-slate-800'
                            }`}
                          />
                        )}
                        <div className="relative z-10 mt-0.5 shrink-0">
                          {isPast ? (
                            <CheckCircle2 className="h-5 w-5 text-slate-400 dark:text-slate-600" />
                          ) : isNext ? (
                            <Clock className="h-5 w-5 text-teal-500 dark:text-teal-400" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-300 dark:text-slate-700" />
                          )}
                        </div>
                        <div
                          className={`min-w-0 flex-1 pb-1 ${
                            isPast ? 'opacity-55' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                isNext
                                  ? 'text-indigo-700 dark:text-teal-300'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {milestone.label}
                            </span>
                            {isNext && (
                              <span className="inline-flex items-center gap-1 rounded bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                                <CalendarCheck2 className="h-3 w-3" />
                                Next up
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {milestone.dateLabel}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
