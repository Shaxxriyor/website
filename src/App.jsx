import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sidebar } from './components/Sidebar.jsx';
import { HomeView } from './components/HomeView.jsx';
import { StudentHomePanel } from './components/StudentHomePanel.jsx';
import { RatingView } from './components/RatingView.jsx';
import { PublicProfile } from './components/PublicProfile.jsx';
import { StudentsView } from './components/admin/StudentsView.jsx';
import { StudentProfile } from './components/admin/StudentProfile.jsx';
import { PracticeView } from './components/admin/PracticeView.jsx';
import { MockResultsView } from './components/admin/MockResultsView.jsx';
import { LoginView } from './components/admin/LoginView.jsx';
import { OverviewPanel, SignedOutPanel, StudentPanel } from './components/admin/AdminPanel.jsx';
import { Sheet, Skeleton } from './components/admin/ui.jsx';
import { sectionLabel, SECTIONS } from './lib/access.js';
import { categories } from './data/mock.js';
import { api, setUnauthorizedHandler } from './lib/api.js';
import { navigate, useRoute } from './lib/router.js';
import { XIcon } from './components/Icons.jsx';

// Phones: the account panel lives on its own Profile tab, and pops up as a sheet
// when a visitor taps something locked.
const PHONE = '(max-width: 720px)';
const isPhone = () => window.matchMedia(PHONE).matches;

const ADMIN_ROUTES = ['students', 'practice', 'mock-results'];

export default function App() {
  const route = useRoute();
  const isAdminRoute = ADMIN_ROUTES.includes(route.name);

  // Session: undefined = still checking, null = signed out, string = teacher username.
  const [admin, setAdmin] = useState(undefined);
  // Bumped after every change so lists, profiles and panels refetch.
  const [version, setVersion] = useState(0);
  const [profile, setProfile] = useState(null);
  const [toast, setToast] = useState(null);
  // Signed-in student on the public pages: undefined = checking, null = none.
  const [me, setMe] = useState(undefined);
  // A student tapped a section the teacher hasn't opened for them yet.
  const [accessAsk, setAccessAsk] = useState(null);
  // A visitor tapped a locked lesson on a phone: the sign-up sheet, with what they tapped.
  const [signinAsk, setSigninAsk] = useState(null);
  useEffect(() => {
    // The home page has no account panel beside it, so the sheet opens there on any screen.
    const onNeed = (e) => (isPhone() || document.querySelector('.home-fit')) && setSigninAsk(e.detail || {});
    window.addEventListener('rcdi:need-signin', onNeed);
    return () => window.removeEventListener('rcdi:need-signin', onNeed);
  }, []);
  useEffect(() => {
    const onAsk = (e) => setAccessAsk(e.detail || {});
    window.addEventListener('rcdi:need-access', onAsk);
    return () => window.removeEventListener('rcdi:need-access', onAsk);
  }, []);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const notify = useCallback((message) => setToast({ message, key: Date.now() }), []);

  const loadMe = useCallback(
    () =>
      api
        .me()
        .then((d) => setMe(d.student ? d : null))
        .catch(() => setMe((m) => m ?? null)),
    [],
  );

  // Refresh when the student comes back from a marathon tab, so new progress shows.
  useEffect(() => {
    loadMe();
    const onVisible = () => document.visibilityState === 'visible' && loadMe();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadMe]);

  async function studentSignOut() {
    await api.studentLogout().catch(() => {});
    setMe(null);
    notify('Signed out');
  }

  useEffect(() => {
    setUnauthorizedHandler(() => setAdmin(null));
    api
      .session()
      .then((s) => setAdmin(s.admin))
      .catch(() => setAdmin(null));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => setProfile(null), [route.id]);
  // Moving to another page closes the phone sign-up sheet.
  useEffect(() => setSigninAsk(null), [route.name, route.id]);

  // Deter saving the book pages and translations: no right-click/long-press menu on
  // images for students and visitors (the teacher keeps the normal menu).
  useEffect(() => {
    if (admin) return;
    const block = (e) => e.target.closest?.('img') && e.preventDefault();
    document.addEventListener('contextmenu', block);
    return () => document.removeEventListener('contextmenu', block);
  }, [admin]);

  async function signOut() {
    await api.logout().catch(() => {});
    setAdmin(null);
    notify('Signed out');
  }

  let main;
  let panel;
  const studentPanel = (
    <StudentHomePanel
      me={me}
      onSignedIn={async (isNew) => {
        await loadMe();
        setSigninAsk(null);
        notify(isNew ? 'Account created — try one item of every section' : 'Signed in — your progress will be saved');
      }}
      onAdminSignedIn={async () => {
        const s = await api.session().catch(() => ({ admin: null }));
        setAdmin(s.admin);
        notify('Signed in as admin');
        navigate('/students');
      }}
      onSignOut={studentSignOut}
      onChanged={async () => {
        await loadMe();
        refresh();
      }}
      notify={notify}
    />
  );
  // Visitors and students see the account panel beside every page on wider screens;
  // phones keep it on the Profile tab only.
  if (route.name === 'profile') {
    main = (
      <section className="profile-page" aria-labelledby="profile-title">
        <h1 id="profile-title" className="profile-page__title">
          {me ? 'Your profile' : 'Profile'}
        </h1>
        <p className="profile-page__sub">
          {me
            ? 'Your scores, study time and the sections your teacher has opened for you.'
            : 'Create a free account to try one day or test of every section, or sign in to see your progress.'}
        </p>
        {!me && admin ? <OverviewPanel version={version} onSignOut={signOut} /> : studentPanel}
      </section>
    );
    panel = null;
  } else if (route.name === 'u' && route.id) {
    main = <PublicProfile id={route.id} myId={me?.student.id} />;
    panel = !me && admin ? <OverviewPanel version={version} onSignOut={signOut} /> : studentPanel;
  } else if (route.name === 'rating') {
    main = <RatingView signedIn={Boolean(me) || Boolean(admin)} version={version} />;
    panel = !me && admin ? <OverviewPanel version={version} onSignOut={signOut} /> : studentPanel;
  } else if (!isAdminRoute) {
    main = <HomeView tab={route.name} sub={route.sub} results={me?.marathon} practice={me?.practice} signedIn={Boolean(me)} checking={me === undefined} me={me} admin={admin} onChanged={loadMe} />;
    // The home page is only what fits one screen: no account panel beside it.
    const home = !categories.some((c) => c.id === route.name && c.id !== 'all');
    panel = home ? null : studentPanel;
  } else if (admin === undefined) {
    main = <Skeleton rows={4} />;
    panel = <SignedOutPanel />;
  } else if (!admin) {
    main = <LoginView studentName={me?.student.full_name} onSignedIn={() => api.session().then((s) => setAdmin(s.admin))} />;
    panel = <SignedOutPanel />;
  } else if (route.name === 'students' && route.id) {
    main = (
      <StudentProfile id={route.id} version={version} onChanged={refresh} notify={notify} onLoaded={setProfile} />
    );
    panel = <StudentPanel data={profile} onSignOut={signOut} />;
  } else {
    const View = route.name === 'practice' ? PracticeView : route.name === 'mock-results' ? MockResultsView : StudentsView;
    main = <View version={version} onChanged={refresh} notify={notify} />;
    panel = <OverviewPanel version={version} onSignOut={signOut} />;
  }

  return (
    <div className="stage">
      <div className="backdrop" aria-hidden="true">
        <span className="orb orb--1" />
        <span className="orb orb--2" />
        <span className="orb orb--3" />
      </div>

      <div className={`shell ${panel ? '' : 'shell--wide'} ${isAdminRoute ? '' : 'shell--public'}`}>
        <Sidebar active={isAdminRoute ? route.name : route.name === 'rating' || route.name === 'u' ? 'rating' : route.name === 'profile' ? 'profile' : route.name === 'wave-listening' || route.name === 'listening-practice' ? 'listening' : route.name === 'reading-practice' ? 'reading' : 'home'} userName={isAdminRoute ? admin || null : me?.student.full_name} userId={isAdminRoute ? null : me?.student.id} userAvatar={isAdminRoute ? null : me?.student.avatar_v} teacher={Boolean(admin) || isAdminRoute} />
        <main className="main" key={isAdminRoute || route.name === 'rating' || route.name === 'u' ? `${route.name}/${route.id ?? ''}` : 'home'}>
          {main}
        </main>
        {panel}
      </div>

      {signinAsk &&
        !me &&
        createPortal(
          <div className="sheet-backdrop signin-sheet" onMouseDown={(e) => e.target === e.currentTarget && setSigninAsk(null)}>
            <div className="signin-sheet__card" role="dialog" aria-modal="true" aria-label="Create a free account">
              <button type="button" className="icon-btn icon-btn--ghost signin-sheet__close" aria-label="Close" onClick={() => setSigninAsk(null)}>
                <XIcon size={18} />
              </button>
              <StudentHomePanel
                me={null}
                wanted={signinAsk}
                onSignedIn={async (isNew) => {
                  await loadMe();
                  setSigninAsk(null);
                  notify(isNew ? 'Account created — try one item of every section' : 'Signed in — your progress will be saved');
                }}
                onAdminSignedIn={async () => {
                  const s = await api.session().catch(() => ({ admin: null }));
                  setAdmin(s.admin);
                  setSigninAsk(null);
                  navigate('/students');
                }}
                notify={notify}
              />
            </div>
          </div>,
          document.body,
        )}

      {accessAsk && (
        <Sheet
          title={`${sectionLabel(accessAsk.section)} is not open for you yet`}
          size="sm"
          onClose={() => setAccessAsk(null)}
          footer={
            <>
              <button type="button" className="btn btn--glass" onClick={() => setAccessAsk(null)}>
                Close
              </button>
              <a className="btn btn--dark" href="https://t.me/READING_CDI" target="_blank" rel="noopener">
                Write to your teacher
              </a>
            </>
          }
        >
          <p className="sheet__message">
            <b>{accessAsk.what}</b> opens when your teacher approves {sectionLabel(accessAsk.section)} for your account.
            {SECTIONS.find((x) => x.key === accessAsk.section)?.trial
              ? ` Until then you can try ${SECTIONS.find((x) => x.key === accessAsk.section).trial} for free.`
              : ''}
          </p>
        </Sheet>
      )}

      {toast && (
        <div className="toast" role="status" key={toast.key}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
