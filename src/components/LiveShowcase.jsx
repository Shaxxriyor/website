import { useEffect, useRef, useState } from 'react';
import { bandFor } from '../lib/band.js';
import { prefersReducedMotion } from '../lib/motion.jsx';

// Self-running IELTS pieces for the home page. They move on their own while the page is
// open (no tap needed); browsers pause timers in background tabs, and with reduced motion
// they run at half speed without the movement effects.

const slow = () => (prefersReducedMotion() ? 2 : 1);
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Calls fn every `ms` (doubled under reduced motion) while mounted. */
function useEvery(ms, fn) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    const t = setInterval(() => saved.current(), ms * slow());
    return () => clearInterval(t);
  }, [ms]);
}

function LiveTag() {
  return (
    <span className="lv-tag">
      <i aria-hidden="true" />
      Live
    </span>
  );
}

/* ---------- 1. Band score meter: the site's own Reading band table ---------- */
const TARGETS = [27, 31, 34, 38, 24, 36];

function BandMeter() {
  const [score, setScore] = useState(TARGETS[0] - 14);
  const step = useRef({ i: 0, hold: 0 });
  useEvery(110, () => {
    const s = step.current;
    setScore((x) => {
      if (x < TARGETS[s.i]) return x + 1;
      if (++s.hold <= 22) return x;
      s.hold = 0;
      s.i = (s.i + 1) % TARGETS.length;
      return Math.max(0, TARGETS[s.i] - 14);
    });
  });
  const band = bandFor('reading', score, 40) ?? 0;
  return (
    <section className="lv lv--band" aria-label="Band score meter">
      <div className="lv__head">
        <h3>Band score</h3>
        <LiveTag />
      </div>
      <div className="gauge">
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--panel-solid)" strokeWidth="14" strokeLinecap="round" />
          <path
            className="gauge__arc"
            d="M20 100 A80 80 0 0 1 180 100"
            fill="none"
            stroke="var(--lime)"
            strokeWidth="14"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${(band / 9) * 100} 100`}
          />
          <g fill="var(--muted)" fontFamily="DM Mono, monospace" fontSize="7.5" textAnchor="middle">
            {[4, 5, 6, 7, 8, 9].map((b) => {
              const a = Math.PI * (1 - b / 9);
              return (
                <text key={b} x={100 + 64 * Math.cos(a)} y={100 - 64 * Math.sin(a) + 3}>
                  {b}
                </text>
              );
            })}
          </g>
          <g className="gauge__needle" style={{ transform: `rotate(${(band / 9) * 180 - 90}deg)` }}>
            <line x1="100" y1="100" x2="100" y2="36" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="100" cy="100" r="7" fill="var(--ink)" />
          </g>
        </svg>
        <div className="gauge__read">
          <span key={band} className="gauge__band">
            {band.toFixed(1)}
          </span>
          <span className="gauge__score">
            Reading <b>{score}</b>/40
          </span>
        </div>
      </div>
      <p className="lv__note">The band follows the same 40-question table your tests are scored with.</p>
    </section>
  );
}

/* ---------- 2. CDI Reading screen ---------- */
const LINES = [96, 88, 92, 70, 94, 85, 90, 60, 93, 80];
const QUESTIONS = [
  ['1. Pencils were first made in England.', 0],
  ['2. Graphite was easy to find.', 1],
  ['3. The eraser was added later.', 2],
];
const OPTS = ['TRUE', 'FALSE', 'NOT GIVEN'];

function CdiScreen() {
  const [left, setLeft] = useState(60 * 60);
  const [line, setLine] = useState(0);
  const [q, setQ] = useState(0); // 0..13: questions answered
  useEvery(1000, () => setLeft((x) => (x > 0 ? x - 1 : 3600)));
  useEvery(900, () => setLine((x) => (x + 1) % (LINES.length + 1)));
  useEvery(2400, () => setQ((x) => (x + 1) % 14));
  return (
    <section className="lv lv--cdi" aria-label="CDI Reading screen">
      <div className="lv__head">
        <h3>CDI Reading screen</h3>
        <LiveTag />
      </div>
      <div className="cdi">
        <div className="cdi__bar">
          <span>Reading · Passage 1</span>
          <span className="cdi__q">Questions 1–13</span>
          <span className={`cdi__timer ${left < 300 ? 'is-low' : ''}`}>{mmss(left)}</span>
        </div>
        <div className="cdi__body">
          <div className="cdi__text">
            <b>The History of the Pencil</b>
            {LINES.map((w, i) => (
              <span key={i} className={`cdi__ln ${i === line - 1 ? 'is-hl' : ''}`} style={{ width: `${w}%` }} />
            ))}
          </div>
          <div className="cdi__qs">
            {QUESTIONS.map(([text, answer], i) => (
              <div key={text} className="cdi__item">
                <span>{text}</span>
                <span className="cdi__chips">
                  {OPTS.map((o, j) => (
                    <b key={o} className={`cdi__chip ${q > i && j === answer ? 'on' : ''}`}>
                      {o}
                    </b>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="cdi__dots" aria-hidden="true">
          {Array.from({ length: 13 }, (_, i) => (
            <i key={i} className={i < q ? 'done' : i === q ? 'cur' : ''}>
              {i + 1}
            </i>
          ))}
        </div>
      </div>
      <p className="lv__note">The clock runs in real seconds and the questions answer themselves. Sample questions.</p>
    </section>
  );
}

/* ---------- 3. Listening player ---------- */
const BARS = 52;
const TOTAL = 598;
const GAPS = [
  ['11', 'Meet at the main', 'entrance'],
  ['12', 'Lunch is in the', 'garden'],
  ['13', 'Closed every', 'Tuesday'],
  ['14', 'Tickets include the', 'museum'],
];
const BASE = (() => {
  let seed = 7;
  return Array.from({ length: BARS }, (_, i) => {
    seed = (seed * 9301 + 49297) % 233280;
    return 0.25 + Math.abs(Math.sin(i * 0.37)) * 0.55 + (seed / 233280) * 0.2;
  });
})();

function ListeningPlayer() {
  const wave = useRef(null);
  const [pos, setPos] = useState(0);
  const [typing, setTyping] = useState({ gap: 0, chars: 0, pause: 0 });

  // Bars breathe every frame; DOM-only, no re-render.
  useEffect(() => {
    const bars = [...(wave.current?.children ?? [])];
    const still = prefersReducedMotion();
    let raf = 0;
    const frame = (t) => {
      bars.forEach((b, i) => {
        const live = still ? 1 : 0.65 + 0.35 * Math.sin(t / 180 + i * 0.6);
        b.style.height = `${Math.round(BASE[i] * live * 100)}%`;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEvery(1000, () => setPos((x) => (x >= TOTAL ? 0 : x + 1)));
  useEvery(170, () =>
    setTyping((s) => {
      if (s.pause > 0) return { ...s, pause: s.pause - 1 };
      if (s.gap >= GAPS.length) return { gap: 0, chars: 0, pause: 6 };
      const word = GAPS[s.gap][2];
      return s.chars + 1 >= word.length ? { gap: s.gap + 1, chars: 0, pause: 8 } : { ...s, chars: s.chars + 1 };
    }),
  );

  const played = Math.floor((pos / TOTAL) * BARS);
  return (
    <section className="lv lv--listen" aria-label="Listening player">
      <div className="lv__head">
        <h3>Listening · Part 2</h3>
        <LiveTag />
      </div>
      <div className="lwave" ref={wave} aria-hidden="true">
        {BASE.map((_, i) => (
          <i key={i} className={i <= played ? 'played' : ''} />
        ))}
      </div>
      <div className="lplayer">
        <span className="lplayer__btn" aria-hidden="true">
          ▶
        </span>
        <span className="mono">
          {mmss(pos)} / {mmss(TOTAL)}
        </span>
        <span className="mono lplayer__once">audio plays once</span>
      </div>
      <div className="lgaps">
        {GAPS.map(([n, lead, word], i) => {
          const done = i < typing.gap;
          const now = i === typing.gap;
          return (
            <div key={n} className="lgap">
              <span className="lgap__n">{n}</span>
              <span>{lead}</span>
              <span className={`lgap__slot ${done ? 'ok' : ''}`}>
                {done ? word : now ? word.slice(0, typing.chars) : ''}
                {now && <i className="lgap__caret" />}
              </span>
            </div>
          );
        })}
      </div>
      <p className="lv__note">The audio plays and the answers type themselves into the gaps.</p>
    </section>
  );
}

/* ---------- 4. Vocabulary card (Uzbek meanings) ---------- */
const WORDS = [
  ['abundant', 'Water is abundant in this region.', 'moʻl, serob'],
  ['convenience', 'The shop is open late for your convenience.', 'qulaylik'],
  ['essence', 'Time is of the essence in the exam.', 'mohiyat'],
  ['commence', 'The test will commence at nine.', 'boshlamoq'],
  ['astonish', 'The results astonished the teacher.', 'hayratda qoldirmoq'],
];

function VocabCard() {
  const [tick, setTick] = useState(0); // 30 ticks per side
  useEvery(100, () => setTick((x) => x + 1));
  const side = Math.floor(tick / 30) % 2; // 0 front, 1 back
  const word = WORDS[Math.floor(tick / 60) % WORDS.length];
  // Change the word only while the front is hidden, so the swap never shows.
  const shown = side === 1 || tick % 60 >= 3 ? word : WORDS[(Math.floor(tick / 60) + WORDS.length - 1) % WORDS.length];
  return (
    <section className="lv lv--vocab" aria-label="Vocabulary card">
      <div className="lv__head">
        <h3>Vocabulary</h3>
        <LiveTag />
      </div>
      <div className="vflip">
        <div className={`vflip__card ${side ? 'is-back' : ''}`}>
          <div className="vflip__face vflip__face--front">
            <small className="mono">4000 Essential Words 5</small>
            <b>{shown[0]}</b>
            <span>{shown[1]}</span>
          </div>
          <div className="vflip__face vflip__face--back">
            <small className="mono">Uzbekcha</small>
            <b lang="uz">{shown[2]}</b>
            <span>{shown[0]}</span>
          </div>
        </div>
      </div>
      <span className="vprog" aria-hidden="true">
        <i style={{ width: `${((tick % 30) / 30) * 100}%` }} />
      </span>
      <p className="lv__note">The card turns to its Uzbek meaning, then the next word comes up.</p>
    </section>
  );
}

/* ---------- 5. Paraphrase match (used in the Uzbek band) ---------- */
const PAIRS = [
  ['had a negative effect on', 'suffered from predation by', 'salbiy taʼsir koʻrsatdi'],
  ['pose a risk to', 'at risk from', 'xavf tugʻdiradi'],
  ['plenty of food', 'an ample food supply', 'ozuqa koʻp'],
  ['in the middle of winter', 'in midwinter', 'qish oʻrtasida'],
  ['sits on the eggs', 'incubates', 'tuxum bosadi'],
];

/** One field that blurs out, swaps its text and blurs back in, `delay` ms after its pair changes. */
function Morph({ text, delay, className, lang }) {
  const [shown, setShown] = useState(text);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (text === shown) return undefined;
    const a = setTimeout(() => setOut(true), delay);
    const b = setTimeout(() => {
      setShown(text);
      setOut(false);
    }, delay + 420);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [text, shown, delay]);
  return (
    <span className={`${className} ${out ? 'is-out' : ''}`} lang={lang}>
      {shown}
    </span>
  );
}

export function ParaphraseMorph() {
  const [i, setI] = useState(0);
  useEvery(3800, () => setI((x) => (x + 1) % PAIRS.length));
  const [q, p, uz] = PAIRS[i];
  return (
    <div className="pm" aria-label="Paraphrases from a Reading Marathon review">
      <div className="pm__row">
        <span className="pm__label mono">Question says</span>
        <Morph className="pm__box" text={q} delay={0} />
      </div>
      <span className="pm__link" aria-hidden="true" />
      <div className="pm__row">
        <span className="pm__label mono">Passage says</span>
        <Morph className="pm__box pm__box--p" text={p} delay={450} />
      </div>
      <div className="pm__row">
        <span className="pm__label mono">Uzbekcha</span>
        <Morph className="pm__uz" text={uz} delay={900} lang="uz" />
      </div>
    </div>
  );
}

/** The home page's "See it live" section: four pieces of the real thing, always moving. */
export function LiveShowcase() {
  return (
    <section className="showcase" aria-labelledby="showcase-title">
      <div className="pick__head">
        <h2 id="showcase-title" className="pick__title">
          See it live
        </h2>
        <p className="pick__sub">The test screen, the scoring, Listening gap-fill and vocabulary, running right now.</p>
      </div>
      <div className="showcase__grid">
        <BandMeter />
        <CdiScreen />
        <ListeningPlayer />
        <VocabCard />
      </div>
    </section>
  );
}
