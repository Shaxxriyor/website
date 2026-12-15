import { useState } from 'react';
import { PracticeLibrary } from './PracticeLibrary.jsx';
import { ArrowRight, DownloadIcon, EditIcon, LockIcon } from './Icons.jsx';
import { predictionTable } from '../data/predictionReading.js';
import { predictionWriting } from '../data/predictionWriting.js';
import { askForAccess, askToSignIn } from '../lib/access.js';

const PARTS = [
  { id: 'listening', label: 'Listening' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
];

const TONES = {
  opinion: 'rose',
  discussion: 'sky',
  'positive-negative': 'mint',
  advantages: 'lemon',
  'two-part': 'lilac',
  table: 'sky',
  bar: 'rose',
  pie: 'lemon',
  line: 'mint',
  map: 'lilac',
};

/** One Writing task: one button per type (chart type for Task 1, question type for Task 2).
 *  Each opens the page laid out like the PDF, showing only that type; locked like the other
 *  predictions until the teacher opens them. */
function WritingTask({ w, signedIn, unlocked }) {
  const base = import.meta.env.BASE_URL;
  const name = `Writing Task ${w.task}`;
  const items = [{ id: 'all', label: `All ${w.unit}`, count: w.total }, ...w.types];
  const ask = (what) => (signedIn ? askForAccess(what, 'prediction') : askToSignIn(what, 'practice'));
  const what = w.task === 1 ? 'Pick a chart type to see only those tests.' : 'Pick a question type to see only those questions.';
  return (
    <section className="wp" aria-labelledby={`wp-title-${w.task}`}>
      <header className="wp__head card-white">
        <span className="wp__icon" aria-hidden="true">
          <EditIcon size={20} />
        </span>
        <div className="wp__intro">
          <h2 id={`wp-title-${w.task}`} className="wp__title">
            {name}
          </h2>
          <p className="muted-sm">
            {w.title}: {w.total} {w.unit} predicted for this week. {what}
          </p>
        </div>
        {unlocked && (
          <a className="btn btn--glass btn--sm" href={`${base}${w.pdf}`} download>
            <DownloadIcon size={15} /> PDF
          </a>
        )}
      </header>
      <div className="wp__types">
        {items.map((t) => {
          const inner = (
            <>
              <span className="wp__count num">{t.count}</span>
              <span className="wp__label">{t.label}</span>
              <span className="wp__go" aria-hidden="true">
                {unlocked ? <ArrowRight size={16} /> : <LockIcon size={14} />}
              </span>
            </>
          );
          const cls = `wp__type tone-${TONES[t.id] ?? 'peach'} ${t.id === 'all' ? 'wp__type--all' : ''}`;
          return unlocked ? (
            <a key={t.id} className={cls} href={`${base}${w.page}#${t.id}`}>
              {inner}
            </a>
          ) : (
            <button key={t.id} type="button" className={`${cls} is-locked`} onClick={() => ask(`${name} · ${t.label}`)}>
              {inner}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Writing Prediction: Task 1 (charts, tables, maps) and Task 2 (essay questions). */
function WritingPrediction({ signedIn, unlocked }) {
  return (
    <div className="wp-tasks">
      {predictionWriting.tasks.map((w) => (
        <WritingTask key={w.task} w={w} signedIn={signedIn} unlocked={unlocked} />
      ))}
    </div>
  );
}

/** December Prediction: the tests predicted for this month's exams, Listening, Reading and Writing. */
export function PredictionView({ results = [], attempts = [], signedIn = false, unlocked = false, initial = 'listening', only = false }) {
  const [part, setPart] = useState(PARTS.some((p) => p.id === initial) ? initial : 'listening');
  return (
    <>
      {/* Opened from the Reading or Listening section: that skill only, no switch to the others. */}
      {!only && (
      <div className="seg-tabs pred-switch" role="tablist" aria-label="Skill">
        {PARTS.map((p) => (
          <button key={p.id} role="tab" aria-selected={part === p.id} className={`chip ${part === p.id ? 'is-active' : ''}`} onClick={() => setPart(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      )}
      {part === 'writing' ? (
        <WritingPrediction signedIn={signedIn} unlocked={unlocked} />
      ) : part === 'listening' ? (
        <PracticeLibrary key="prediction-listening" skill="prediction-listening" results={results} attempts={attempts} signedIn={signedIn} unlocked={unlocked} />
      ) : (
        <>
          {predictionTable && unlocked && (
            <a className="btn btn--glass btn--sm pred-table" href={`${import.meta.env.BASE_URL}prediction/reading/table.pdf`} target="_blank" rel="noopener">
              <DownloadIcon size={15} /> The prediction table: every passage, when and where it appeared (PDF)
            </a>
          )}
          <PracticeLibrary key="prediction-reading" skill="prediction-reading" results={results} attempts={attempts} signedIn={signedIn} unlocked={unlocked} />
        </>
      )}
    </>
  );
}
