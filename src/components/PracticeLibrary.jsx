import { useMemo, useState } from 'react';
import { mainReading } from '../data/readingLibrary.js';
import { listeningBlocks } from '../data/listeningPractice.js';
import { predictionListening } from '../data/predictionListening.js';
import { predictionReading } from '../data/predictionReading.js';
import { waveReading } from '../data/waveReading.js';
import { waveListening } from '../data/waveListening.js';
import { BookIcon, ListeningIcon, LockIcon, SearchIcon, Tick } from './Icons.jsx';
import { askToSignIn, isFreeNow, isTrialPractice } from '../lib/access.js';
import { PracticeSummary } from './PracticeSummary.jsx';

// Names of Prediction tests that aren't open for this account are blurred (Practice names always show). The page gets made-up letters of
// the same length, so the real name can't be read by selecting the text or removing the blur.
const FILLER = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor'.replace(/ /g, '');
const scramble = (text = '') => {
  let n = text.length;
  return text.replace(/[\p{L}\p{N}]/gu, () => FILLER[n++ % FILLER.length]);
};

const tones = { 0: 'sky', 1: 'mint', 2: 'peach', 3: 'lilac', 4: 'rose' };
const count = (list, n) => list.filter((p) => p.group === n).length;
// Reading: the WAVE folders first, then single passages grouped by passage number.
const READING_WAVES = [...new Set(waveReading.map((p) => p.wave))];
// Listening: the WAVE folders (single parts) first, then the full tests in blocks of 25.
const LISTENING_WAVES = [...new Set(waveListening.map((t) => t.wave))];
const isWave = (g) => String(g).startsWith('wave-');
const groupName = (g) => (typeof g === 'string' && g.startsWith('wave-') ? `WAVE ${g.slice(5)}` : `Passage ${g}`);

const LIBRARIES = {
  reading: {
    title: 'Reading Practice',
    icon: BookIcon,
    unit: 'passages',
    grouped: true,
    groupName,
    items: [
      ...waveReading.map((p) => ({ ...p, group: `wave-${p.wave}`, tone: 'peach', badge: `P${p.passage}`, meta: `Passage ${p.passage}` })),
      ...mainReading.map((p) => ({ ...p, group: p.passage, badge: `P${p.passage}`, meta: `Passage ${p.passage}` })),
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
    grouped: true,
    groupName: (g) => (isWave(g) ? groupName(g) : `Tests ${listeningBlocks[g - 1].label}`),
    items: [
      ...waveListening.map((t) => ({ ...t, group: `wave-${t.wave}`, tone: 'peach', badge: `P${t.part}`, meta: `Part ${t.part} · audio included` })),
      ...listeningBlocks.flatMap((b) =>
        b.tests.map((t) => ({ ...t, group: b.id, tone: tones[b.id % 5], badge: String(t.no), meta: '4 parts · audio included' })),
      ),
    ],
    filters: [...LISTENING_WAVES.map((w) => ({ id: `wave-${w}`, label: `WAVE ${w}` })), ...listeningBlocks.map((b) => ({ id: b.id, label: b.label }))],
    subtitle: (items) =>
      `${LISTENING_WAVES.map((w) => `WAVE ${w}: ${count(items, `wave-${w}`)} single parts, 10 questions each`).join(' · ')} · ${items.filter((t) => t.no).length} full tests, 40 questions each · all with audio`,
    search: 'Find a test by number or name, e.g. 25 or art fairs',
  },
  'prediction-listening': {
    title: 'December–January Prediction · Listening',
    icon: ListeningIcon,
    unit: 'tests',
    path: 'prediction/listening',
    section: 'prediction',
    summary: false,
    trialName: 'one test',
    items: predictionListening.map((t) => ({ ...t, group: 1, badge: String(t.no), meta: '4 parts · audio included' })),
    filters: [],
    subtitle: (items) => `${items.length} full IELTS Listening tests predicted for December–January · 4 parts, 40 questions each, with audio`,
    search: 'Search tests, e.g. museum, school, history',
  },
  'prediction-reading': {
    title: 'December–January Prediction · Reading',
    icon: BookIcon,
    unit: 'tests',
    path: 'prediction/reading',
    section: 'prediction',
    summary: false,
    trialName: 'Prediction 1',
    // The printable version of each test.
    pdf: (p) => (p.pdf ? `prediction/reading/${p.id}.pdf` : null),
    items: predictionReading.map((t) => ({
      ...t,
      group: 0,
      badge: String(t.no),
      meta: t.passages.map((x) => x.title).join(' · '),
    })),
    filters: [],
    subtitle: (items) => `${items.length} full Reading tests · 3 passages, 40 questions, 60 minutes each`,
    search: 'Search by passage, e.g. glass, Pluto, cinema',
  },
};

/** Reading or Listening Practice: every test, with the signed-in student's best score. */
export function PracticeLibrary({ skill = 'reading', results = [], attempts = [], signedIn = false, unlocked = signedIn, checking = false }) {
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

  // Only Prediction hides names. `checking`: the session isn't known yet, so names stay blurred instead of flashing by.
  // The free trial test and tests the student has already done keep their names.
  const hidesNames = skill.startsWith('prediction');
  const nameHidden = (p) => hidesNames && (!unlocked || checking) && !isTrialPractice(p.id) && !isFreeNow(p.id) && !best.has(p.id);
  const someHidden = all.some(nameHidden);
  const publicName = (p) => (nameHidden(p) ? (lib.unit === 'tests' ? `Test ${p.no}` : 'This passage') : p.title);

  const needle = q.trim().toLowerCase();
  const visible = all.filter(
    (p) =>
      (!passage || p.group === passage) &&
      // A hidden name can't be found by searching for it either; test numbers still work.
      (!needle || (!nameHidden(p) && `${p.title}\n${p.meta || ''}`.toLowerCase().includes(needle)) || (p.no != null && String(p.no) === needle)),
  );

  const renderList = (list) => (
    <ul className="plib">
      {list.map((p) => {
        const r = best.get(p.id);
        const trial = !unlocked && isTrialPractice(p.id);
        const free = isFreeNow(p.id); // open to everyone for now, no account needed
        const locked = !unlocked && !trial && !free;
        const hidden = nameHidden(p);
        const Item = locked ? 'button' : 'a';
        return (
          <li key={p.id} className={lib.pdf && !locked && lib.pdf(p) ? 'plib__row--pdf' : undefined}>
            <Item
              className={`plib__item tone-${p.tone ?? tones[p.group]} ${r ? 'is-done' : ''} ${locked ? 'is-locked' : ''}`}
              {...(locked ? { type: 'button', onClick: () => askForPractice(publicName(p)) } : { href: href(p) })}
            >
              <span className="plib__no">{p.badge}</span>
              <span className="plib__text">
                {hidden ? (
                  <strong>
                    <span className="sr-only">{publicName(p)}, name hidden</span>
                    <span className="plib__blur" aria-hidden="true">{scramble(p.title)}</span>
                  </strong>
                ) : (
                  <strong>{p.title}</strong>
                )}
                <span className="muted-sm">
                  {hidden && p.passages ? <span className="plib__blur" aria-hidden="true">{scramble(p.meta)}</span> : p.meta}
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
            placeholder={someHidden && lib.unit === 'tests' ? 'Find a test by number, e.g. 7' : lib.search}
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
          {someHidden && !checking && <p className="muted-sm">Names of locked {lib.unit} are hidden, so they can’t be searched.</p>}
        </div>
      ) : (
        lib.grouped ? (
          <div className="plib-groups">
            {[...new Set(visible.map((p) => p.group))].map((g) => {
              const list = visible.filter((p) => p.group === g);
              return (
                <section key={g} className="plib-group" aria-label={lib.groupName(g)}>
                  <h3 className="plib-group__title">
                    {lib.groupName(g)} <small>{list.length} {list.length === 1 ? lib.unit.slice(0, -1) : lib.unit}</small>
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
        <p className="muted-sm plib__hint">One of the {lib.unit} is free to try. Create a free account to save your score; your teacher then opens all {lib.unit} for you.</p>
      )}
    </section>
  );
}
