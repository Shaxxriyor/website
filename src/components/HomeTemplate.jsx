import { CourseCard } from './CourseCard.jsx';
import { ArrowRight, EditIcon, ListeningIcon, ListeningMarathonIcon, MicIcon, ReadingIcon, ReadingMarathonIcon, TrophyIcon } from './Icons.jsx';
import { CountUp, useReveal } from '../lib/motion.jsx';
import { predictionListening } from '../data/predictionListening.js';
import { predictionReading } from '../data/predictionReading.js';
import { predictionWriting } from '../data/predictionWriting.js';
import { readingPractice } from '../data/readingPractice.js';
import { listeningPractice } from '../data/listeningPractice.js';
import { listeningMarathon, readingMarathon } from '../data/mock.js';

// The four December predictions, one card per IELTS skill. Speaking has no questions
// yet, so its card has no `tab` and shows "Coming soon".
const PREDICTIONS = [
  {
    id: 'pred-reading',
    tone: 'rose',
    icon: ReadingIcon,
    figure: String(predictionReading.length),
    unit: 'tests',
    title: 'Reading Prediction',
    meta: 'Full tests with the passages from this month’s prediction table',
    tab: 'prediction/reading',
  },
  {
    id: 'pred-listening',
    tone: 'lilac',
    icon: ListeningIcon,
    figure: String(predictionListening.length),
    unit: 'parts',
    title: 'Listening Prediction',
    meta: 'The Listening parts predicted for this month, with audio',
    tab: 'prediction/listening',
  },
  {
    id: 'pred-writing',
    tone: 'peach',
    icon: EditIcon,
    figure: String(predictionWriting.total),
    unit: 'tasks',
    title: 'Writing Prediction',
    meta: 'Task 1 charts and Task 2 questions predicted for this week, by type',
    tab: 'prediction/writing',
  },
  {
    id: 'pred-speaking',
    tone: 'mint',
    icon: MicIcon,
    title: 'Speaking Prediction',
    meta: 'Part 1, 2 and 3 questions predicted for this month',
  },
];

/** Home: the four prediction cards, Reading, Listening, Writing and Speaking. */
export function PredictionCards({ onOpen }) {
  const ref = useReveal();
  return (
    <section className="home-pred reveal" ref={ref} aria-labelledby="pred-title">
      <h2 id="pred-title" className="sr-only">
        December Prediction
      </h2>
      <div className="course-grid course-grid--bold course-grid--four">
        {PREDICTIONS.map((c, i) => (
          <CourseCard key={c.id} course={c} onOpen={onOpen} index={i} />
        ))}
      </div>
    </section>
  );
}

const WAVE = Array.from({ length: 28 }, (_, i) => 0.3 + Math.abs(Math.sin(i * 0.55)) * 0.55 + ((i * 37) % 11) / 60);

/** Home, last row: Rating, Listening (with a moving wave), Reading passages and the two marathons. */
export function MoreCards() {
  const ref = useReveal();
  return (
    <section className="more reveal" ref={ref} aria-label="More practice">
      <a className="course-card tone-lemon more-card" href="#/rating" data-spot>
        <span className="course-card__head">
          <span className="chip-cat__icon" aria-hidden="true">
            <TrophyIcon size={16} />
          </span>
        </span>
        <span className="course-card__title">Rating</span>
        <span className="course-card__foot">
          <span className="muted-sm">Every score counts toward the group rating</span>
          <span className="course-card__go" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </span>
      </a>

      <a className="course-card tone-lilac more-card" href="#/listening-practice" data-spot>
        <span className="course-card__head">
          <span className="chip-cat__icon" aria-hidden="true">
            <ListeningIcon size={16} />
          </span>
        </span>
        <span className="mini-wave" aria-hidden="true">
          {WAVE.map((h, i) => (
            <i key={i} style={{ '--h': h.toFixed(2), '--d': `${(i % 7) * -0.13}s` }} />
          ))}
        </span>
        <span className="course-card__title">Listening</span>
        <span className="course-card__foot">
          <span className="muted-sm">
            <CountUp value={String(listeningPractice.length)} className="num" /> full tests with audio
          </span>
          <span className="course-card__go" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </span>
      </a>

      {/* A real address (not #/), so search engines can follow it to every passage page. */}
      <a className="course-card tone-rose more-card" href="/passages/" data-spot>
        <span className="course-card__head">
          <span className="chip-cat__icon" aria-hidden="true">
            <ReadingIcon size={16} />
          </span>
        </span>
        <span className="course-card__figure">
          <CountUp value={String(readingPractice.length)} className="num" /> <span className="course-card__unit">passages</span>
        </span>
        <span className="course-card__title">Reading passages</span>
        <span className="course-card__foot">
          <span className="muted-sm">
            <CountUp value={String(readingPractice.length)} className="num" /> real exam passages
          </span>
          <span className="course-card__go" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </span>
      </a>

      <div className="course-card tone-mint more-card more-card--duo">
        <span className="course-card__title">Marathons</span>
        <span className="muted-sm">{readingMarathon.days.length} days of Reading, {listeningMarathon.days.length} of Listening, in CDI format</span>
        <span className="more-card__links">
          <a href="#/reading-marathon" aria-label="Reading Marathon">
            <ReadingMarathonIcon size={16} /> Reading <ArrowRight size={14} />
          </a>
          <a href="#/listening-marathon" aria-label="Listening Marathon">
            <ListeningMarathonIcon size={16} /> Listening <ArrowRight size={14} />
          </a>
        </span>
      </div>
    </section>
  );
}
