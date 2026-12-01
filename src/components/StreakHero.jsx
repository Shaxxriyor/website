import { ArrowRight, Tick } from './Icons.jsx';
import { readingMarathon, popularCourses } from '../data/mock.js';
import { CountUp } from '../lib/motion.jsx';

// The headline, one span per word so the words can rise in one after another.
// "every day" sits on the lime highlight, which sweeps in after the words land.
const LEAD = ['IELTS', 'practice'];
const MARKED = ['every', 'day'];
const TAIL = ['for', '20', 'days'];

const figure = (id) => popularCourses.find((c) => c.id === id)?.figure;

/** Home hero: the promise in big type, the three counts, and the Reading Marathon streak card. */
export function StreakHero({ results = [] }) {
  let i = 0;
  const word = (w) => (
    <span key={w} className="sk-word" style={{ '--i': i++ }}>
      {w}
    </span>
  );
  const stats = [
    { value: figure('reading-practice'), label: 'Reading passages' },
    { value: figure('listening-practice'), label: 'Listening tests' },
    { value: figure('vocabulary'), label: 'word cards' },
  ].filter((s) => s.value);

  return (
    <header className="sk-hero">
      <h1 className="sk-title">
        {LEAD.map(word)}{' '}
        <span className="sk-mark" style={{ '--i': LEAD.length + MARKED.length + TAIL.length }}>
          {MARKED.map(word)}
        </span>{' '}
        {TAIL.map(word)}
      </h1>

      <div className="sk-hero__row">
        <div className="sk-hero__copy">
          <p className="sk-lede">
            Reading and Listening on the real CDI test screen. One passage a day with its Uzbek translation, and a
            score your teacher can see.
          </p>
          <div className="sk-actions">
            <a className="btn btn--lime" href={readingMarathon.days[0].href}>
              Start Day 1 free <ArrowRight size={16} />
            </a>
            {/* A button, not a #anchor: the hash holds the route. */}
            <button
              type="button"
              className="btn btn--line"
              onClick={() => document.getElementById('practice-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              See all practice
            </button>
          </div>
          <ul className="sk-stats">
            {stats.map((s, n) => (
              <li key={s.label} className="sk-stat" style={{ '--i': n }}>
                <CountUp value={s.value} className="sk-stat__n" />
                <span className="sk-stat__l">{s.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <StreakCard results={results} />
      </div>
    </header>
  );
}

/**
 * The Reading Marathon as a 20-day streak: finished days in lime, the next day lit,
 * and the last few scores as bars. Visitors see Day 1 as the place to start.
 */
export function StreakCard({ results = [] }) {
  const reading = results.filter((r) => r.skill === 'reading');
  const done = new Set(reading.map((r) => r.day));
  const days = readingMarathon.days;
  const next = days.find((d) => !done.has(d.day)) ?? days[0];
  const scores = reading
    .filter((r) => r.total)
    .sort((a, b) => a.day - b.day)
    .slice(-6)
    .map((r) => ({ day: r.day, pct: Math.max(0.08, r.correct / r.total) }));

  return (
    <a className="streak" href={next.href} data-spot>
      <span className="streak__top">
        <span className="streak__heading">
          <span className="streak__title">Reading Marathon</span>
          <span className="streak__sub">
            {done.size ? `${done.size} of ${days.length} days done` : `${days.length} days · one passage a day`}
          </span>
        </span>
        <span className="streak__pill">{done.size ? `Day ${next.day} next` : 'Day 1 is free'}</span>
      </span>

      <span className="streak__grid" aria-label={`${done.size} of ${days.length} days done`}>
        {days.map((d, n) => (
          <span
            key={d.day}
            style={{ '--i': n }}
            className={`streak__cell ${done.has(d.day) ? 'is-done' : ''} ${d.day === next.day ? 'is-next' : ''}`}
          >
            {done.has(d.day) ? <Tick size={12} /> : <span className="num">{d.day}</span>}
          </span>
        ))}
      </span>

      <span className="streak__today">
        <span className="streak__today-text">
          <b>
            {done.size ? 'Next' : 'Start here'} · Day {next.day}: {next.title}
          </b>
          <span>{next.questions} questions · passage with Uzbek translation</span>
        </span>
        {scores.length > 1 ? (
          <span className="streak__bars" aria-label="Your last scores">
            {scores.map((s, n) => (
              <i key={s.day} style={{ '--h': s.pct, '--i': n }} />
            ))}
          </span>
        ) : (
          <span className="streak__go" aria-hidden="true">
            <ArrowRight size={18} />
          </span>
        )}
      </span>
    </a>
  );
}
