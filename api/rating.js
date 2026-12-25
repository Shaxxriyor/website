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
// student id, photo or test name (names of locked tests are hidden on the site), and how many students practised today.
async function publicFeed() {
  const feed = await activityFeed({ limit: 20 });
  const tashkentDay = (iso) => new Date(new Date(iso).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);
  const today = tashkentDay(new Date().toISOString());
  const studentsToday = new Set(feed.filter((e) => tashkentDay(e.at) === today).map((e) => e.student_id)).size;
  return {
    public: true,
    students_today: studentsToday,
    feed: feed.map(({ student_id, avatar_v, full_name, topic, item, ...e }) => ({ ...e, full_name: shortName(full_name) })),
  };
}

// The visitor's copy of the rating: everyone's place and totals, with short names and nothing
// that identifies a student (no id, photo, group or list of what they did).
async function publicBoard(period) {
  const { students, ...data } = await leaderboard(period);
  return {
    ...data,
    public: true,
    me: null,
    students: students.map(({ full_name, level, minutes, records, practice_done, average_band, badges }) => ({
      full_name: shortName(full_name), level, minutes, records, practice_done, average_band, badges,
    })),
  };
}

// The shared rating, student pages and the Live activity feed. The rating is open to everyone;
// visitors get the short-name copies above, students' pages need sign-in. (Same as /api/leaderboard, under a
// name content blockers leave alone.)
export const GET = route(async (request) => {
  const me = await currentStudentId(request);
  const q = searchParams(request);
  if (!me && !currentAdmin(request)) {
    // Shared caches may hold the visitor copy briefly, so a busy home page costs one query a minute.
    if (q.get('feed') && !q.get('before')) return json(await publicFeed(), 200, { 'cache-control': 'public, s-maxage=30, max-age=0', vary: 'cookie' });
    if (q.get('id') || q.get('feed')) throw new ApiError('Sign in to see this.', 401);
    return json(await publicBoard(q.get('period') || 'all'));
  }
  if (q.get('feed')) return json({ feed: await activityFeed({ limit: q.get('limit'), before: q.get('before') }), me });
  if (q.get('id')) return json({ ...(await publicProfile(id(q.get('id')))), me });
  const data = await leaderboard(q.get('period') || 'all');
  return json({ ...data, me });
});
