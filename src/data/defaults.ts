import { Habit, SyllabusChapter } from '../types';

export const DEFAULT_HABITS: Habit[] = [
  { id: 'h-wake', emoji: '⏰', name: 'Wake up at 5:30 AM', target: '5:30 AM', color: '#F59E0B', order: 0, category: 'discipline' },
  { id: 'h-maths', emoji: '📐', name: 'Maths practice (2 hrs)', target: '2 hrs', color: '#6366F1', order: 1, category: 'study' },
  { id: 'h-phys', emoji: '⚛️', name: 'Physics practice (2 hrs)', target: '2 hrs', color: '#2DD4BF', order: 2, category: 'study' },
  { id: 'h-chem', emoji: '🧪', name: 'Chemistry practice (2 hrs)', target: '2 hrs', color: '#A855F7', order: 3, category: 'study' },
  { id: 'h-ncert', emoji: '📚', name: 'NCERT reading', target: '45 mins', color: '#38BDF8', order: 4, category: 'study' },
  { id: 'h-pyq', emoji: '📝', name: 'Solve PYQs (previous year questions)', target: '30 Qs', color: '#EC4899', order: 5, category: 'revision' },
  { id: 'h-rev', emoji: '🔁', name: 'Revision (formula sheet)', target: '30 mins', color: '#14B8A6', order: 6, category: 'revision' },
  { id: 'h-mock', emoji: '🧠', name: 'Weekly mock test', target: '1 test/wk', color: '#8B5CF6', order: 7, category: 'revision' },
  { id: 'h-nophone', emoji: '🚫', name: 'No phone/social media during study', target: 'Focus block', color: '#F43F5E', order: 8, category: 'discipline' },
  { id: 'h-walk', emoji: '🏃', name: 'Exercise / walk', target: '30 mins', color: '#10B981', order: 9, category: 'wellness' },
  { id: 'h-water', emoji: '💧', name: 'Drink water', target: '3 litres', color: '#0EA5E9', order: 10, category: 'wellness' },
  { id: 'h-sleep', emoji: '😴', name: 'Sleep by 10:30 PM', target: '7.5 hrs', color: '#818CF8', order: 11, category: 'wellness' },
];

export const HABIT_COLORS = [
  '#6366F1', '#2DD4BF', '#F59E0B', '#A855F7',
  '#EC4899', '#10B981', '#38BDF8', '#F43F5E',
];

export const HABIT_EMOJIS = [
  '⏰', '📐', '⚛️', '🧪', '📚', '📝', '🔁', '🧠',
  '🚫', '🏃', '💧', '😴', '🎯', '⚡', '🔥', '✍️', '🧮', '🧘',
];

export const DEFAULT_SYLLABUS: SyllabusChapter[] = [
  // Physics Class 11
  { id: 'phy-11-1', subject: 'Physics', classLevel: '11', name: 'Units, Dimensions & Error Analysis', status: 'revised', weightage: 'High' },
  { id: 'phy-11-2', subject: 'Physics', classLevel: '11', name: 'Kinematics (1D & 2D Projectile)', status: 'revised', weightage: 'Core' },
  { id: 'phy-11-3', subject: 'Physics', classLevel: '11', name: 'Laws of Motion & Friction', status: 'revised', weightage: 'Core' },
  { id: 'phy-11-4', subject: 'Physics', classLevel: '11', name: 'Work, Energy & Power', status: 'revised', weightage: 'High' },
  { id: 'phy-11-5', subject: 'Physics', classLevel: '11', name: 'Rotational Motion & Centre of Mass', status: 'in_progress', weightage: 'High' },
  { id: 'phy-11-6', subject: 'Physics', classLevel: '11', name: 'Gravitation', status: 'revised', weightage: 'High' },
  { id: 'phy-11-7', subject: 'Physics', classLevel: '11', name: 'Properties of Solids & Fluids', status: 'in_progress', weightage: 'Medium' },
  { id: 'phy-11-8', subject: 'Physics', classLevel: '11', name: 'Thermodynamics & Kinetic Theory of Gases', status: 'revised', weightage: 'High' },
  { id: 'phy-11-9', subject: 'Physics', classLevel: '11', name: 'Oscillations (SHM) & Waves', status: 'not_started', weightage: 'Medium' },
  // Physics Class 12
  { id: 'phy-12-1', subject: 'Physics', classLevel: '12', name: 'Electrostatics & Gauss Law', status: 'revised', weightage: 'High' },
  { id: 'phy-12-2', subject: 'Physics', classLevel: '12', name: 'Capacitors & Current Electricity', status: 'revised', weightage: 'High' },
  { id: 'phy-12-3', subject: 'Physics', classLevel: '12', name: 'Moving Charges, Magnetism & EMI', status: 'in_progress', weightage: 'High' },
  { id: 'phy-12-4', subject: 'Physics', classLevel: '12', name: 'Alternating Current & EM Waves', status: 'in_progress', weightage: 'Medium' },
  { id: 'phy-12-5', subject: 'Physics', classLevel: '12', name: 'Ray Optics & Wave Optics', status: 'not_started', weightage: 'High' },
  { id: 'phy-12-6', subject: 'Physics', classLevel: '12', name: 'Modern Physics (Photoelectric, Atoms, Nuclei)', status: 'revised', weightage: 'High' },
  { id: 'phy-12-7', subject: 'Physics', classLevel: '12', name: 'Semiconductors & Electronic Devices', status: 'not_started', weightage: 'High' },

  // Chemistry Class 11
  { id: 'chem-11-1', subject: 'Chemistry', classLevel: '11', name: 'Some Basic Concepts (Mole Concept)', status: 'revised', weightage: 'Core' },
  { id: 'chem-11-2', subject: 'Chemistry', classLevel: '11', name: 'Atomic Structure', status: 'revised', weightage: 'High' },
  { id: 'chem-11-3', subject: 'Chemistry', classLevel: '11', name: 'Chemical Bonding & Molecular Structure', status: 'revised', weightage: 'High' },
  { id: 'chem-11-4', subject: 'Chemistry', classLevel: '11', name: 'Chemical Thermodynamics', status: 'in_progress', weightage: 'High' },
  { id: 'chem-11-5', subject: 'Chemistry', classLevel: '11', name: 'Chemical & Ionic Equilibrium', status: 'in_progress', weightage: 'High' },
  { id: 'chem-11-6', subject: 'Chemistry', classLevel: '11', name: 'Redox Reactions & Periodicity', status: 'revised', weightage: 'Medium' },
  { id: 'chem-11-7', subject: 'Chemistry', classLevel: '11', name: 'General Organic Chemistry (GOC) & Isomerism', status: 'revised', weightage: 'High' },
  { id: 'chem-11-8', subject: 'Chemistry', classLevel: '11', name: 'Hydrocarbons', status: 'in_progress', weightage: 'High' },
  // Chemistry Class 12
  { id: 'chem-12-1', subject: 'Chemistry', classLevel: '12', name: 'Solutions & Colligative Properties', status: 'revised', weightage: 'High' },
  { id: 'chem-12-2', subject: 'Chemistry', classLevel: '12', name: 'Electrochemistry', status: 'in_progress', weightage: 'High' },
  { id: 'chem-12-3', subject: 'Chemistry', classLevel: '12', name: 'Chemical Kinetics', status: 'revised', weightage: 'High' },
  { id: 'chem-12-4', subject: 'Chemistry', classLevel: '12', name: 'd & f Block Elements & Coordination Compounds', status: 'in_progress', weightage: 'High' },
  { id: 'chem-12-5', subject: 'Chemistry', classLevel: '12', name: 'Haloalkanes, Alcohols, Phenols & Ethers', status: 'not_started', weightage: 'High' },
  { id: 'chem-12-6', subject: 'Chemistry', classLevel: '12', name: 'Aldehydes, Ketones, Carboxylic Acids & Amines', status: 'not_started', weightage: 'High' },
  { id: 'chem-12-7', subject: 'Chemistry', classLevel: '12', name: 'Biomolecules & Practical Organic Chemistry', status: 'not_started', weightage: 'Medium' },

  // Maths Class 11
  { id: 'math-11-1', subject: 'Maths', classLevel: '11', name: 'Sets, Relations & Functions', status: 'revised', weightage: 'Core' },
  { id: 'math-11-2', subject: 'Maths', classLevel: '11', name: 'Quadratic Equations & Complex Numbers', status: 'revised', weightage: 'High' },
  { id: 'math-11-3', subject: 'Maths', classLevel: '11', name: 'Sequences & Series (AP, GP, AGP)', status: 'revised', weightage: 'High' },
  { id: 'math-11-4', subject: 'Maths', classLevel: '11', name: 'Permutations, Combinations & Binomial Theorem', status: 'in_progress', weightage: 'High' },
  { id: 'math-11-5', subject: 'Maths', classLevel: '11', name: 'Straight Lines & Circles', status: 'revised', weightage: 'High' },
  { id: 'math-11-6', subject: 'Maths', classLevel: '11', name: 'Conic Sections (Parabola, Ellipse, Hyperbola)', status: 'in_progress', weightage: 'High' },
  { id: 'math-11-7', subject: 'Maths', classLevel: '11', name: 'Trigonometry & Statistics', status: 'revised', weightage: 'Medium' },
  // Maths Class 12
  { id: 'math-12-1', subject: 'Maths', classLevel: '12', name: 'Matrices & Determinants', status: 'revised', weightage: 'High' },
  { id: 'math-12-2', subject: 'Maths', classLevel: '12', name: 'Limits, Continuity & Differentiability', status: 'revised', weightage: 'High' },
  { id: 'math-12-3', subject: 'Maths', classLevel: '12', name: 'Application of Derivatives (AOD)', status: 'in_progress', weightage: 'High' },
  { id: 'math-12-4', subject: 'Maths', classLevel: '12', name: 'Indefinite & Definite Integration', status: 'in_progress', weightage: 'High' },
  { id: 'math-12-5', subject: 'Maths', classLevel: '12', name: 'Area Under Curves & Differential Equations', status: 'not_started', weightage: 'High' },
  { id: 'math-12-6', subject: 'Maths', classLevel: '12', name: 'Vector Algebra & 3D Geometry', status: 'revised', weightage: 'High' },
  { id: 'math-12-7', subject: 'Maths', classLevel: '12', name: 'Probability', status: 'not_started', weightage: 'High' },
];

export const MOTIVATIONAL_QUOTES: Array<{ en: string; bn: string; author: string }> = [
  {
    en: 'Consistency beats last-month panic. One honest chapter today moves your rank by thousands.',
    bn: 'নিয়মিত অভ্যাস শেষ মুহূর্তের তাড়াহুড়োর চেয়ে শক্তিশালী। আজকের একটি সৎ অধ্যায় আপনার র‍্যাঙ্ক হাজারে এগিয়ে নিয়ে যাবে।',
    author: 'JEE Streak Daily',
  },
  {
    en: 'Solve the tough PYQ twice — once to learn the trick, once to own the speed.',
    bn: 'কঠিন PYQ দুবার সমাধান করো — একবার কৌশল শেখার জন্য, আরেকবার গতি আয়ত্ত করার জন্য।',
    author: 'Aspirant Playbook',
  },
  {
    en: 'Jadavpur University, NIT Durgapur, and IIT Kharagpur are built one 5:30 AM morning at a time.',
    bn: 'যাদবপুর বিশ্ববিদ্যালয়, এনআইটি দুর্গাপুর আর আইআইটি খড়্গপুর গড়ে ওঠে প্রতিদিনের সকাল ৫:৩০-এর অধ্যবসায়ে।',
    author: 'West Bengal Aspirants',
  },
  {
    en: 'Your mock test score is a diagnostic report, never a verdict. Fix three mistakes today.',
    bn: 'মক টেস্টের নম্বর কেবল একটি বিশ্লেষণ, চূড়ান্ত রায় নয়। আজ তিনটি ভুল শুধরে নাও।',
    author: 'Rank Hunter Ethos',
  },
  {
    en: 'NCERT Chemistry lines are hidden +4 marks waiting for anyone who reads them calmly.',
    bn: 'এনসিইআরটি রসায়নের প্রতিটি লাইনে লুকিয়ে আছে +৪ নম্বর — শুধু মন দিয়ে পড়ার অপেক্ষা।',
    author: 'Topper Habit',
  },
  {
    en: 'Protect your focus block like exam hall hours. Zero notifications, pure problem-solving.',
    bn: 'পড়ার সময়টুকু পরীক্ষার হলের মতো রক্ষা করো। কোনো নোটিফিকেশন নয়, শুধু অঙ্ক আর সমাধান।',
    author: 'Deep Work Rule',
  },
  {
    en: 'Small daily streaks compound into unstoppable exam-day confidence.',
    bn: 'প্রতিদিনের ছোট ছোট স্ট্রিক জমে পরীক্ষার দিনের অদম্য আত্মবিশ্বাস তৈরি করে।',
    author: 'JEE Streak Daily',
  },
];
