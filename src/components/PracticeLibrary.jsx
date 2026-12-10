import { useMemo, useState } from 'react';
import { readingPractice } from '../data/readingPractice.js';
import { listeningPractice } from '../data/listeningPractice.js';
import { predictionListening } from '../data/predictionListening.js';
import { predictionReading } from '../data/predictionReading.js';
import { waveReading } from '../data/waveReading.js';
import { waveListening } from '../data/waveListening.js';
import { BookIcon, ListeningIcon, LockIcon, SearchIcon, Tick } from './Icons.jsx';
import { askToSignIn, isFreeNow, isTrialPractice } from '../lib/access.js';
import { PracticeSummary } from './PracticeSummary.jsx';

const tones = { 0: 'sky', 1: 'mint', 2: 'peach', 3: 'lilac', 4: 'rose' };
const count = (list, n) => list.filter((p) => p.group === n).length;
// WAVE Listening: WAVE 1, 2, … then the Real tests, each its own block.
const WAVES = [...new Set(waveListening.map((t) => t.wave))];
const waveName = (w) => (w === 'real' ? 'Real tests' : w === 'practice' ? 'Listening Practice' : `WAVE ${w}`);

// Reading: the WAVE folders first, then single passages grouped by passage number.
const READING_WAVES = [...new Set(waveReading.map((p) => p.wave))];
const groupName = (g) => (typeof g === 'string' && g.startsWith('wave-') ? `WAVE ${g.slice(5)}` : `Passage ${g}`);

// Listening: full tests in blocks of 25.
const LIBRARIES = {
  reading: {
    title: 'Reading Practice',
    icon: BookIcon,
    unit: 'passages',
    grouped: true,
    groupName,
    items: [
      ...waveReading.map((p) => ({ ...p, group: `wave-${p.wave}`, tone: 'peach', badge: `P${p.passage}`, meta: `Passage ${p.passage}` })),
      ...readingPractice.map((p) => ({ ...p, group: p.passage, badge: `P${p.passage}`, meta: `Passage ${p.passage}` })),
    ],
    filters: [...READING_WAVES.map((w) => `wave-${w}`), 1, 2, 3].map((g) => ({ id: g, label: groupName(g) })),
    subtitle: (items) =>
      `${items.length} real passages in CDI format · ${READING_WAVES.map((w) => `WAVE ${w} (${count(items, `wave-${w}`)})`).join(', ')}, Passage 1 (${count(items, 1)}), Passage 2 (${count(items, 2)}), Passage 3 (${count(items, 3)})`,
    search: 'Search passages, e.g. coral, history, sleep',
  },
  listening: {
    title: 'Listening Practice',
    icon: ListeningIcon,
    unit: 'tests',
    items: listeningPractice.map((t) => ({
      ...t,
      group: Math.min(4, Math.ceil(t.no / 25)),
      badge: String(t.no),
      meta: '4 parts · audio included',
    })),
    filters: [1, 2, 3, 4].map((n) => ({ id: n, label: n < 4 ? `${(n - 1) * 25 + 1}–${n * 25}` : '76+' })),
    subtitle: (items) => `${items.length} full IELTS Listening tests · 4 parts, 40 questions each, with audio and transcripts`,
    search: 'Find a test by number, e.g. 25',
  },
  wave: {
    title: 'WAVE Listening',
    icon: ListeningIcon,
    unit: 'tests',
    path: 'practice/wave',
    summary: false,
    grouped: true,
    trialName: 'Listening Practice Test 1',
    // The WAVE sets first (WAVE 1 at the top), then the Listening Practice tests.
    items: [
      ...waveListening.map((t) => ({
        ...t,
        group: t.wave,
        tone: tones[WAVES.indexOf(t.wave) % 5],
        badge: String(t.no),
        meta: '4 parts · audio included',
      })),
      ...listeningPractice.map((t) => ({
        ...t,
        group: 'practice',
        tone: 'lilac',
        path: 'practice/listening',
        badge: String(t.no),
        meta: '4 parts · audio included',
      })),
    ],
    filters: [...WAVES, 'practice'].map((w) => ({ id: w, label: waveName(w) })),
    subtitle: (items) =>
      `${count(items, 'practice') ? `${items.length} full IELTS Listening tests · ` : ''}${WAVES.map((w) => `${waveName(w)} (${count(items, w)})`).join(', ')}, then Listening Practice (${count(items, 'practice')})`,
    search: 'Find a test by number, e.g. 7',
  },
  'prediction-listening': {
    title: 'December Prediction · Listening',
    icon: ListeningIcon,
    unit: 'tests',
    path: 'prediction/listening',
    section: 'prediction',
    summary: false,
    trialName: 'one test',
    items: predictionListening.map((t) => ({ ...t, group: t.part, badge: `P${t.part}`, meta: `Part ${t.part} · audio included` })),
    filters: [1, 2, 3, 4].map((n) => ({ id: n, label: `Part ${n}` })),
    subtitle: (items) =>
      `${items.length} predicted Listening parts for December · Part 1 (${count(items, 1)}), Part 2 (${count(items, 2)}), Part 3 (${count(items, 3)}), Part 4 (${count(items, 4)})`,
    search: 'Search tests, e.g. museum, school, history',
  },
  'prediction-reading': {
    title: 'December Prediction · Reading',
    icon: BookIcon,
    unit: 'tests',
    path: 'prediction/reading',
    section: 'prediction',
    summary: false,
    trialName: 'Reading Prediction 1',
    // The printable version of each test.
    pdf: (p) => (p.pdf ? `prediction/reading/${p.id}.pdf` : null),
    items: predictionReading.map((t) => ({
      ...t,
      group: 0,
      badge: String(t.no),
      meta: t.passages.map((x) => `${x.title}${x.twice ? ' ×2' : ''}`).join(' · '),
    })),
    filters: [],
    subtitle: (items) => `${items.length} full Reading tests · 3 passages, 40 questions, 60 minutes · passages seen in exams from 17 October to 22 November`,
    search: 'Search by passage, e.g. potato, tea, Voynich',
  },
};

/** Reading or Listening Practice: every test, with the signed-in student's best score. */
export function PracticeLibrary({ skill = 'reading', results = [], attempts = [], signedIn = false, unlocked = signedIn }) {
  const lib = LIBRARIES[skill];
  const all = lib.items;
  const Icon = lib.icon;
  const href = (p) => `${import.meta.env.BASE_URL}${p.path ?? lib.path ?? `practice/${skill}`}/${p.id}.html`;
  const FILTERS = [{ id: 0, label: 'All' }, ...lib.filters];
  const [passage, setPassage] = useState(0);
  const [q, setQ] = useState('');
  // Signed in, but this section isn't opened for the account yet (one trial test only).
  const [gate, setGate] = useState(0);
  const gated = signedIn && !unlocked;
  const askForPractice = (title) => {
    if (!gated) return askToSignIn(title, 'practice');
    setGate((n) => n + 1);
    setTimeout(() => document.querySelector('.practice-gate')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
  };
  const best = useMemo(() => new Map(results.map((r) => [r.item, r])), [results]);
  const mine = useMemo(() => results.filter((r) => all.some((p) => p.id === r.item)), [results, all]);
  const done = all.filter((p) => best.has(p.id)).length;
  const pct = Math.round((done / all.length) * 100);

  const needle = q.trim().toLowerCase();
  const visible = all.filter(
    (p) =>
      (!passage || p.group === passage) &&
      (!needle || p.title.toLowerCase().includes(needle) || (p.meta || '').toLowerCase().includes(needle) || (p.no != null && String(p.no) === needle)),
  );

  const renderList = (list) => (
    <ul className="plib">
      {list.map((p) => {
        const r = best.get(p.id);
        const trial = !unlocked && signedIn && isTrialPractice(p.id);
        const free = isFreeNow(p.id); // open to everyone for now, no account needed
        const locked = !unlocked && !trial && !free;
        const Item = locked ? 'button' : 'a';
        return (
          <li key={p.id} className={lib.pdf && !locked && lib.pdf(p) ? 'plib__row--pdf' : undefined}>
            <Item
              className={`plib__item tone-${p.tone ?? tones[p.group]} ${r ? 'is-done' : ''} ${locked ? 'is-locked' : ''}`}
              {...(locked ? { type: 'button', onClick: () => askForPractice(p.title) } : { href: href(p) })}
            >
              <span className="plib__no">{p.badge}</span>
              <span className="plib__text">
                <strong>{p.title}</strong>
                <span className="muted-sm">
                  {p.meta}
                  {p.questions ? ` · ${p.questions} questions` : ''}
                </span>
              </span>
              {locked ? (
                <span className="plib__go" aria-label="Not open for your account">
                  <LockIcon size={15} />
                </span>
              ) : free && !r ? (
                <span className="pill pill--glass plib__score">Free today</span>
              ) : trial && !r ? (
                <span className="pill pill--glass plib__score">Free trial</span>
              ) : r ? (
                <span className="pill pill--glass plib__score">
                  <Tick size={12} /> {r.correct != null ? `${r.correct}/${r.total} · Band ${Number(r.band).toFixed(1)}` : 'Done'}
                </span>
              ) : (
                <span className="plib__go" aria-hidden="true">
                  →
                </span>
              )}
            </Item>
            {lib.pdf && !locked && lib.pdf(p) && (
              <a
                className="plib__pdf"
                href={`${import.meta.env.BASE_URL}${lib.pdf(p)}`}
                target="_blank"
                rel="noopener"
                title={`${p.title} as a PDF, to print`}
              >
                PDF
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section className="marathon" aria-labelledby="practice-lib-title">
      <header className="marathon__head card-white">
        <span className="marathon__icon">
          <Icon size={22} />
        </span>
        <div className="marathon__intro">
          <h2 id="practice-lib-title" className="marathon__title">
            {lib.title}
          </h2>
          <p className="muted-sm">{lib.subtitle(all)}</p>
        </div>
        {signedIn && (
          <div className="marathon__progress" aria-label={`${done} of ${all.length} ${lib.unit} done`}>
            <span className="marathon__count">
              {done}
              <small>/{all.length} done</small>
            </span>
            <span className="meter">
              <span style={{ width: `${pct}%` }} />
            </span>
          </div>
        )}
      </header>

      {gated && (
        <div className="practice-gate" key={gate} role="status">
          <p>
            <LockIcon size={16} /> <b>{lib.title} is not open for your account yet.</b> You can try{' '}
            {lib.trialName ?? (skill === 'reading' ? 'one passage' : 'Test 1')} for free; your teacher opens all {all.length} {lib.unit} for you.
          </p>
          <a className="btn btn--dark btn--sm" href="https://t.me/READING_CDI" target="_blank" rel="noopener">
            Ask on Telegram
          </a>
        </div>
      )}

      {signedIn && lib.summary !== false && mine.length > 0 && <PracticeSummary skill={skill} results={mine} attempts={attempts} title="My results" />}

      <div className="toolbar">
        <label className="search">
          <SearchIcon size={16} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={lib.search}
            aria-label={`Search ${lib.unit}`}
          />
        </label>
        {lib.filters.length > 0 && (
        <div className="seg-tabs" role="tablist" aria-label="Group">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={passage === f.id}
              className={`chip ${passage === f.id ? 'is-active' : ''}`}
              onClick={() => setPassage(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="empty card-white">
          <span className="empty__icon">
            <SearchIcon size={20} />
          </span>
          <h3 className="empty__title">No {lib.unit} match “{q}”</h3>
        </div>
      ) : (
        lib.grouped ? (
          <div className="plib-groups">
            {[...new Set(visible.map((p) => p.group))].map((g) => {
              const list = visible.filter((p) => p.group === g);
              return (
                <section key={g} className="plib-group" aria-label={(lib.groupName ?? waveName)(g)}>
                  <h3 className="plib-group__title">
                    {(lib.groupName ?? waveName)(g)} <small>{list.length} {list.length === 1 ? lib.unit.slice(0, -1) : lib.unit}</small>
                  </h3>
                  {renderList(list)}
                </section>
              );
            })}
          </div>
        ) : (
          renderList(visible)
        )
      )}
      {!signedIn && (
        <p className="muted-sm plib__hint">Create a free account to try one test. Your teacher then opens all {lib.unit} for you.</p>
      )}
    </section>
  );
}
