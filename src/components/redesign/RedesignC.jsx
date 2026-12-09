// The site in the visual language of apple.com. The live site uses SiteNav, SiteHome and
// SiteFooter (see App.jsx); #/redesign-c/listening keeps the Apple-style Listening page preview.
// Layout, type scale, colours and motion follow Apple's site; no Apple logo, imagery or font files are used.
import { useEffect, useMemo, useRef, useState } from 'react';
import { askForAccess, askToSignIn, isTrialPractice } from '../../lib/access.js';
import { SECTIONS, LISTENING_GROUPS, ALL_LISTENING, resultsById, nextListening, scoreText, bandText } from './data.js';
import { LogoMark } from '../Icons.jsx';
import { useNightMode } from '../../lib/theme.js';
import '../../styles/redesign-fonts.css';
import '../../styles/redesign-c.css';

const sec = (id) => SECTIONS.find((s) => s.id === id);
const hrefOf = (s) => s.href;

const MENUS = [
  { id: 'listening', label: 'Listening', explore: '#/wave-listening', items: ['wave', 'lprac', 'lpred', 'lmar'] },
  { id: 'reading', label: 'Reading', explore: '#/reading-practice', items: ['rpas', 'rfoc', 'rpred', 'rmar'] },
  { id: 'writing', label: 'Writing', explore: '#/prediction/writing', items: ['wpred'] },
  { id: 'mock', label: 'Mock', href: '#/mock' },
  { id: 'vocab', label: 'Vocabulary', href: '#/vocabulary' },
  { id: 'rating', label: 'Rating', href: '#/rating' },
];
const TEACHER = [
  { id: 'students', label: 'Students', href: '#/students' },
  { id: 'practice', label: 'Practice', href: '#/practice' },
  { id: 'mock-results', label: 'Mock results', href: '#/mock-results' },
];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// In-page jumps: the site uses hash routes, so a plain #anchor link would change the page.
const jump = (id) => (e) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
};

/* ---------- motion helpers ---------- */

// Apple-style scroll reveal: anything marked data-reveal fades up once it enters the viewport.
function useReveal(dep) {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll('[data-reveal]:not(.is-in)');
    if (reduced() || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
  return ref;
}

// A number that counts up the first time it is seen.
function Count({ to }) {
  const ref = useRef(null);
  const [n, setN] = useState(typeof to === 'number' ? 0 : to);
  useEffect(() => {
    if (typeof to !== 'number') { setN(to); return; }
    const el = ref.current;
    if (reduced() || !el) { setN(to); return; }
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1400);
        setN(Math.round(to * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);
  return <span ref={ref}>{n}</span>;
}

const Chevron = () => (
  <svg className="rdc-chev" viewBox="0 0 8 14" aria-hidden="true">
    <path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- night mode switch: a moon by day, a sun by night ---------- */

function NightButton({ onPointerEnter }) {
  const [dark, toggle] = useNightMode();
  return (
    <button
      className="rdc-gn__night"
      type="button"
      aria-label="Night mode"
      aria-pressed={dark}
      title={dark ? 'Switch to day mode' : 'Switch to night mode'}
      onClick={toggle}
      onPointerEnter={onPointerEnter}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="10" cy="10" r="3.4" />
            <path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M15.5 4.5l-1.1 1.1M5.6 14.4l-1.1 1.1" />
          </>
        ) : (
          <path d="M16.8 12.1A7.2 7.2 0 0 1 7.9 3.2a7.2 7.2 0 1 0 8.9 8.9Z" />
        )}
      </svg>
    </button>
  );
}

/* ---------- global nav with flyout menus ---------- */

export function SiteNav({ active = null, teacher = false }) {
  const menus = teacher ? [...MENUS.filter((m) => m.items || m.id === 'rating'), ...TEACHER] : MENUS;
  const [open, setOpen] = useState(null); // desktop flyout id
  const [mobile, setMobile] = useState(false);
  const closeT = useRef();
  const menu = menus.find((m) => m.id === open && m.items);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && (setOpen(null), setMobile(false));
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = mobile ? 'hidden' : '';
    return () => (document.documentElement.style.overflow = '');
  }, [mobile]);

  const enter = (id) => {
    clearTimeout(closeT.current);
    setOpen(id);
  };
  const leave = () => {
    closeT.current = setTimeout(() => setOpen(null), 120);
  };

  return (
    <div className="rdc rdc--part">
      <header className={`rdc-gn ${menu ? 'has-flyout' : ''} ${mobile ? 'is-mobile-open' : ''}`} onPointerLeave={leave}>
        <nav className="rdc-gn__bar" aria-label="Global">
          <a className="rdc-gn__brand" href="#/" aria-label="READING_CDI home" onPointerEnter={() => enter(null)}>
            <LogoMark size={30} />
            <span className="rdc-gn__word" aria-hidden="true">
              READING<span>_</span>CDI
            </span>
          </a>
          <ul className="rdc-gn__list">
            {menus.map((m) => (
              <li key={m.id} onPointerEnter={() => enter(m.items ? m.id : null)}>
                <a
                  href={m.items ? m.explore : m.href}
                  aria-current={active === m.id ? 'page' : undefined}
                  aria-expanded={m.items ? open === m.id : undefined}
                  onFocus={() => enter(m.items ? m.id : null)}
                >
                  {m.label}
                </a>
              </li>
            ))}
          </ul>
          <NightButton onPointerEnter={() => enter(null)} />
          <a className="rdc-gn__icon" href="#/profile" aria-label="Profile" aria-current={active === 'profile' ? 'page' : undefined} onPointerEnter={() => enter(null)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="7" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M3.6 17.2c.9-3.2 3.4-5 6.4-5s5.5 1.8 6.4 5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </a>
          <button className="rdc-gn__burger" type="button" aria-label={mobile ? 'Close menu' : 'Menu'} aria-expanded={mobile} onClick={() => setMobile((v) => !v)}>
            <span />
            <span />
          </button>
        </nav>

        {/* Desktop flyout: one panel, its content swaps per menu. */}
        <div className="rdc-fly" aria-hidden={!menu} onPointerEnter={() => clearTimeout(closeT.current)}>
          {menu && (
            <div className="rdc-fly__in" key={menu.id}>
              <div className="rdc-fly__col">
                <h2>Explore {menu.label}</h2>
                <ul className="rdc-fly__big">
                  {menu.items.map((id, i) => {
                    const s = sec(id);
                    return (
                      <li key={id} style={{ '--i': i }}>
                        <a href={hrefOf(s)} onClick={() => setOpen(null)}>
                          {s.name}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="rdc-fly__col rdc-fly__col--small">
                <h2>Quick links</h2>
                <ul>
                  {menu.items.map((id, i) => {
                    const s = sec(id);
                    return (
                      <li key={id} style={{ '--i': i + 2 }}>
                        <a href={hrefOf(s)}>
                          {s.count} {s.unit} · {s.time}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Mobile menu: full screen, items fade in one after another. */}
        <div className="rdc-mm" hidden={!mobile}>
          <ul>
            {[...menus, { id: 'profile', label: 'Profile', href: '#/profile' }].map((m, i) => (
              <li key={m.id} style={{ '--i': i }}>
                <a href={m.items ? m.explore : m.href} onClick={() => setMobile(false)}>
                  {m.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </header>
      <div className={`rdc-scrim ${menu ? 'is-on' : ''}`} aria-hidden="true" />
    </div>
  );
}

/* ---------- product "shots": honest drawings of the test screens ---------- */

function PlayerShot() {
  // The waveform moves only while it is on screen, so it costs nothing elsewhere on the page.
  const ref = useRef(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (reduced() || !ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`rdc-shot rdc-player ${live ? 'is-live' : ''}`} aria-hidden="true">
      <div className="rdc-player__top">
        <span>Part 1 · Questions 1–10</span>
        <b>29:41</b>
      </div>
      <div className="rdc-wave">
        {Array.from({ length: 44 }, (_, i) => (
          <i key={i} style={{ '--i': i, '--h': `${28 + ((i * 37) % 60)}%` }} />
        ))}
      </div>
      <div className="rdc-player__bar">
        <span />
      </div>
      <ol className="rdc-player__qs">
        {[1, 2, 3, 4].map((n) => (
          <li key={n}>
            <em>{n}</em>
            <span style={{ width: `${46 + n * 7}%` }} />
            <u />
          </li>
        ))}
      </ol>
    </div>
  );
}

function PassageShot() {
  return (
    <div className="rdc-shot rdc-passage" aria-hidden="true">
      <div className="rdc-passage__text">
        {['A', 'B', 'C'].map((p, k) => (
          <div key={p} className="rdc-passage__p">
            <em>{p}</em>
            <div>
              {[92, 100, 84, 96, 60].map((w, i) => (
                <span key={i} className={k === 1 && i === 2 ? 'is-hl' : ''} style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <ol className="rdc-passage__qs">
        {['TRUE', 'FALSE', 'NOT GIVEN', 'TRUE'].map((a, i) => (
          <li key={i}>
            <em>{i + 1}</em>
            <span />
            <b className={i === 1 ? 'is-on' : ''}>{a}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ChartShot() {
  const bars = [52, 74, 38, 88, 63, 46];
  return (
    <div className="rdc-shot rdc-chart" aria-hidden="true">
      <div className="rdc-chart__plot">
        {bars.map((h, i) => (
          <span key={i} style={{ '--h': `${h}%`, '--i': i }} />
        ))}
      </div>
      <div className="rdc-chart__lines">
        <span style={{ width: '94%' }} />
        <span style={{ width: '88%' }} />
        <span style={{ width: '70%' }} />
      </div>
    </div>
  );
}

/* ---------- home ---------- */

function Tile({ tone = 'light', title, lead, primary, secondary, children, className = '' }) {
  return (
    <section className={`rdc-tile rdc-tile--${tone} ${className}`}>
      <div className="rdc-tile__copy" data-reveal>
        <h2>{title}</h2>
        <p>{lead}</p>
        <div className="rdc-ctas">
          {primary && (
            <a className="rdc-btn" href={primary.href} onClick={primary.onClick}>
              {primary.label}
            </a>
          )}
          {secondary && (
            <a className="rdc-btn rdc-btn--ghost" href={secondary.href}>
              {secondary.label}
            </a>
          )}
        </div>
      </div>
      {children && (
        <div className="rdc-tile__media" data-reveal>
          {children}
        </div>
      )}
    </section>
  );
}

function Carousel() {
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const onScroll = () => {
    const el = track.current;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  const page = (dir) => {
    const el = track.current;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
  };
  return (
    <section className="rdc-shelf" aria-labelledby="rdc-shelf-h">
      <h2 id="rdc-shelf-h" data-reveal>
        Explore every section.
      </h2>
      <div className="rdc-shelf__track" ref={track} onScroll={onScroll}>
        {SECTIONS.map((s, i) => (
          <a key={s.id} className={`rdc-card rdc-card--${s.skill}`} href={hrefOf(s)} style={{ '--i': i }}>
            <span className="rdc-card__skill">{s.skill === 'more' ? (s.id === 'mock' ? 'Mock' : 'Vocabulary') : s.skill}</span>
            <b className="rdc-card__name">{s.name}</b>
            <span className="rdc-card__note">{s.note}</span>
            <span className="rdc-card__count">
              {s.count}
              <small> {s.unit}</small>
            </span>
          </a>
        ))}
      </div>
      <div className="rdc-paddles">
        <button type="button" aria-label="Previous" disabled={edge.start} onClick={() => page(-1)}>
          <Chevron />
        </button>
        <button type="button" aria-label="Next" disabled={edge.end} onClick={() => page(1)}>
          <Chevron />
        </button>
      </div>
    </section>
  );
}

// `access`: what the visitor may open. Locked tests ask to sign in (or for the teacher's
// approval) instead of opening, exactly like the section pages do.
export function SiteHome({ practice, access = { open: true } }) {
  const results = useMemo(() => resultsById(practice), [practice]);
  const done = useMemo(() => new Set(results.keys()), [results]);
  return (
    <div className="rdc rdc--part">
      <Home done={done} access={access} />
    </div>
  );
}

function Home({ done, access = { open: true } }) {
  const next = nextListening(done);
  const canOpen = access.open || (access.signedIn && isTrialPractice(next.id));
  const onStart = canOpen
    ? undefined
    : (e) => {
        e.preventDefault();
        if (access.signedIn) askForAccess(next.title, 'listening-practice');
        else askToSignIn(next.title, 'practice');
      };
  const ref = useReveal('home');
  const grid = ['lprac', 'lpred', 'rfoc', 'rpred', 'mock', 'vocab'].map(sec);
  return (
    <div ref={ref}>
      <Tile
        className="rdc-hero"
        title={next.title}
        lead="Your next listening test. 40 questions, 30 minutes."
        primary={{ label: 'Start test', href: next.href, onClick: onStart }}
        secondary={{ label: 'All listening tests', href: '#/wave-listening' }}
      >
        <PlayerShot />
      </Tile>

      <Tile
        tone="dark"
        title="Reading Passages"
        lead={`${sec('rpas').count} passages. Every question type.`}
        primary={{ label: 'Start reading', href: sec('rpas').href }}
        secondary={{ label: 'Focus Reading', href: sec('rfoc').href }}
      >
        <PassageShot />
      </Tile>

      <Tile
        tone="parchment"
        title="Writing Prediction"
        lead="Task 1 charts. Task 2 essays."
        primary={{ label: 'Start writing', href: sec('wpred').href }}
        secondary={{ label: `${sec('wpred').count} tasks`, href: sec('wpred').href }}
      >
        <ChartShot />
      </Tile>

      <div className="rdc-grid">
        {grid.map((s, i) => (
          <section key={s.id} className={`rdc-gt ${i % 3 === 1 ? 'rdc-gt--dark' : ''}`}>
            <div data-reveal>
              <h2>{s.name}</h2>
              <p>{s.note}.</p>
              <div className="rdc-ctas">
                <a className="rdc-btn" href={hrefOf(s)}>
                  Start
                </a>
                <a className="rdc-btn rdc-btn--ghost" href={hrefOf(s)}>
                  See all
                </a>
              </div>
            </div>
            <div className="rdc-gt__num" data-reveal>
              <Count to={typeof s.count === 'number' ? s.count : s.count} />
              <small>{s.unit}</small>
            </div>
          </section>
        ))}
      </div>

      <Carousel />
    </div>
  );
}

/* ---------- listening product page ---------- */

function LocalNav({ next }) {
  const [stuck, setStuck] = useState(false);
  const sentinel = useRef(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: '-44px 0px 0px 0px' });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <div ref={sentinel} />
      <nav className={`rdc-ln ${stuck ? 'is-stuck' : ''}`} aria-label="Listening">
        <div className="rdc-ln__in">
          <b>Listening</b>
          <a href="#rdc-tests" onClick={jump('rdc-tests')}>Tests</a>
          <a href="#rdc-progress" onClick={jump('rdc-progress')}>Progress</a>
          <a className="rdc-btn rdc-btn--sm" href={next.href}>
            Start next
          </a>
        </div>
      </nav>
    </>
  );
}

function Statement({ words }) {
  // Apple's scroll-lit sentence: words light up one by one as the paragraph scrolls up the screen.
  const list = words.split(' ');
  const ref = useRef(null);
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (reduced()) { setLit(list.length); return; }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = ref.current.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.3 + r.height * 0.3);
      setLit(Math.round(Math.max(0, Math.min(1, p)) * list.length));
    };
    const onScroll = () => raf || (raf = requestAnimationFrame(update));
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [list.length]);
  return (
    <p className="rdc-statement" ref={ref}>
      {list.map((w, i) => (
        <span key={i} className={i < lit ? 'is-lit' : ''}>
          {w}{' '}
        </span>
      ))}
    </p>
  );
}

function Listening({ results, done }) {
  const [group, setGroup] = useState(LISTENING_GROUPS[0].id);
  const g = LISTENING_GROUPS.find((x) => x.id === group) ?? LISTENING_GROUPS[0];
  const next = nextListening(done);
  const nextInGroup = g.tests.find((t) => !done.has(t.id));
  const doneCount = ALL_LISTENING.filter((t) => done.has(t.id)).length;
  const waves = LISTENING_GROUPS.filter((x) => /^\d+$/.test(x.id)).length;
  const ref = useReveal(group);
  const bands = ALL_LISTENING.map((t) => results.get(t.id)?.band).filter((b) => b != null);
  const best = bands.length ? Math.max(...bands.map(Number)).toFixed(1) : '–';

  return (
    <div ref={ref}>
      <LocalNav next={next} />

      <section className="rdc-phero">
        <h1 data-reveal>Listening.</h1>
        <p data-reveal>
          {ALL_LISTENING.length} full tests in the CDI format.
        </p>
        <div className="rdc-ctas" data-reveal>
          <a className="rdc-btn" href={next.href}>
            Start {next.title}
          </a>
          <a className="rdc-btn rdc-btn--ghost" href="#rdc-tests" onClick={jump('rdc-tests')}>
            Choose a test
          </a>
        </div>
        <div className="rdc-phero__shot" data-reveal>
          <PlayerShot />
        </div>
      </section>

      <section className="rdc-statement-wrap">
        <Statement
          words={`${sec('wave').count} tests across ${waves} waves. ${sec('lprac').count} more with transcripts. Every test runs on the clock, like exam day.`}
        />
      </section>

      <section className="rdc-tests" id="rdc-tests" aria-labelledby="rdc-tests-h">
        <h2 id="rdc-tests-h" data-reveal>
          Which test is next?
        </h2>
        <div className="rdc-seg" role="group" aria-label="Wave" data-reveal>
          {LISTENING_GROUPS.map((x) => (
            <button key={x.id} type="button" aria-pressed={group === x.id} onClick={() => setGroup(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
        <ul className="rdc-tcards" key={g.id}>
          {g.tests.map((t, i) => {
            const r = results.get(t.id);
            const isNext = nextInGroup?.id === t.id;
            return (
              <li key={t.id} style={{ '--i': Math.min(i, 12) }}>
                <a className={`rdc-tcard ${isNext ? 'is-next' : ''}`} href={t.href}>
                  {isNext && <span className="rdc-tcard__badge">Next</span>}
                  <span className="rdc-tcard__no">{g.name}</span>
                  <b>{t.title.replace(/^.* · /, '')}</b>
                  <span className="rdc-tcard__meta">
                    {r ? (
                      <>
                        {scoreText(r)}
                        {bandText(r) && <> · Band {bandText(r)}</>}
                      </>
                    ) : (
                      `${t.questions} questions · 30 min`
                    )}
                  </span>
                  <span className="rdc-tcard__go">
                    {r ? 'Retake' : 'Start'} <Chevron />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rdc-stats" id="rdc-progress" aria-labelledby="rdc-stats-h">
        <h2 id="rdc-stats-h" data-reveal>
          Your listening, so far.
        </h2>
        <dl>
          <div data-reveal>
            <dt>Tests done</dt>
            <dd>
              <Count to={doneCount} />
            </dd>
          </div>
          <div data-reveal>
            <dt>Tests to go</dt>
            <dd>
              <Count to={ALL_LISTENING.length - doneCount} />
            </dd>
          </div>
          <div data-reveal>
            <dt>Best band</dt>
            <dd>{best}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

/* ---------- footer + page ---------- */

export function SiteFooter() {
  const cols = [
    { h: 'Listening', ids: ['wave', 'lprac', 'lpred', 'lmar'] },
    { h: 'Reading', ids: ['rpas', 'rfoc', 'rpred', 'rmar'] },
    { h: 'Writing and more', ids: ['wpred', 'mock', 'vocab'] },
  ];
  return (
    <footer className="rdc rdc--part-block rdc-foot">
      <div className="rdc-foot__in">
        <div className="rdc-foot__cols">
          {cols.map((c) => (
            <div key={c.h}>
              <h3>{c.h}</h3>
              <ul>
                {c.ids.map((id) => (
                  <li key={id}>
                    <a href={hrefOf(sec(id))}>{sec(id).name}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>Account</h3>
            <ul>
              <li>
                <a href="#/profile">Profile</a>
              </li>
              <li>
                <a href="#/rating">Rating</a>
              </li>
            </ul>
          </div>
        </div>
        <p className="rdc-foot__legal">READING_CDI · IELTS Listening, Reading and Writing practice in the CDI format.</p>
      </div>
    </footer>
  );
}

export function RedesignC({ sub, practice }) {
  const results = useMemo(() => resultsById(practice), [practice]);
  const done = useMemo(() => new Set(results.keys()), [results]);
  const page = sub === 'listening' ? 'listening' : 'home';
  useEffect(() => { window.scrollTo(0, 0); }, [page]);
  return (
    <div className="rdc">
      <SiteNav />
      <main className="rdc-main" key={page}>
        {page === 'listening' ? <Listening results={results} done={done} /> : <Home done={done} />}
      </main>
      <SiteFooter />
    </div>
  );
}
