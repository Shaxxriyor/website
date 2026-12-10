import { navigate } from '../lib/router.js';
import { CategoryTabs } from './CategoryTabs.jsx';
import { PredictionCards, MoreCards } from './HomeTemplate.jsx';
import { LivePulse } from './LivePulse.jsx';
import { FocusCarousel, FocusView } from './FocusReading.jsx';
import { useSpotlight } from '../lib/motion.jsx';
import { MarathonView } from './MarathonView.jsx';
import { PracticeLibrary } from './PracticeLibrary.jsx';
import { VocabularyView } from './VocabularyView.jsx';
import { MockView } from './MockView.jsx';
import { PredictionView } from './PredictionView.jsx';
import { ReadingMarathonIcon, ListeningMarathonIcon, SparkleIcon } from './Icons.jsx';
import { categories, listeningMarathon, readingMarathon, readingTabs } from '../data/mock.js';
import { readingLibrary } from '../data/readingLibrary.js';
import { predictionReading } from '../data/predictionReading.js';
import { listeningPractice } from '../data/listeningPractice.js';
import { waveListening } from '../data/waveListening.js';

const SOON = {};

// Each section page's heading and one-line description (counts from the real data).
const HEADINGS = {
  'focus-reading': ['Focus Reading', 'Passages that may come up this month, every answer explained.'],
  'reading-practice': ['Reading', `${readingLibrary.length} real passages in the CDI format.`],
  'listening-practice': ['Listening Practice', `${listeningPractice.length} full tests with audio and transcripts.`],
  'wave-listening': ['Listening', `${waveListening.length} WAVE tests, then ${listeningPractice.length} more with transcripts.`],
  'reading-marathon': ['Reading Marathon', 'One passage a day for 20 days, with Uzbek translation.'],
  'listening-marathon': ['Listening Marathon', 'Four parts a day for 20 days.'],
  vocabulary: ['Vocabulary', 'Word cards with Uzbek translations.'],
  prediction: ['December Prediction', 'The Listening, Reading and Writing predicted for this month.'],
  'prediction/reading': ['Reading Prediction', `${predictionReading.length} full tests predicted for this month.`],
  mock: ['Mock Tests', 'Listening, Reading and Writing, timed like exam day.'],
};

/** The public student-facing dashboard (marathons and courses). */
// The open tab lives in the address (#/reading-practice), so the test pages'
// back button and the browser's Back button return to the same tab.
export function HomeView({ onChanged, tab: routeTab, sub = null, results = [], practice = [], signedIn = false, checking = false, me = null, admin = null }) {
  const tab = categories.some((c) => c.id === routeTab) ? routeTab : 'all';
  const setTab = (id) => navigate(id === 'all' ? '/' : `/${id}`);
  // Each section is opened per student by the teacher; until then a student may try one item.
  // While the session is still being checked nothing is shown as locked (the server enforces it anyway).
  const has = (section) => Boolean(admin) || checking || Boolean(me?.student?.access?.includes(section));
  useSpotlight();

  // The home page is only the four blocks of the sketch and fits one screen:
  // Focus Reading sliding past, the four predictions, live activity, then Rating,
  // Listening, Reading passages and the marathons.
  if (tab === 'all') {
    return (
      <div className="home-fit">
        <h1 className="sr-only">IELTS Reading, Listening, Writing and Speaking predictions</h1>
        <FocusCarousel bare signedIn={signedIn} unlocked={has('reading-practice')} results={practice} />
        <PredictionCards onOpen={setTab} />
        {/* Everyone sees it; visitors get short names from the server. Rendered once the
            session check is done, so a signed-in student never flashes the visitor copy. */}
        {!checking && <LivePulse key={signedIn || admin ? 'member' : 'visitor'} meId={me?.student?.id ?? null} />}
        <MoreCards />
      </div>
    );
  }

  // The Reading pages show only the Reading sections in their tabs.
  const page = tab === 'prediction' && sub === 'reading' ? 'prediction/reading' : tab;
  const inReading = readingTabs.some((t) => t.id === page);
  const heading = HEADINGS[page] ?? ['Practice'];

  return (
    <>
      {/* Apple-style product heading: the section's name, then one line on what it is. */}
      <header className="ap-phero">
        <h1>{heading[0]}.</h1>
        <p>{heading[1]}</p>
      </header>

      <CategoryTabs items={inReading ? readingTabs : categories} active={page} onChange={setTab} />

      {/* Keyed by tab, so switching tabs plays the slide-in animation. */}
      <div className="tab-pane" key={page}>
        {tab === 'focus-reading' ? (
          <FocusView signedIn={signedIn} unlocked={has('reading-practice')} results={practice} />
        ) : tab === 'reading-practice' ? (
          <PracticeLibrary key="reading" skill="reading" results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('reading-practice')} />
        ) : tab === 'vocabulary' ? (
          <VocabularyView me={me} admin={admin} signedIn={signedIn} unlocked={has('vocabulary')} onChanged={onChanged} />
        ) : tab === 'listening-practice' ? (
          <PracticeLibrary key="listening" skill="listening" results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('listening-practice')} />
        ) : tab === 'wave-listening' ? (
          <PracticeLibrary key="wave" skill="wave" results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('listening-practice')} />
        ) : tab === 'listening-marathon' ? (
          <MarathonView marathon={listeningMarathon} icon={ListeningMarathonIcon} skill="listening" results={results} attempts={me?.attempts} signedIn={signedIn} unlocked={has('listening-marathon')} />
        ) : tab === 'reading-marathon' ? (
          <MarathonView marathon={readingMarathon} icon={ReadingMarathonIcon} skill="reading" results={results} attempts={me?.attempts} signedIn={signedIn} unlocked={has('reading-marathon')} />
        ) : tab === 'prediction' ? (
          <PredictionView key={sub} initial={sub} only={inReading} results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('prediction')} />
        ) : tab === 'mock' ? (
          <MockView unlocked={has('mock')} isStudent={Boolean(me)} teacher={Boolean(admin)} />
        ) : SOON[tab] ? (
          <div className="empty card-white">
            <span className="empty__icon">
              <SparkleIcon size={20} />
            </span>
            <h3 className="empty__title">Coming soon</h3>
            <p className="muted-sm">{SOON[tab]}</p>
            <button type="button" className="btn btn--dark" onClick={() => setTab('reading-marathon')}>
              Try the Reading Marathon
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
