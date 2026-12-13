export type ExamStatus = 'official' | 'estimated' | 'confirmed';
export type TargetExamChoice = 'jee_main' | 'wbjee' | 'both';
export type Subject = 'Physics' | 'Chemistry' | 'Maths';
export type SyllabusStatus = 'not_started' | 'in_progress' | 'revised';
export type Language = 'en' | 'bn';
export type ThemeMode = 'dark' | 'light';
export type NavPage =
  | 'dashboard'
  | 'tracker'
  | 'study'
  | 'rooms'
  | 'exams'
  | 'insights'
  | 'settings';

export interface ExamMilestone {
  id: string;
  label: string;
  dateLabel: string;
  isoDate: string; // YYYY-MM-DD (IST reference for past/upcoming highlighting)
  isEstimated?: boolean;
}

export interface Exam {
  id: string;
  name: string;
  shortName: string;
  board: string;
  dates: string[]; // ISO YYYY-MM-DD dates
  targetIsoIst: string; // e.g. '2027-01-20T00:00:00+05:30'
  status: ExamStatus;
  officialUrl: string;
  officialDomain: string;
  patternNote?: string;
  editable?: boolean;
  timeline: ExamMilestone[];
}

export interface ExamOverride {
  dateIso: string; // YYYY-MM-DD
  status: 'confirmed';
  updatedAt: string;
}

export interface Habit {
  id: string;
  emoji: string;
  name: string;
  target: string; // e.g. "2 hrs", "5:30 AM", "Daily"
  color: string; // hex accent
  archived?: boolean;
  order: number;
  category?: 'study' | 'revision' | 'wellness' | 'discipline';
}

export type DailyPlanCategory = Subject | 'Revision' | 'General';

export interface DailyPlanTask {
  id: string;
  text: string;
  category: DailyPlanCategory;
  done: boolean;
  timeSlot?: string; // e.g. 'Morning', 'Afternoon', 'Evening'
}

export interface DailyPlan {
  focusGoal: string;
  routineNote?: string;
  tasks: DailyPlanTask[];
  updatedAt: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD in Asia/Kolkata
  completedHabitIds: string[];
  mood?: 1 | 2 | 3 | 4 | 5; // 1 = rough, 5 = awesome
  sleepHours?: number;
  streakFreezeUsed?: boolean;
  dailyPlan?: DailyPlan;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD IST
  subject: Subject;
  minutes: number;
  source: 'manual' | 'timer' | 'pomodoro';
  note?: string;
  createdAt: string;
}

export interface SyllabusChapter {
  id: string;
  subject: Subject;
  classLevel: '11' | '12';
  name: string;
  status: SyllabusStatus;
  weightage: 'High' | 'Medium' | 'Core';
}

export interface MockTest {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  examType: 'JEE Main' | 'WBJEE';
  physics: number;
  chemistry: number;
  maths: number;
  maxMarks: number;
  total: number;
  percentile?: number;
  mistakesNote: string;
}

export interface WeakTopic {
  id: string;
  subject: Subject;
  topic: string;
  reviseOn: string; // YYYY-MM-DD
  notes?: string;
  resolved?: boolean;
}

export interface QuickNote {
  id: string;
  title: string;
  content: string;
  color: 'slate' | 'indigo' | 'teal' | 'amber' | 'rose';
  pinned?: boolean;
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  targetExam: TargetExamChoice;
  targetGoal: string; // e.g. "99.5%ile / JU CSE"
  dailyStudyGoalHours: number;
  reminderTime: string; // HH:mm
  remindersEnabled: boolean;
  language: Language;
  theme: ThemeMode;
  onboardingComplete: boolean;
  demoSeedEnabled: boolean;
  anonymousHandle: string;
}

export interface AppState {
  schemaVersion: number;
  profile: UserProfile;
  habits: Habit[];
  dayLogs: Record<string, DayLog>; // keyed by YYYY-MM-DD
  examOverrides: Record<string, ExamOverride>;
  studySessions: StudySession[];
  syllabus: SyllabusChapter[];
  mockTests: MockTest[];
  weakTopics: WeakTopic[];
  quickNotes: QuickNote[];
  lastCelebratedDate?: string;
  lastDailyPlanPromptDate?: string;
}

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface LevelInfo {
  name: string;
  index: number;
  minXp: number;
  nextXp: number | null;
  xp: number;
  progressPct: number;
}

// Virtual Study Room shared state types
export interface RoomMember {
  memberId: string;
  handle: string;
  targetExam: string;
  todayMinutes: number;
  weeklyMinutes: number;
  streak: number;
  statusText: string;
  online: boolean;
  lastActiveAt: number;
}

export interface SharedPomodoroState {
  preset: '25/5' | '50/10';
  phase: 'focus' | 'break';
  durationSec: number;
  remainingSec: number;
  isRunning: boolean;
  updatedAt: number;
  startedBy?: string;
  completedSessions: number;
}

export interface RoomMessage {
  id: string;
  handle: string;
  text: string;
  createdAt: number;
}

export interface StudyRoomState {
  roomCode: string;
  name: string;
  topic: string;
  createdAt: number;
  members: RoomMember[];
  timer: SharedPomodoroState;
  messages: RoomMessage[];
}
