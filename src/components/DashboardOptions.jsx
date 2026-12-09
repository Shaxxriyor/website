// Four layouts for a "Test packs / Part practice" home, shown side by side at #/dashboard/1..4
// so one can be picked. Every card opens the real section.
import { ListeningIcon, ReadingIcon, EditIcon, MockTestIcon, SparkleIcon, VocabularyIcon, ReadingMarathonIcon, ListeningMarathonIcon, ClockIcon, ChevronRight, ArrowRight } from './Icons.jsx';
import { waveListening } from '../data/waveListening.js';
import { listeningPractice } from '../data/listeningPractice.js';
import { readingPractice } from '../data/readingPractice.js';
import { predictionWriting } from '../data/predictionWriting.js';
import { predictionListening } from '../data/predictionListening.js';
import { predictionReading } from '../data/predictionReading.js';
import { focusReading } from '../data/focusReading.js';
import { MOCKS } from '../lib/mocks.js';

const packs = [
  { id: 'listening', title: 'Listening', text: 'Full listening tests with audio, WAVE 1 first.', time: '30 min', count: waveListening.length + listeningPractice.length, unit: 'tests', tone: 'lilac', icon: ListeningIcon, href: '#/wave-listening' },
  { id: 'reading', title: 'Reading', text: 'Real exam passages with questions and answers.', time: '60 min', count: readingPractice.length, unit: 'passages', tone: 'rose', icon: ReadingIcon, href: '#/reading-practice' },
  { id: 'writing', title: 'Writing', text: 'Task 1 charts and Task 2 questions from the prediction.', time: '60 min', count: predictionWriting.total, unit: 'tasks', tone: 'sky', icon: EditIcon, href: '#/prediction/writing' },
  { id: 'mock', title: 'Mock Tests', text: 'Listening, Reading and Writing in one sitting.', time: '2 h 30 min', count: MOCKS.length, unit: MOCKS.length === 1 ? 'mock' : 'mocks', tone: 'lemon', icon: MockTestIcon, href: '#/mock' },
];

const parts = [
  { id: 'pl', title: 'Listening Parts', text: 'Predicted parts 1 to 4, one at a time.', time: '8 min', count: predictionListening.length, unit: 'parts', tone: 'lilac', icon: ListeningIcon, href: '#/prediction/listening' },
  { id: 'pr', title: 'Reading Prediction', text: 'This month’s predicted reading tests.', time: '20 min', count: predictionReading.length, unit: 'tests', tone: 'rose', icon: SparkleIcon, href: '#/prediction/reading' },
  { id: 'focus', title: 'Focus Reading', text: 'One passage, read slowly with every answer explained.', time: '20 min', count: focusReading.length, unit: 'passages', tone: 'peach', icon: ReadingIcon, href: '#/focus-reading' },
  { id: 'lm', title: 'Listening Marathon', text: 'Four parts a day for 20 days.', time: '30 min', count: 20, unit: 'days', tone: 'peach', icon: ListeningMarathonIcon, href: '#/listening-marathon' },
  { id: 'rm', title: 'Reading Marathon', text: 'A passage a day with its Uzbek translation.', time: '20 min', count: 20, unit: 'days', tone: 'mint', icon: ReadingMarathonIcon, href: '#/reading-marathon' },
  { id: 'vocab', title: 'Vocabulary', text: 'Flashcards with Uzbek translations.', time: '10 min', count: '2,952', unit: 'cards', tone: 'sky', icon: VocabularyIcon, href: '#/vocabulary' },
];

const sections = [
  { id: 'packs', title: 'Test Packs', items: packs },
  { id: 'parts', title: 'Part Practice', items: parts },
];

const OPTIONS = [
  { n: 1, name: 'Classic cards' },
  { n: 2, name: 'Colour tiles' },
  { n: 3, name: 'Compact list' },
  { n: 4, name: 'Bento' },
];

const Time = ({ children }) => (
  <span className="dash-chip">
    <ClockIcon size={14} />
    {children}
  </span>
);

/* 1. Classic: white cards, a coloured icon in the corner, time chip and an outlined button. */
function Classic() {
  return sections.map((s) => (
    <section key={s.id} className="dash-sec">
      <h2 className="dash-sec__title">{s.title}</h2>
      <div className="dash-grid">
        {s.items.map(({ id, title, text, time, tone, icon: Icon, href }) => (
          <a key={id} href={href} className={`d1-card tone-${tone}`}>
            <div className="d1-card__head">
              <h3>{title}</h3>
              <span className="d1-card__icon">
                <Icon size={20} />
              </span>
            </div>
            <p>{text}</p>
            <div className="d1-card__foot">
              <Time>{time}</Time>
              <span className="d1-card__btn">
                View tests <ChevronRight size={16} />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  ));
}

/* 2. Colour tiles: each card filled with its section colour, the count set large. */
function Tiles() {
  return sections.map((s) => (
    <section key={s.id} className="dash-sec">
      <h2 className="dash-sec__title">{s.title}</h2>
      <div className={`dash-grid ${s.id === 'packs' ? 'dash-grid--4' : ''}`}>
        {s.items.map(({ id, title, text, time, count, unit, tone, icon: Icon, href }) => (
          <a key={id} href={href} className={`d2-tile tone-${tone}`}>
            <span className="d2-tile__icon">
              <Icon size={22} />
            </span>
            <div className="d2-tile__count">
              <b className="num">{count}</b> {unit}
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
            <div className="d2-tile__foot">
              <span className="d2-tile__time">
                <ClockIcon size={14} /> {time}
              </span>
              <span className="d2-tile__go" aria-hidden="true">
                <ArrowRight size={18} />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  ));
}

/* 3. Compact list: one row per section in a white panel, everything readable at a glance. */
function List() {
  return (
    <div className="d3-cols">
      {sections.map((s) => (
        <section key={s.id} className="d3-panel">
          <div className="d3-panel__head">
            <h2 className="dash-sec__title">{s.title}</h2>
            <span className="muted-sm">{s.items.length} sections</span>
          </div>
          <ul className="d3-list">
            {s.items.map(({ id, title, text, time, count, unit, tone, icon: Icon, href }) => (
              <li key={id}>
                <a href={href} className={`d3-row tone-${tone}`}>
                  <span className="d3-row__icon">
                    <Icon size={20} />
                  </span>
                  <span className="d3-row__body">
                    <b>{title}</b>
                    <span>{text}</span>
                  </span>
                  <span className="d3-row__meta">
                    <span className="dash-chip">
                      {count} {unit}
                    </span>
                    <Time>{time}</Time>
                  </span>
                  <ChevronRight size={18} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* 4. Bento: Listening leads as a dark card, the other packs around it, part practice as a strip. */
function Bento() {
  const [lead, ...rest] = packs;
  const LeadIcon = lead.icon;
  return (
    <>
      <section className="dash-sec">
        <h2 className="dash-sec__title">Test Packs</h2>
        <div className="d4-bento">
          <a href={lead.href} className="d4-lead">
            <span className="d4-lead__icon">
              <LeadIcon size={26} />
            </span>
            <div className="d4-lead__count">
              <b className="num">{lead.count}</b>
              <span>{lead.unit}</span>
            </div>
            <h3>{lead.title}</h3>
            <p>{lead.text}</p>
            <span className="d4-lead__btn">
              Start with WAVE 1 <ArrowRight size={18} />
            </span>
          </a>
          {rest.map(({ id, title, text, time, count, unit, tone, icon: Icon, href }) => (
            <a key={id} href={href} className={`d4-cell tone-${tone}`}>
              <span className="d4-cell__icon">
                <Icon size={20} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <div className="d4-cell__foot">
                <span>
                  <b className="num">{count}</b> {unit}
                </span>
                <Time>{time}</Time>
              </div>
            </a>
          ))}
        </div>
      </section>
      <section className="dash-sec">
        <h2 className="dash-sec__title">Part Practice</h2>
        <div className="d4-strip">
          {parts.map(({ id, title, time, count, unit, tone, icon: Icon, href }) => (
            <a key={id} href={href} className={`d4-pill tone-${tone}`}>
              <span className="d4-pill__icon">
                <Icon size={18} />
              </span>
              <span className="d4-pill__body">
                <b>{title}</b>
                <span>
                  {count} {unit} · {time}
                </span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

const VIEWS = { 1: Classic, 2: Tiles, 3: List, 4: Bento };

export function DashboardOptions({ option }) {
  const n = VIEWS[option] ? Number(option) : 1;
  const View = VIEWS[n];
  return (
    <div className="dash">
      <nav className="dash-switch" aria-label="Dashboard options">
        {OPTIONS.map((o) => (
          <a key={o.n} href={`#/dashboard/${o.n}`} className={`dash-switch__btn ${o.n === n ? 'is-on' : ''}`} aria-current={o.n === n ? 'page' : undefined}>
            <span className="num">{o.n}</span> {o.name}
          </a>
        ))}
      </nav>
      <div className="dash-body" key={n}>
        <View />
      </div>
    </div>
  );
}
