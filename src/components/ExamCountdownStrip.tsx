import React, { useState } from 'react';
import { Calendar, CheckCircle2, Edit3, ExternalLink, RotateCcw, AlertTriangle } from 'lucide-react';
import { Exam, Language } from '../types';
import {
  getCountdownParts,
  getPrimaryUpcomingExam,
  getStudySundaysLeft,
} from '../lib/dateUtils';
import { OFFICIAL_DISCLAIMER, OFFICIAL_SITES, formatReadableDate } from '../data/exams';
import { t } from '../data/i18n';

interface ExamCountdownStripProps {
  exams: Exam[];
  nowMs: number;
  lang: Language;
  compact?: boolean;
  onSaveExamDate: (examId: string, dateIso: string) => void;
  onResetExamDate: (examId: string) => void;
  onOpenExamsPage?: () => void;
}

export const ExamCountdownStrip: React.FC<ExamCountdownStripProps> = ({
  exams,
  nowMs,
  lang,
  compact = false,
  onSaveExamDate,
  onResetExamDate,
  onOpenExamsPage,
}) => {
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [dateDraft, setDateDraft] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  const primaryExam = getPrimaryUpcomingExam(exams, nowMs);
  const sundaysLeft = primaryExam ? getStudySundaysLeft(primaryExam.targetIsoIst, nowMs) : 0;

  const openEditModal = (exam: Exam) => {
    setEditingExam(exam);
    setDateDraft(exam.dates[0] ?? '2027-05-23');
    setDateError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateDraft)) {
      setDateError('Please choose a valid calendar date.');
      return;
    }
    onSaveExamDate(editingExam.id, dateDraft);
    setEditingExam(null);
  };

  return (
    <section aria-label="Exam countdowns" className="space-y-4">
      {/* Motivational Sundays-left banner */}
      {primaryExam && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 dark:border-indigo-500/25 dark:bg-indigo-950/35">
          <div className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-100">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-600 dark:text-teal-300" aria-hidden="true" />
            <span>
              {lang === 'bn' ? (
                <>
                  <strong className="font-mono font-bold text-indigo-700 dark:text-teal-300 tabular-nums">
                    {sundaysLeft}
                  </strong>{' '}
                  {t(lang, 'studySundays')} <strong>{primaryExam.shortName}</strong>
                </>
              ) : (
                <>
                  You have{' '}
                  <strong className="font-mono font-bold text-indigo-700 dark:text-teal-300 tabular-nums">
                    {sundaysLeft}
                  </strong>{' '}
                  {t(lang, 'studySundays')} <strong>{primaryExam.name}</strong>
                </>
              )}
            </span>
          </div>
          {compact && onOpenExamsPage && (
            <button
              type="button"
              onClick={onOpenExamsPage}
              className="text-xs font-semibold text-indigo-700 hover:underline dark:text-teal-300 whitespace-nowrap shrink-0"
            >
              View key dates timeline →
            </button>
          )}
        </div>
      )}

      {/* Countdown Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {exams.map((exam) => {
          const cd = getCountdownParts(exam.targetIsoIst, nowMs);
          const isPrimary = primaryExam?.id === exam.id && !cd.isPast;

          const statusStyles = cd.isPast
            ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            : exam.status === 'official'
            ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300'
            : exam.status === 'confirmed'
            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300';

          const statusText = cd.isPast
            ? t(lang, 'completed')
            : exam.status === 'official'
            ? t(lang, 'official')
            : exam.status === 'confirmed'
            ? t(lang, 'confirmed')
            : t(lang, 'estimated');

          const datesText =
            exam.dates.length > 1
              ? `${formatReadableDate(exam.dates[0])} – ${formatReadableDate(exam.dates[exam.dates.length - 1])}`
              : formatReadableDate(exam.dates[0]);

          return (
            <article
              key={exam.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-4 sm:p-5 transition-colors ${
                isPrimary
                  ? 'border-indigo-400/70 bg-white shadow-sm dark:border-teal-400/40 dark:bg-[#111930] dark:shadow-[0_0_28px_-12px_rgba(45,212,191,0.35)]'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111930]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {exam.board}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {exam.name}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusStyles}`}
                  >
                    {exam.status === 'estimated' && !cd.isPast && (
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    )}
                    {exam.status === 'official' && !cd.isPast && (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {statusText}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {datesText} · 00:00 IST
                </p>

                {/* Live IST Countdown */}
                {cd.isPast ? (
                  <div className="mt-4 rounded-xl bg-slate-100 px-3 py-3 text-center text-sm font-semibold text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    {t(lang, 'completed')}
                  </div>
                ) : (
                  <div
                    className="mt-4 grid grid-cols-4 gap-2 text-center"
                    aria-label={`${exam.name} countdown`}
                  >
                    {[
                      { val: cd.days, lbl: 'Days' },
                      { val: cd.hours, lbl: 'Hrs' },
                      { val: cd.minutes, lbl: 'Min' },
                      { val: cd.seconds, lbl: 'Sec' },
                    ].map((unit) => (
                      <div
                        key={unit.lbl}
                        className="rounded-xl bg-slate-100/90 py-2 dark:bg-[#0B1020]/90"
                      >
                        <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                          {String(unit.val).padStart(2, '0')}
                        </div>
                        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          {unit.lbl}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
                <a
                  href={exam.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300"
                >
                  {exam.officialDomain}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>

                {exam.editable && (
                  <div className="flex items-center gap-2">
                    {exam.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => onResetExamDate(exam.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        aria-label={`Reset ${exam.name} to estimated date`}
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(exam)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300 whitespace-nowrap"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      {t(lang, 'editDate')}
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Mandatory Official Disclaimer */}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {OFFICIAL_DISCLAIMER[lang]}{' '}
        {OFFICIAL_SITES.map((site, idx) => (
          <React.Fragment key={site.url}>
            {idx > 0 && ' and '}
            <a
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-indigo-600 underline decoration-indigo-400/50 underline-offset-2 hover:text-indigo-500 dark:text-teal-300"
            >
              {site.label}
            </a>
          </React.Fragment>
        ))}
        .
      </p>

      {/* WBJEE / Editable Exam Date Modal */}
      {editingExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-exam-date-title"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#111930]"
          >
            <h3
              id="edit-exam-date-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Update {editingExam.name} Date
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Once WBJEEB announces the official date on{' '}
              <a
                href={editingExam.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 underline dark:text-teal-300"
              >
                {editingExam.officialDomain}
              </a>
              , enter it below. The badge will switch to &ldquo;Confirmed by you&rdquo; and update
              your live IST countdown immediately.
            </p>

            <div className="mt-4">
              <label
                htmlFor="exam-date-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Official Exam Date (IST)
              </label>
              <input
                id="exam-date-input"
                type="date"
                value={dateDraft}
                onChange={(e) => {
                  setDateDraft(e.target.value);
                  setDateError(null);
                }}
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white"
              />
              {dateError && <p className="mt-1 text-xs text-rose-500">{dateError}</p>}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingExam(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                Confirm Official Date
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
