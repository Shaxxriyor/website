// Shared, real content for the two redesign previews (#/redesign-a and #/redesign-b).
// Counts come from the same data files the live site uses; nothing here is invented.
import { waveListening } from '../../data/waveListening.js';
import { listeningPractice } from '../../data/listeningPractice.js';
import { readingPractice } from '../../data/readingPractice.js';
import { predictionWriting } from '../../data/predictionWriting.js';
import { predictionListening } from '../../data/predictionListening.js';
import { predictionReading } from '../../data/predictionReading.js';
import { focusReading } from '../../data/focusReading.js';
import { MOCKS } from '../../lib/mocks.js';

const BASE = import.meta.env.BASE_URL;

export const SKILLS = [
  { id: 'listening', label: 'Listening' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
  { id: 'more', label: 'Mock & Vocabulary' },
];

// `own: true` opens the redesign's own test list instead of the live section page.
export const SECTIONS = [
  { id: 'wave', code: 'L01', skill: 'listening', name: 'WAVE Listening', count: waveListening.length, unit: 'tests', time: '30 min', note: 'Full tests by wave', own: true, href: '#/wave-listening' },
  { id: 'lprac', code: 'L02', skill: 'listening', name: 'Listening Practice', count: listeningPractice.length, unit: 'tests', time: '30 min', note: 'Full tests with transcripts', own: true, href: '#/listening-practice' },
  { id: 'lpred', code: 'L03', skill: 'listening', name: 'Listening Prediction', count: predictionListening.length, unit: 'parts', time: '8 min', note: 'This month, part by part', href: '#/prediction/listening' },
  { id: 'lmar', code: 'L04', skill: 'listening', name: 'Listening Marathon', count: 20, unit: 'days', time: '30 min', note: 'Four parts a day', href: '#/listening-marathon' },
  { id: 'rpas', code: 'R01', skill: 'reading', name: 'Reading Passages', count: readingPractice.length, unit: 'passages', time: '20 min', note: 'Passages 1, 2 and 3', href: '#/reading-practice' },
  { id: 'rfoc', code: 'R02', skill: 'reading', name: 'Focus Reading', count: focusReading.length, unit: 'passages', time: '20 min', note: 'Every answer explained', href: '#/focus-reading' },
  { id: 'rpred', code: 'R03', skill: 'reading', name: 'Reading Prediction', count: predictionReading.length, unit: 'tests', time: '60 min', note: 'This month’s tests', href: '#/prediction/reading' },
  { id: 'rmar', code: 'R04', skill: 'reading', name: 'Reading Marathon', count: 20, unit: 'days', time: '20 min', note: 'With Uzbek translation', href: '#/reading-marathon' },
  { id: 'wpred', code: 'W01', skill: 'writing', name: 'Writing Prediction', count: predictionWriting.total, unit: 'tasks', time: '60 min', note: 'Task 1 charts, Task 2 essays', href: '#/prediction/writing' },
  { id: 'mock', code: 'M01', skill: 'more', name: 'Mock Tests', count: MOCKS.length, unit: MOCKS.length === 1 ? 'mock' : 'mocks', time: '2 h 30 min', note: 'Listening, Reading, Writing', href: '#/mock' },
  { id: 'vocab', code: 'V01', skill: 'more', name: 'Vocabulary', count: '2,952', unit: 'cards', time: '10 min', note: 'With Uzbek translations', href: '#/vocabulary' },
];

const waveName = (w) => (w === 'real' ? 'Real tests' : `WAVE ${w}`);

// Every full listening test, grouped: each WAVE in order, then the Real tests, then Listening Practice.
export const LISTENING_GROUPS = (() => {
  const groups = [];
  for (const t of waveListening) {
    let g = groups.find((x) => x.id === String(t.wave));
    if (!g) groups.push((g = { id: String(t.wave), name: waveName(t.wave), tests: [] }));
    g.tests.push({ id: t.id, no: t.no, title: t.title, questions: t.questions, href: `${BASE}practice/wave/${t.id}.html` });
  }
  groups.push({
    id: 'practice',
    name: 'Listening Practice',
    tests: listeningPractice.map((t) => ({ id: t.id, no: t.no, title: t.title, questions: t.questions, href: `${BASE}practice/listening/${t.id}.html` })),
  });
  return groups;
})();

export const ALL_LISTENING = LISTENING_GROUPS.flatMap((g) => g.tests.map((t) => ({ ...t, group: g.name })));

/** The student's best result per test id, from `me.practice`. */
export const resultsById = (practice = []) => new Map((practice ?? []).map((r) => [r.item, r]));

/** The first listening test the student has not done yet: what "Start" opens. */
export const nextListening = (done) => ALL_LISTENING.find((t) => !done.has(t.id)) ?? ALL_LISTENING[0];

export const scoreText = (r) => (r?.correct != null ? `${r.correct}/${r.total}` : r ? 'Done' : null);
export const bandText = (r) => (r?.band != null ? Number(r.band).toFixed(1) : null);
