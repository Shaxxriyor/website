import { navigate } from '../lib/router.js';
import { CategoryTabs } from './CategoryTabs.jsx';
import { CourseCard } from './CourseCard.jsx';
import { StreakHero } from './StreakHero.jsx';
import { UzbekBand, RatingTeaser, CloseBand } from './HomeSections.jsx';
import { LivePulse } from './LivePulse.jsx';
import { LiveShowcase } from './LiveShowcase.jsx';
import { FocusCarousel, FocusView } from './FocusReading.jsx';
import { useSpotlight } from '../lib/motion.jsx';
import { MarathonView } from './MarathonView.jsx';
import { PracticeLibrary } from './PracticeLibrary.jsx';
import { VocabularyView } from './VocabularyView.jsx';
import { MockView } from './MockView.jsx';
import { PredictionView } from './PredictionView.jsx';
import { ReadingMarathonIcon, ListeningMarathonIcon, LogoMark, Wordmark, SparkleIcon } from './Icons.jsx';
import { categories, popularCourses, listeningMarathon, readingMarathon } from '../data/mock.js';

const SOON = {};

/** The public student-facing dashboard (marathons and courses). */
// The open tab lives in the address (#/reading-practice), so the test pages'
// back button and the browser's Back button return to the same tab.
export function HomeView({ onChanged, tab: routeTab, results = [], practice = [], signedIn = false, checking = false, me = null, admin = null }) {
  const tab = categories.some((c) => c.id === routeTab) ? routeTab : 'all';
  const setTab = (id) => navigate(id === 'all' ? '/' : `/${id}`);
  // Each section is opened per student by the teacher; until then a student may try one item.
  // While the session is still being checked nothing is shown as locked (the server enforces it anyway).
  const has = (section) => Boolean(admin) || checking || Boolean(me?.student?.access?.includes(section));
  useSpotlight();

  return (
    <>
      <a className="brand" href="https://t.me/READING_CDI" target="_blank" rel="noopener">
        <span className="brand__mark">
          <LogoMark size={30} />
        </span>
        <Wordmark />
        <span className="brand__tag">IELTS Reading & Listening</span>
      </a>

      {tab === 'all' ? (
        <>
          <StreakHero results={results} />
          {/* Everyone sees it; visitors get short names from the server. Rendered once the
              session check is done, so a signed-in student never flashes the visitor copy. */}
          {!checking && <LivePulse key={signedIn || admin ? 'member' : 'visitor'} meId={me?.student?.id ?? null} />}
        </>
      ) : (
        <div className="hero">
          <h1 className="hero-title">
            Prepare with{' '}
            <br />
            the best
          </h1>
          <p className="hero-sub">IELTS Reading and Listening in CDI format: daily marathons, real exam tests and vocabulary, with every score saved for your teacher</p>
        </div>
      )}

      <CategoryTabs items={categories} active={tab} onChange={setTab} />

      {/* Keyed by tab, so switching tabs plays the slide-in animation. */}
      <div className="tab-pane" key={tab}>
        {tab === 'focus-reading' ? (
          <FocusView signedIn={signedIn} unlocked={has('reading-practice')} results={practice} />
        ) : tab === 'reading-practice' ? (
          <PracticeLibrary key="reading" skill="reading" results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('reading-practice')} />
        ) : tab === 'vocabulary' ? (
          <VocabularyView me={me} admin={admin} signedIn={signedIn} unlocked={has('vocabulary')} onChanged={onChanged} />
        ) : tab === 'listening-practice' ? (
          <PracticeLibrary key="listening" skill="listening" results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('listening-practice')} />
        ) : tab === 'listening-marathon' ? (
          <MarathonView marathon={listeningMarathon} icon={ListeningMarathonIcon} skill="listening" results={results} attempts={me?.attempts} signedIn={signedIn} unlocked={has('listening-marathon')} />
        ) : tab === 'reading-marathon' ? (
          <MarathonView marathon={readingMarathon} icon={ReadingMarathonIcon} skill="reading" results={results} attempts={me?.attempts} signedIn={signedIn} unlocked={has('reading-marathon')} />
        ) : tab === 'prediction' ? (
          <PredictionView results={practice} attempts={me?.attempts} signedIn={signedIn} unlocked={has('prediction')} />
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
        ) : (
          <>
            <FocusCarousel signedIn={signedIn} unlocked={has('reading-practice')} results={practice} />
            <section aria-labelledby="practice-title" className="pick">
              <div className="pick__head">
                <h2 id="practice-title" className="pick__title">Pick your practice</h2>
                <p className="pick__sub">
                  Every format opens on the CDI screen with the real timer. Finish it and the score is saved.{' '}
                  {/* A real address (not #/), so search engines can follow it to every passage page. */}
                  <a className="pick__all" href="/passages/">
                    Browse all Reading passages →
                  </a>
                </p>
              </div>
              <div className="course-grid course-grid--bold">
                {popularCourses.map((c, i) => (
                  <CourseCard key={c.id} course={c} onOpen={setTab} index={i} />
                ))}
              </div>
            </section>

            <LiveShowcase />
            <UzbekBand />
            <RatingTeaser />
            {readingMarathon.days.length > 0 && <CloseBand />}
          </>
        )}
      </div>
    </>
  );
}
