// Option A: the library as an exam-day departure board (#/redesign-a, #/redesign-a/listening).
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SECTIONS, SKILLS, LISTENING_GROUPS, ALL_LISTENING, resultsById, nextListening, scoreText, bandText } from './data.js';
import '../../styles/redesign-fonts.css';
import '../../styles/redesign-a.css';

const BASE = '#/redesign-a';

/** Letters that flip in one after another, like a split-flap board. */
function Flap({ text }) {
  return (
    <span className="rda-flap" aria-label={text}>
      {[...text].map((ch, i) => (
        <span key={i} className="rda-flap__cell" style={{ '--i': i }} aria-hidden="true">
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  );
}

/** Animates rows from their old position to their new one when the order changes (FLIP). */
function useRerank(order) {
  const ref = useRef(null);
  const last = useRef(new Map());
  useLayoutEffect(() => {
    const rows = [...(ref.current?.querySelectorAll('[data-row]') ?? [])];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const row of rows) {
      const top = row.getBoundingClientRect().top;
      const before = last.current.get(row.dataset.row);
      if (before != null && before !== top && !reduce) {
        row.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'translateY(0)' }], {
          duration: 420,
          easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        });
      }
      last.current.set(row.dataset.row, top);
    }
  }, [order]);
  return ref;
}

function TopBar({ here }) {
  return (
    <header className="rda-top">
      <a className="rda-brand" href={BASE}>
        READING<span>_</span>CDI
      </a>
      <nav className="rda-nav" aria-label="Main">
        <a href={BASE} aria-current={here === 'home' ? 'page' : undefined}>
          Board
        </a>
        <a href={`${BASE}/listening`} aria-current={here === 'listening' ? 'page' : undefined}>
          Listening
        </a>
        <a href="#/rating">Rating</a>
        <a href="#/profile">Profile</a>
      </nav>
    </header>
  );
}

function Home({ done }) {
  const [skill, setSkill] = useState('all');
  const next = nextListening(done);
  const waveDone = ALL_LISTENING.filter((t) => done.has(t.id)).length;
  // The chosen skill rises to the top of the board; the rest stay below, dimmed.
  const rows = useMemo(() => {
    if (skill === 'all') return SECTIONS;
    return [...SECTIONS.filter((s) => s.skill === skill), ...SECTIONS.filter((s) => s.skill !== skill)];
  }, [skill]);
  const boardRef = useRerank(rows.map((r) => r.id).join());

  return (
    <>
      <section className="rda-next" aria-labelledby="rda-next-title">
        <div className="rda-next__head">
          <span className="rda-lamp" aria-hidden="true" />
          <h1 id="rda-next-title">Next test</h1>
          <span className="rda-next__count">
            {waveDone} of {ALL_LISTENING.length} listening tests done
          </span>
        </div>
        <p className="rda-next__title">
          <Flap text={next.title.toUpperCase().replace(' · ', ' ')} />
        </p>
        <div className="rda-next__foot">
          <dl className="rda-facts">
            <div>
              <dt>Skill</dt>
              <dd>Listening</dd>
            </div>
            <div>
              <dt>Questions</dt>
              <dd>{next.questions}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>30 min</dd>
            </div>
          </dl>
          <div className="rda-next__actions">
            <a className="rda-btn rda-btn--amber" href={next.href}>
              Start test
            </a>
            <a className="rda-btn rda-btn--ghost" href={`${BASE}/listening`}>
              Choose another
            </a>
          </div>
        </div>
      </section>

      <section className="rda-board" aria-labelledby="rda-board-title">
        <div className="rda-board__bar">
          <h2 id="rda-board-title">All sections</h2>
          <div className="rda-tabs" role="group" aria-label="Filter by skill">
            {[{ id: 'all', label: 'All' }, ...SKILLS].map((s) => (
              <button key={s.id} type="button" aria-pressed={skill === s.id} className="rda-tab" onClick={() => setSkill(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="rda-table">
          <div className="rda-row rda-row--head" aria-hidden="true">
            <span>Code</span>
            <span>Section</span>
            <span>Size</span>
            <span>Time</span>
            <span>
              <span className="sr-only">Open</span>
            </span>
          </div>
          <div ref={boardRef}>
            {rows.map((s) => {
              const dim = skill !== 'all' && s.skill !== skill;
              return (
                <a key={s.id} data-row={s.id} className={`rda-row ${dim ? 'is-dim' : ''}`} href={s.own ? `${BASE}/listening` : s.href}>
                  <span className="rda-code">
                    {s.code}
                  </span>
                  <span className="rda-name">
                    <b>{s.name}</b>
                    <small>{s.note}</small>
                  </span>
                  <span className="rda-num">
                    {s.count} <small>{s.unit}</small>
                  </span>
                  <span className="rda-time">
                    {s.time}
                  </span>
                  <span className="rda-go">
                    Open <span aria-hidden="true">→</span>
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

function Listening({ results, done }) {
  const [group, setGroup] = useState(LISTENING_GROUPS[0].id);
  const g = LISTENING_GROUPS.find((x) => x.id === group) ?? LISTENING_GROUPS[0];
  const next = g.tests.find((t) => !done.has(t.id));
  const gDone = g.tests.filter((t) => done.has(t.id)).length;

  return (
    <section className="rda-board rda-board--page" aria-labelledby="rda-l-title">
      <div className="rda-page-head">
        <a className="rda-back" href={BASE}>
          <span aria-hidden="true">←</span> Board
        </a>
        <h1 id="rda-l-title">Listening</h1>
        <p>
          {ALL_LISTENING.length} full tests, 40 questions each. Pick a block, then start any test.
        </p>
      </div>

      <div className="rda-tabs rda-tabs--scroll" role="group" aria-label="Tests">
        {LISTENING_GROUPS.map((x) => (
          <button key={x.id} type="button" aria-pressed={group === x.id} className="rda-tab" onClick={() => setGroup(x.id)}>
            {x.name} <small>{x.tests.length}</small>
          </button>
        ))}
      </div>

      <div className="rda-board__bar rda-board__bar--sub">
        <h2>{g.name}</h2>
        <span className="rda-next__count">
          {gDone} of {g.tests.length} done
        </span>
      </div>

      <div className="rda-table" key={g.id}>
        <div className="rda-row rda-row--head rda-row--test" aria-hidden="true">
          <span>No.</span>
          <span>Test</span>
          <span>Questions</span>
          <span>Score</span>
          <span>
            <span className="sr-only">Start</span>
          </span>
        </div>
        {g.tests.map((t, i) => {
          const r = results.get(t.id);
          const isNext = next?.id === t.id;
          return (
            <a key={t.id} className={`rda-row rda-row--test ${r ? 'is-done' : ''} ${isNext ? 'is-next' : ''}`} href={t.href} style={{ '--i': i }}>
              <span className="rda-code">
                {String(t.no).padStart(2, '0')}
              </span>
              <span className="rda-name">
                <b>{t.title}</b>
                {isNext && <small className="rda-status">Next</small>}
              </span>
              <span className="rda-num">
                {t.questions}
              </span>
              <span className="rda-score">
                {r ? (
                  <>
                    {scoreText(r)}
                    {bandText(r) && <small> · Band {bandText(r)}</small>}
                  </>
                ) : (
                  <small>Not taken</small>
                )}
              </span>
              <span className="rda-go">
                {r ? 'Retake' : 'Start'} <span aria-hidden="true">→</span>
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export function RedesignA({ sub, practice }) {
  const results = useMemo(() => resultsById(practice), [practice]);
  const done = useMemo(() => new Set(results.keys()), [results]);
  const page = sub === 'listening' ? 'listening' : 'home';
  return (
    <div className="rda">
      <TopBar here={page} />
      <main className="rda-main" key={page}>
        {page === 'listening' ? <Listening results={results} done={done} /> : <Home done={done} />}
      </main>
    </div>
  );
}
