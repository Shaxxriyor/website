// Option B: the library as a shelf of exam books (#/redesign-b, #/redesign-b/listening).
import { useMemo, useState } from 'react';
import { SECTIONS, SKILLS, LISTENING_GROUPS, ALL_LISTENING, resultsById, nextListening, scoreText, bandText } from './data.js';
import '../../styles/redesign-fonts.css';
import '../../styles/redesign-b.css';

const BASE = '#/redesign-b';

// Each book's cloth colour; light cloths take dark lettering.
const CLOTH = {
  wave: ['#2346d8', 'light'],
  lprac: ['#16267a', 'light'],
  lpred: ['#a9bdff', 'dark'],
  lmar: ['#5876ee', 'light'],
  rpas: ['#d93a1c', 'light'],
  rfoc: ['#ff9a7d', 'dark'],
  rpred: ['#8f2412', 'light'],
  rmar: ['#f6c3b5', 'dark'],
  wpred: ['#0e7c72', 'light'],
  mock: ['#f5b301', 'dark'],
  vocab: ['#6d2a66', 'light'],
};
// Books on a real shelf are not all one height.
const HEIGHTS = [100, 92, 96, 88, 100, 94, 90, 97, 100, 93, 98];

function TopBar() {
  return (
    <header className="rdb-top">
      <a className="rdb-brand" href={BASE}>
        READING<span>_</span>CDI
      </a>
      <nav className="rdb-nav" aria-label="Main">
        <a href={BASE}>Shelf</a>
        <a href={`${BASE}/listening`}>Listening</a>
        <a href="#/rating">Rating</a>
        <a href="#/profile">Profile</a>
      </nav>
    </header>
  );
}

function Home({ done }) {
  const next = nextListening(done);
  const groups = SKILLS.map((s) => ({ ...s, books: SECTIONS.filter((b) => b.skill === s.id) }));
  let n = 0;
  return (
    <>
      <section className="rdb-intro">
        <h1>Pick a book, start a test.</h1>
        <div className="rdb-next">
          <span className="rdb-next__label">Your next test</span>
          <b>{next.title}</b>
          <span className="rdb-next__meta">Listening · {next.questions} questions · 30 min</span>
          <a className="rdb-btn" href={next.href}>
            Start
          </a>
        </div>
      </section>

      <section className="rdb-shelf" aria-label="All sections">
        {groups.map((g) => (
          <div key={g.id} className="rdb-shelf__group" style={{ flexGrow: g.books.length }}>
            <ul className="rdb-books">
              {g.books.map((b) => {
                const [cloth, tone] = CLOTH[b.id];
                const i = n++;
                return (
                  <li key={b.id} style={{ '--cloth': cloth, '--h': `${HEIGHTS[i % HEIGHTS.length]}%`, '--i': i }}>
                    <a className={`rdb-book rdb-book--${tone}`} href={b.own ? `${BASE}/listening` : b.href}>
                      <span className="rdb-book__count">{b.count}</span>
                      <span className="rdb-book__unit">{b.unit}</span>
                      <span className="rdb-book__title">{b.name}</span>
                      <span className="rdb-book__time">{b.time}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
            <h2 className="rdb-shelf__label">{g.label}</h2>
          </div>
        ))}
      </section>
    </>
  );
}

function Listening({ results, done }) {
  const [group, setGroup] = useState(LISTENING_GROUPS[0].id);
  const g = LISTENING_GROUPS.find((x) => x.id === group) ?? LISTENING_GROUPS[0];
  const next = g.tests.find((t) => !done.has(t.id));
  const allDone = ALL_LISTENING.filter((t) => done.has(t.id)).length;

  return (
    <section className="rdb-open" aria-labelledby="rdb-l-title">
      <div className="rdb-cover">
        <a className="rdb-back" href={BASE}>
          <span aria-hidden="true">←</span> Shelf
        </a>
        <h1 id="rdb-l-title">Listening</h1>
        <p>
          {ALL_LISTENING.length} full tests · {allDone} done
        </p>
      </div>

      <div className="rdb-spread">
        <nav className="rdb-contents" aria-label="Waves">
          <h2>Contents</h2>
          <ul>
            {LISTENING_GROUPS.map((x) => {
              const d = x.tests.filter((t) => done.has(t.id)).length;
              return (
                <li key={x.id}>
                  <button type="button" aria-pressed={group === x.id} onClick={() => setGroup(x.id)}>
                    <span>{x.name}</span>
                    <i aria-hidden="true" />
                    <small>
                      {d ? `${d}/` : ''}
                      {x.tests.length}
                    </small>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="rdb-page" key={g.id}>
          <h2>{g.name}</h2>
          <ol className="rdb-tests">
            {g.tests.map((t, i) => {
              const r = results.get(t.id);
              const isNext = next?.id === t.id;
              return (
                <li key={t.id} style={{ '--i': i }}>
                  <a className={`rdb-test ${r ? 'is-done' : ''} ${isNext ? 'is-next' : ''}`} href={t.href}>
                    <span className="rdb-test__no">{t.no}</span>
                    <span className="rdb-test__name">{t.title.replace(/^.* · /, '')}</span>
                    <i aria-hidden="true" />
                    <span className="rdb-test__meta">
                      {r ? (
                        <>
                          {scoreText(r)}
                          {bandText(r) && ` · Band ${bandText(r)}`}
                        </>
                      ) : (
                        `${t.questions} questions`
                      )}
                    </span>
                    <span className="rdb-test__go">{isNext ? 'Start' : r ? 'Retake' : 'Open'}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function RedesignB({ sub, practice }) {
  const results = useMemo(() => resultsById(practice), [practice]);
  const done = useMemo(() => new Set(results.keys()), [results]);
  const page = sub === 'listening' ? 'listening' : 'home';
  return (
    <div className="rdb">
      <TopBar />
      <main className="rdb-main" key={page}>
        {page === 'listening' ? <Listening results={results} done={done} /> : <Home done={done} />}
      </main>
    </div>
  );
}
