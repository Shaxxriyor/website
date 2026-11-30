import { ArrowRight } from './Icons.jsx';
import { readingMarathon } from '../data/mock.js';
import { useReveal } from '../lib/motion.jsx';

// Real paraphrase pairs from a Reading Marathon answer key: the question's words,
// the passage's words, and the Uzbek meaning students see in the review.
const PAIRS = [
  { q: 'had a negative effect on', p: 'suffered from predation by', uz: 'salbiy taʼsir koʻrsatdi' },
  { q: 'pose a risk to', p: 'at risk from', uz: 'xavf tugʻdiradi' },
  { q: 'plenty of food', p: 'an ample food supply', uz: 'ozuqa koʻp' },
];

/** Dark band: the Uzbek support that comes with every Reading Marathon passage. */
export function UzbekBand() {
  const ref = useReveal();
  return (
    <section className="uz-band reveal" ref={ref} aria-labelledby="uz-title">
      <div className="uz-band__copy">
        <h2 id="uz-title" className="uz-band__title">
          Stuck on a sentence? <span>Read it in Uzbek.</span>
        </h2>
        <p>
          Every Reading Marathon passage comes with its Uzbek translation, and the review shows how each question was
          paraphrased in the text.
        </p>
      </div>
      <ol className="uz-pairs" aria-label="Paraphrases from a Reading Marathon review">
        {PAIRS.map((x, n) => (
          <li key={x.q} className="uz-pair" style={{ '--i': n }}>
            <span className="uz-pair__q">{x.q}</span>
            <span className="uz-pair__arrow" aria-hidden="true">
              <ArrowRight size={14} />
            </span>
            <span className="uz-pair__p">{x.p}</span>
            <span className="uz-pair__uz" lang="uz">
              {x.uz}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Rating teaser: a podium that grows in, and the way to the shared rating. */
export function RatingTeaser() {
  const ref = useReveal();
  return (
    <section className="rate-teaser reveal" ref={ref} aria-labelledby="rate-title">
      <div className="podium" aria-hidden="true">
        {[
          { place: 2, h: 0.68 },
          { place: 1, h: 1 },
          { place: 3, h: 0.5 },
        ].map((s, n) => (
          <span key={s.place} className={`podium__step podium__step--${s.place}`} style={{ '--h': s.h, '--i': n }}>
            <b>{s.place}</b>
          </span>
        ))}
      </div>
      <div className="rate-teaser__copy">
        <h2 id="rate-title" className="rate-teaser__title">
          Climb the rating
        </h2>
        <p>Every score is saved for your teacher and counts toward the group rating. Practise a little every day and watch your name move up.</p>
        <a className="btn btn--dark" href="#/rating">
          See the rating <ArrowRight size={16} />
        </a>
      </div>
    </section>
  );
}

/** Closing band: the passage titles drift past, then the one action. */
export function CloseBand() {
  const ref = useReveal();
  const titles = readingMarathon.days.map((d) => d.title);
  return (
    <section className="close-band reveal" ref={ref} aria-labelledby="close-title">
      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          {[0, 1].map((copy) => (
            <span key={copy} className="ticker__set">
              {titles.map((t) => (
                <span key={t} className="ticker__item">
                  {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <div className="close-band__row">
        <h2 id="close-title" className="close-band__title">
          Day 1 starts today
        </h2>
        <a className="btn btn--dark btn--lg" href={readingMarathon.days[0].href}>
          Start the marathon <ArrowRight size={16} />
        </a>
      </div>
    </section>
  );
}
