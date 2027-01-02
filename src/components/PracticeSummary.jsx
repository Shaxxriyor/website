import { readingLibrary } from '../data/readingLibrary.js';
import { listeningBlocks, listeningPractice } from '../data/listeningPractice.js';
import { waveListening } from '../data/waveListening.js';
import { averageBand, formatBand } from '../lib/band.js';
import { formatDate } from '../lib/format.js';

// Reading passages are grouped by passage number; listening: the WAVE folders, then the full tests in blocks of 25.
const SKILLS = {
  reading: {
    title: 'Reading Practice',
    head: 'Passage',
    all: readingLibrary,
    groups: [1, 2, 3].map((n) => ({ label: `Passage ${n}`, items: readingLibrary.filter((p) => p.passage === n) })),
    name: (p) => (
      <>
        <span className="psum__p">P{p.passage}</span> {p.title}
      </>
    ),
  },
  listening: {
    title: 'Listening Practice',
    head: 'Test',
    all: [...waveListening, ...listeningPractice],
    groups: [
      ...[...new Set(waveListening.map((t) => t.wave))].map((w) => ({ label: `WAVE ${w}`, items: waveListening.filter((t) => t.wave === w) })),
      ...listeningBlocks.map((b) => ({ label: `Tests ${b.label}`, items: b.tests })),
    ],
    name: (t) =>
      t.part ? (
        <>
          <span className="psum__p">P{t.part}</span> {t.title}
        </>
      ) : (
        t.title
      ),
  },
};

/**
 * Reading or Listening Practice progress: tests done per group, the average band,
 * and (unless compact) every test the student has done with its result.
 */
export function PracticeSummary({ skill = 'reading', results = [], attempts = [], compact = false, title }) {
  const cfg = SKILLS[skill];
  const byId = new Map(cfg.all.map((p) => [p.id, p]));
  const mine = results.filter((r) => byId.has(r.item));
  const tries = new Map((attempts ?? []).filter((g) => g.item).map((g) => [g.item, g.tries]));
  const done = new Set(mine.map((r) => r.item));
  const avg = averageBand(mine.map((r) => r.band));
  const rows = cfg.groups.map((g) => ({ label: g.label, total: g.items.length, done: g.items.filter((p) => done.has(p.id)).length }));
  const list = [...mine].sort((a, b) => b.lesson_date.localeCompare(a.lesson_date));

  return (
    <div className={`psum card-white ${compact ? 'psum--compact' : ''}`}>
      <div className="mgrid__head">
        <span className="mgrid__label">{title ?? cfg.title}</span>
        <span className="mgrid__count num">
          {done.size}
          <small>/{cfg.all.length}</small>
        </span>
      </div>
      <ul className="psum__rows">
        {rows.map((r) => (
          <li key={r.label}>
            <span className="psum__label">{r.label}</span>
            <span className="skill-bars__track">
              <span
                style={{
                  width: `${r.total ? (r.done / r.total) * 100 : 0}%`,
                  background: skill === 'reading' ? 'var(--chart-vocabulary)' : 'var(--chart-listening)',
                }}
              />
            </span>
            <span className="psum__value num">
              {r.done}/{r.total}
            </span>
          </li>
        ))}
      </ul>
      {avg != null && <p className="muted-sm psum__avg">Average band {formatBand(avg)}</p>}

      {!compact && list.length > 0 && (
        <table className="psum__table">
          <thead>
            <tr>
              <th>{cfg.head}</th>
              <th className="num">Correct (attempts)</th>
              <th className="num">Best band</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.item}>
                <td>{cfg.name(byId.get(r.item))}</td>
                <td className="num">
                  {tries.get(r.item)?.length > 1
                    ? `${tries.get(r.item).map((t) => t.correct).join(' → ')} / ${r.total}`
                    : r.correct != null
                      ? `${r.correct}/${r.total}`
                      : '—'}
                </td>
                <td className="num">
                  <strong>{formatBand(r.band)}</strong>
                </td>
                <td className="muted-sm">{formatDate(r.lesson_date, { short: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
