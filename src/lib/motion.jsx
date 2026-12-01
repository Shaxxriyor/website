import { useEffect, useRef, useState } from 'react';

/** True when the visitor asked the system for less motion. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const canObserve = () => typeof window !== 'undefined' && 'IntersectionObserver' in window;

/**
 * Counts a number up from 0 the first time its element scrolls into view.
 * Returns [ref, value]. Without IntersectionObserver or with reduced motion the
 * final value shows at once, so the number is never left at 0.
 */
export function useCountUp(target, { duration = 1200, delay = 0 } = {}) {
  const ref = useRef(null);
  const [value, setValue] = useState(() => (prefersReducedMotion() || !canObserve() ? target : 0));

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !canObserve()) {
      setValue(target);
      return undefined;
    }
    let raf = 0;
    let timer = 0;
    const run = () => {
      timer = window.setTimeout(() => {
        let start = 0;
        const step = (t) => {
          start ||= t;
          const p = Math.min(1, (t - start) / duration);
          setValue(Math.round(target * (1 - (1 - p) ** 4))); // ease-out quart
          if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      }, delay);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [target, duration, delay]);

  return [ref, value];
}

/**
 * Marks an element data-in="true" once it scrolls into view, for CSS reveal
 * animations. It starts visible (no attribute) and is only hidden after this
 * effect has confirmed it can reveal it again.
 */
export function useReveal({ threshold = 0.15 } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (prefersReducedMotion() || !canObserve()) {
      el.dataset.in = 'true';
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        el.dataset.in = entry.isIntersecting || el.dataset.in === 'true' ? 'true' : 'false';
        if (entry.isIntersecting) io.disconnect();
      },
      { threshold, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return ref;
}

/**
 * A soft light that follows the mouse over any element marked data-spot: sets
 * --mx / --my (pixels inside the element) for the CSS to place a highlight.
 * Mouse only; touch and reduced motion leave the cards still.
 */
export function useSpotlight() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let raf = 0;
    let last = null;
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = last.target.closest?.('[data-spot]');
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${last.clientX - r.left}px`);
        el.style.setProperty('--my', `${last.clientY - r.top}px`);
      });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
}

/** A figure such as "2,952" that counts up when it comes into view. */
export function CountUp({ value, className = '' }) {
  const n = Number(String(value).replace(/[^\d]/g, ''));
  const [ref, shown] = useCountUp(Number.isFinite(n) ? n : 0);
  if (!Number.isFinite(n) || String(value).trim() === '') return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className} aria-label={String(value)}>
      <span aria-hidden="true">{shown.toLocaleString('en-US')}</span>
    </span>
  );
}
