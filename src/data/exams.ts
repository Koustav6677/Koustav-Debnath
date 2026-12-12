import { Exam, ExamOverride } from '../types';

/**
 * SINGLE SOURCE OF TRUTH for all exam dates, timelines, statuses, and official links.
 * Never hard-code exam dates inside UI components — always read from EXAMS_CONFIG
 * (merged via getResolvedExams with user overrides from localStorage).
 */
export const OFFICIAL_DISCLAIMER = {
  en: 'Dates may change. Always confirm on the official sites:',
  bn: 'তারিখ পরিবর্তিত হতে পারে। সর্বদা অফিসিয়াল ওয়েবসাইটে যাচাই করুন:',
};

export const OFFICIAL_SITES = [
  { label: 'jeemain.nta.nic.in', url: 'https://jeemain.nta.nic.in' },
  { label: 'wbjeeb.nic.in', url: 'https://wbjeeb.nic.in' },
];

export const EXAMS_CONFIG: Exam[] = [
  {
    id: 'jee-main-2027-s1',
    name: 'JEE Main 2027 — Session 1',
    shortName: 'JEE Main S1',
    board: 'National Testing Agency (NTA)',
    dates: [
      '2027-01-20',
      '2027-01-21',
      '2027-01-22',
      '2027-01-23',
      '2027-01-24',
      '2027-01-28',
    ],
    targetIsoIst: '2027-01-20T00:00:00+05:30',
    status: 'official',
    officialUrl: 'https://jeemain.nta.nic.in',
    officialDomain: 'jeemain.nta.nic.in',
    patternNote: 'Computer-Based Test (CBT) · 300 Marks (Physics, Chemistry, Mathematics) · 75 Questions.',
    timeline: [
      {
        id: 's1-reg',
        label: 'Online Registration Window',
        dateLabel: 'Oct – Nov 2026',
        isoDate: '2026-11-25',
      },
      {
        id: 's1-city',
        label: 'City Intimation & Admit Card',
        dateLabel: 'Mid Jan 2027 (~3–7 days prior)',
        isoDate: '2027-01-14',
      },
      {
        id: 's1-exam',
        label: 'Session 1 Exam Dates',
        dateLabel: '20, 21, 22, 23, 24 & 28 Jan 2027',
        isoDate: '2027-01-20',
      },
      {
        id: 's1-key',
        label: 'Provisional Answer Key',
        dateLabel: 'Early Feb 2027 (expected)',
        isoDate: '2027-02-04',
        isEstimated: true,
      },
      {
        id: 's1-result',
        label: 'Session 1 Scorecard / Result',
        dateLabel: 'Mid Feb 2027 (expected)',
        isoDate: '2027-02-12',
        isEstimated: true,
      },
    ],
  },
  {
    id: 'jee-main-2027-s2',
    name: 'JEE Main 2027 — Session 2',
    shortName: 'JEE Main S2',
    board: 'National Testing Agency (NTA)',
    dates: [
      '2027-04-02',
      '2027-04-03',
      '2027-04-04',
      '2027-04-05',
      '2027-04-06',
      '2027-04-07',
    ],
    targetIsoIst: '2027-04-02T00:00:00+05:30',
    status: 'official',
    officialUrl: 'https://jeemain.nta.nic.in',
    officialDomain: 'jeemain.nta.nic.in',
    patternNote: 'Best of Session 1 & Session 2 NTA scores counts toward final All India Rank (AIR).',
    timeline: [
      {
        id: 's2-reg',
        label: 'Session 2 Registration',
        dateLabel: 'Feb – Mar 2027',
        isoDate: '2027-03-02',
      },
      {
        id: 's2-admit',
        label: 'Admit Card Release',
        dateLabel: 'Late Mar 2027 (~3–5 days prior)',
        isoDate: '2027-03-28',
      },
      {
        id: 's2-exam',
        label: 'Session 2 Exam Dates',
        dateLabel: '2, 3, 4, 5, 6 & 7 Apr 2027',
        isoDate: '2027-04-02',
      },
      {
        id: 's2-key',
        label: 'Provisional Answer Key',
        dateLabel: 'Mid Apr 2027 (expected)',
        isoDate: '2027-04-12',
        isEstimated: true,
      },
      {
        id: 's2-result',
        label: 'Final AIR & Cutoff Result',
        dateLabel: 'Late Apr 2027 (expected)',
        isoDate: '2027-04-24',
        isEstimated: true,
      },
    ],
  },
  {
    id: 'wbjee-2027',
    name: 'WBJEE 2027',
    shortName: 'WBJEE 2027',
    board: 'WBJEEB, West Bengal',
    dates: ['2027-05-23'],
    targetIsoIst: '2027-05-23T00:00:00+05:30',
    status: 'estimated',
    officialUrl: 'https://wbjeeb.nic.in',
    officialDomain: 'wbjeeb.nic.in',
    editable: true,
    patternNote:
      'Not yet officially announced (expected May 2027; WBJEE 2026 was held on 24 May 2026). Offline OMR-based, two papers: Paper I (Maths, 100 marks) then Paper II (Physics + Chemistry, 100 marks).',
    timeline: [
      {
        id: 'wb-notif',
        label: 'Official Information Bulletin & Notification',
        dateLabel: 'Dec 2026 – Mar 2027 (expected)',
        isoDate: '2027-02-15',
        isEstimated: true,
      },
      {
        id: 'wb-reg',
        label: 'Online Registration',
        dateLabel: 'Mar – Apr 2027 (expected)',
        isoDate: '2027-04-05',
        isEstimated: true,
      },
      {
        id: 'wb-admit',
        label: 'Admit Card Download',
        dateLabel: '~1–2 weeks before exam',
        isoDate: '2027-05-12',
        isEstimated: true,
      },
      {
        id: 'wb-exam',
        label: 'WBJEE 2027 Exam Day',
        dateLabel: '23 May 2027 (estimated)',
        isoDate: '2027-05-23',
        isEstimated: true,
      },
      {
        id: 'wb-key',
        label: 'Model Answer Key & OMR Response',
        dateLabel: 'Late May 2027 (expected)',
        isoDate: '2027-05-30',
        isEstimated: true,
      },
      {
        id: 'wb-result',
        label: 'Rank Card / Result',
        dateLabel: '~June 2027 (expected)',
        isoDate: '2027-06-15',
        isEstimated: true,
      },
    ],
  },
];

/**
 * Merges user-confirmed date overrides (e.g. WBJEE official date) cleanly into EXAMS_CONFIG.
 */
export function getResolvedExams(overrides: Record<string, ExamOverride> = {}): Exam[] {
  return EXAMS_CONFIG.map((exam) => {
    const override = overrides[exam.id];
    if (!override || !override.dateIso) return exam;

    const formatted = formatReadableDate(override.dateIso);
    const updatedTimeline = exam.timeline.map((step) => {
      if (step.id === 'wb-exam' || step.label.toLowerCase().includes('exam day')) {
        return {
          ...step,
          isoDate: override.dateIso,
          dateLabel: `${formatted} (Confirmed by you)`,
          isEstimated: false,
        };
      }
      return step;
    });

    return {
      ...exam,
      dates: [override.dateIso],
      targetIsoIst: `${override.dateIso}T00:00:00+05:30`,
      status: 'confirmed',
      timeline: updatedTimeline,
    };
  });
}

export function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[(m - 1) % 12]} ${y}`;
}
