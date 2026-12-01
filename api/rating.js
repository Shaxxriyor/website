import { ApiError, json, route, searchParams } from '../server/http.js';
import { currentAdmin, currentStudentId } from '../server/auth.js';
import { activityFeed, id, leaderboard, publicProfile } from '../server/model.js';

// "Malika Rahimova" -> "Malika R.": enough to feel like real people, not enough to find one.
const shortName = (full) => {
  const [first = 'A student', ...rest] = String(full || '').trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
};

// The visitor's copy of the Live activity strip: the newest entries with short names and no
// student id or photo (no profile to open), and how many students practised today.
async function publicFeed() {
  const feed = await activityFeed({ limit: 20 });
  const tashkentDay = (iso) => new Date(new Date(iso).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);
  const today = tashkentDay(new Date().toISOString());
  const studentsToday = new Set(feed.filter((e) => tashkentDay(e.at) === today).map((e) => e.student_id)).size;
  return {
    public: true,
    students_today: studentsToday,
    feed: feed.map(({ student_id, avatar_v, full_name, ...e }) => ({ ...e, full_name: shortName(full_name) })),
  };
}

// The shared rating, student pages and the Live activity feed: for signed-in students and the
// teacher. Visitors only get the short-name feed above. (Same as /api/leaderboard, under a
// name content blockers leave alone.)
export const GET = route(async (request) => {
  const me = await currentStudentId(request);
  const q = searchParams(request);
  if (!me && !currentAdmin(request)) {
    // Shared caches may hold the visitor copy briefly, so a busy home page costs one query a minute.
    if (q.get('feed') && !q.get('before')) return json(await publicFeed(), 200, { 'cache-control': 'public, s-maxage=30, max-age=0' });
    throw new ApiError('Sign in with your code to see the rating.', 401);
  }
  if (q.get('feed')) return json({ feed: await activityFeed({ limit: q.get('limit'), before: q.get('before') }), me });
  if (q.get('id')) return json({ ...(await publicProfile(id(q.get('id')))), me });
  const data = await leaderboard(q.get('period') || 'all');
  return json({ ...data, me });
});
