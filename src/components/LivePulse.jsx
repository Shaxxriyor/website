import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { timeAgo } from '../lib/format.js';
import { prefersReducedMotion } from '../lib/motion.jsx';
import { describe, tashkentDay } from './ActivityFeed.jsx';
import { Avatar } from './Avatar.jsx';
import { ArrowRight } from './Icons.jsx';

const SHOWN = 12; // newest entries the strip cycles through
const STEP_MS = 4500; // time each entry stays on screen
const REFRESH_MS = 45000;

const TELEGRAM = 'https://t.me/READING_CDI';

/**
 * The home page's "Live" strip: how many students practised today, and the newest
 * activity cycling past, refreshed while the page is open. Everyone sees it: signed-in
 * students and the teacher get full names and profile links, visitors get the server's
 * short-name copy ("Malika R.") with no profile to open.
 */
export function LivePulse({ meId = null, titled = false }) {
  const [items, setItems] = useState(null);
  const [publicCount, setPublicCount] = useState(null); // visitors: counted by the server
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [, tick] = useState(0); // re-render so "2 min ago" stays true

  const load = useCallback(async () => {
    try {
      const data = await api.activityFeed();
      setItems(data.feed ?? []);
      setPublicCount(data.public ? data.students_today ?? 0 : null);
    } catch {
      setItems((x) => x ?? []);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const recent = (items ?? []).slice(0, SHOWN);
  useEffect(() => {
    if (paused || recent.length < 2 || prefersReducedMotion()) return undefined;
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setAt((n) => (n + 1) % recent.length);
      tick((n) => n + 1);
    }, STEP_MS);
    return () => clearInterval(t);
  }, [paused, recent.length]);

  if (!items || !items.length) return null;

  const today = tashkentDay(new Date().toISOString());
  const studentsToday =
    publicCount ?? new Set(items.filter((e) => tashkentDay(e.at) === today).map((e) => e.student_id)).size;
  const e = recent[at % recent.length];
  const x = describe(e);
  const isVisitor = publicCount != null;
  // Visitors' entries carry no student id: the line is plain text, not a profile link.
  const Item = e.student_id ? 'a' : 'div';

  const strip = (
    <section
      className="live"
      aria-label="Live activity"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="live__badge">
        <i className="live__dot" aria-hidden="true" />
        Live
      </span>
      <span className="live__today">
        <b className="num">{studentsToday}</b> {studentsToday === 1 ? 'student' : 'students'} practised today
      </span>

      {/* Keyed by entry, so each new one plays the slide-in. */}
      <Item
        key={`${e.type}-${e.at}-${e.full_name}`}
        className="live__item"
        {...(e.student_id ? { href: `#/u/${e.student_id}` } : {})}
      >
        <Avatar name={e.full_name} size={34} studentId={e.student_id ?? null} v={e.avatar_v} />
        <span className="live__text">
          <span className="live__name">
            {e.student_id === meId ? 'You' : e.full_name}
            <time className="live__time" dateTime={e.at}>
              {timeAgo(e.at)}
            </time>
          </span>
          <span className="live__what">
            <i className={`feed__dot tone-${x.tone}`} style={x.color ? { background: x.color } : undefined} />
            {x.what}
            {x.result && <b className="live__result">{x.result}</b>}
          </span>
        </span>
      </Item>

      <span className="live__dots" aria-hidden="true">
        {recent.map((r, n) => (
          <i key={`${r.at}-${n}`} className={n === at % recent.length ? 'is-on' : ''} />
        ))}
      </span>

      {isVisitor ? (
        <a className="live__all" href={TELEGRAM} target="_blank" rel="noopener">
          Join @READING_CDI <ArrowRight size={14} />
        </a>
      ) : (
        <a className="live__all" href="#/rating/activity">
          All activity <ArrowRight size={14} />
        </a>
      )}
    </section>
  );
  if (!titled) return strip;
  return (
    <div className="home-live">
      <h2 className="pick__title">Live activity</h2>
      {strip}
    </div>
  );
}
