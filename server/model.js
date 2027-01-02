import { randomInt } from 'node:crypto';
import { ApiError } from './http.js';
import { averageBand, bandFor } from '../src/lib/band.js';
import { marathonTotal } from '../src/lib/marathons.js';
import { query } from './db.js';
import { SECTION_KEYS, cleanAccess } from '../src/lib/access.js';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const STATUSES = ['active', 'inactive'];
export const SKILLS = ['reading', 'listening'];
export const KINDS = ['marathon', 'exercise'];
// Activity-chart categories: one per kind × skill.
export const CATEGORIES = KINDS.flatMap((k) => SKILLS.map((s) => `${k}_${s}`));
const MARATHON_DAYS = 20;

// ---------- validation ----------

function fail(field, message) {
  throw new ApiError('Please check the highlighted fields.', 422, { [field]: message });
}

export function text(input, field, { max = 200, required = false } = {}) {
  const v = String(input[field] ?? '').trim();
  if (required && !v) fail(field, 'Required');
  if (v.length > max) fail(field, `At most ${max} characters`);
  return v;
}

export function date(input, field) {
  const v = String(input[field] ?? '');
  const d = new Date(`${v}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) {
    fail(field, 'Enter a valid date');
  }
  return v;
}

export function oneOf(input, field, allowed) {
  const v = String(input[field] ?? '');
  if (!allowed.includes(v)) fail(field, 'Choose an option');
  return v;
}

export function id(value, field = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) fail(field, 'Invalid id');
  return n;
}

export function studentInput(input) {
  const email = text(input, 'email', { max: 160 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('email', 'Enter a valid email');
  const phone = text(input, 'phone', { max: 40 });
  if (phone && !/^[+\d][\d\s()-]{5,}$/.test(phone)) fail('phone', 'Enter a valid phone number');
  return {
    full_name: text(input, 'full_name', { max: 120, required: true }),
    phone,
    email,
    group_name: text(input, 'group_name', { max: 80 }),
    // Self-registered students start without a level until the teacher sets one.
    level: oneOf(input, 'level', ['', ...LEVELS]),
    registered_at: date(input, 'registered_at'),
    status: oneOf(input, 'status', STATUSES),
    notes: text(input, 'notes', { max: 2000 }),
    // Sections opened for the student; leaving it out keeps what they have (new students: everything).
    access: input.access === undefined ? null : cleanAccess(input.access),
  };
}

/** Sign-up on the site: name, phone, email and a password (8+ characters). */
export function signupInput(input) {
  const email = text(input, 'email', { max: 160, required: true }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('email', 'Enter a valid email');
  const phone = text(input, 'phone', { max: 40, required: true });
  if (!/^[+\d][\d\s()-]{5,}$/.test(phone)) fail('phone', 'Enter a valid phone number');
  const password = String(input.password ?? '');
  if (password.length < 8) fail('password', 'At least 8 characters');
  if (password.length > 200) fail('password', 'At most 200 characters');
  return { full_name: text(input, 'full_name', { max: 120, required: true }), phone, email, password };
}

function optionalInt(input, field, min, max) {
  const v = input[field];
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) fail(field, `Whole number ${min}–${max}`);
  return n;
}

/** A practice record: a marathon day or an exercise, for one or more students. */
export function lessonInput(input) {
  const ids = Array.isArray(input.student_ids) ? [...new Set(input.student_ids.map((v) => id(v, 'student_ids')))] : [];
  if (!ids.length) fail('student_ids', 'Choose at least one student');
  if (ids.length > 200) fail('student_ids', 'Too many students');
  const kind = oneOf(input, 'kind', KINDS);
  const skill = oneOf(input, 'skill', SKILLS);
  const duration = Number(input.duration_minutes);
  if (!Number.isInteger(duration) || duration < 5 || duration > 600) fail('duration_minutes', '5–600 minutes');

  let day = null;
  let topic = text(input, 'topic', { max: 200 });
  if (kind === 'marathon') {
    day = optionalInt(input, 'day', 1, MARATHON_DAYS);
    if (day === null) fail('day', 'Choose a day');
  } else if (!topic) {
    fail('topic', 'Name the passage or exercise');
  }

  const correct = optionalInt(input, 'correct', 0, 200);
  let total = optionalInt(input, 'total', 1, 200);
  if (correct !== null && total === null) total = kind === 'marathon' ? marathonTotal(skill, day) : null;
  if (correct !== null && total === null) fail('total', 'Out of how many?');
  if (correct !== null && correct > total) fail('correct', 'More than the total');
  if (correct === null) total = null;
  if (correct !== null && ids.length > 1) fail('correct', 'Scores are per student — record them one at a time');

  return {
    student_ids: ids,
    lesson_date: date(input, 'lesson_date'),
    kind,
    skill,
    day,
    topic,
    correct,
    total,
    duration_minutes: duration,
    notes: text(input, 'notes', { max: 2000 }),
  };
}

// ---------- reads ----------

const STUDENT_COLUMNS = `s.id, s.full_name, s.phone, s.email, s.group_name, s.level,
  s.registered_at::text AS registered_at, s.status, s.notes, s.access_code, s.avatar_v,
  s.access, s.self_registered, (s.password_hash IS NOT NULL) AS has_password,
  to_char(s.last_active_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_active_at,
  to_char(s.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at`;

const LESSON_COLUMNS = `l.id, l.student_id, l.lesson_date::text AS lesson_date, l.kind, l.skill, l.day, l.topic,
  l.correct, l.total, l.duration_minutes, l.notes, l.source, l.item, s.full_name AS student_name, s.group_name,
  s.avatar_v`;

// Rows may still hold the keys of sections that are no longer on the site.
const withAccess = (s) => ({ ...s, access: cleanAccess(s.access) });

export async function listStudents() {
  const rows = await query(
    `SELECT ${STUDENT_COLUMNS},
       COUNT(l.id)::int AS lesson_count,
       COALESCE(SUM(l.duration_minutes), 0)::int AS total_minutes,
       MAX(l.lesson_date)::text AS last_lesson
     FROM students s LEFT JOIN lessons l ON l.student_id = s.id
     GROUP BY s.id
     ORDER BY lower(s.full_name)`,
  );
  return rows.map(withAccess);
}

export async function getStudent(studentId) {
  const [student] = await query(`SELECT ${STUDENT_COLUMNS} FROM students s WHERE s.id = $1`, [studentId]);
  if (!student) throw new ApiError('Student not found.', 404);

  const [[stats], marathon, lessons, activity, practice] = await Promise.all([
    query(
      `SELECT COUNT(*)::int AS lesson_count,
         COUNT(*) FILTER (WHERE kind = 'exercise')::int AS exercise_count,
         COUNT(DISTINCT (skill, day)) FILTER (WHERE kind = 'marathon')::int AS marathon_days,
         COALESCE(SUM(duration_minutes), 0)::int AS total_minutes,
         ROUND(AVG(correct::float8 / total * 100) FILTER (WHERE total > 0))::int AS average_score,
         MAX(lesson_date)::text AS last_lesson
       FROM lessons WHERE student_id = $1`,
      [studentId],
    ),
    // Best result per marathon day, for the progress grid.
    query(
      `SELECT DISTINCT ON (skill, day) skill, day, correct, total, lesson_date::text AS lesson_date
       FROM lessons WHERE student_id = $1 AND kind = 'marathon' AND day IS NOT NULL
       ORDER BY skill, day, (correct::float8 / NULLIF(total, 0)) DESC NULLS LAST, lesson_date DESC`,
      [studentId],
    ),
    listLessons({ studentId, limit: 100 }),
    monthlyActivity(studentId),
    // Best result per Reading Practice passage.
    query(
      `SELECT DISTINCT ON (item) item, skill, correct, total, lesson_date::text AS lesson_date
       FROM lessons WHERE student_id = $1 AND item IS NOT NULL
       ORDER BY item, (correct::float8 / NULLIF(total, 0)) DESC NULLS LAST, lesson_date DESC`,
      [studentId],
    ),
  ]);
  const scored = await query(
    `SELECT skill, correct, total FROM lessons WHERE student_id = $1 AND correct IS NOT NULL AND total > 0`,
    [studentId],
  );
  stats.average_band = averageBand(scored.map((r) => bandFor(r.skill, r.correct, r.total)));
  const withBand = (r) => ({ ...r, band: bandFor(r.skill ?? 'reading', r.correct, r.total) });
  const marathonDays = marathon.map((r) => ({ ...withBand(r), complete: true }));
  stats.marathon_days = marathonDays.filter((r) => r.complete).length;
  const [attempts, vocab] = await Promise.all([attemptsFor(studentId), vocabFor(studentId)]);
  return {
    vocab,
    student: withAccess(student),
    stats,
    attempts,
    marathon: marathonDays,
    lessons,
    activity,
    practice: practice.map((r) => ({ ...r, band: bandFor(r.skill, r.correct, r.total) })),
  };
}

export async function listLessons({ studentId, kind, skill, from, to, limit = 300 } = {}) {
  const where = [];
  const params = [];
  if (studentId) where.push(`l.student_id = $${params.push(studentId)}`);
  if (kind) where.push(`l.kind = $${params.push(kind)}`);
  if (skill) where.push(`l.skill = $${params.push(skill)}`);
  if (from) where.push(`l.lesson_date >= $${params.push(from)}`);
  if (to) where.push(`l.lesson_date <= $${params.push(to)}`);
  const rows = await query(
    `SELECT ${LESSON_COLUMNS}
     FROM lessons l JOIN students s ON s.id = l.student_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY l.lesson_date DESC, l.id DESC
     LIMIT ${Math.min(Math.max(1, limit), 1000)}`,
    params,
  );
  return rows.map((r) => ({ ...r, band: bandFor(r.skill, r.correct, r.total) }));
}

/** Hours per category (kind_skill) for each of the last `months` calendar months (oldest first). */
/**
 * Study hours for each day of the current month (Tashkent time), by kind of practice.
 * Each bucket: { key: 'YYYY-MM-DD', label: day number, title: '10 Nov', today, future, <category>: hours }.
 */
export async function monthlyActivity(studentId = null) {
  const [{ today }] = await query(`SELECT to_char((now() AT TIME ZONE 'Asia/Tashkent')::date, 'YYYY-MM-DD') AS today`);
  const [y, m, d] = today.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = `${today.slice(0, 7)}-01`;
  const params = [first];
  const rows = await query(
    `SELECT to_char(lesson_date, 'YYYY-MM-DD') AS study_day, kind || '_' || skill AS category,
       SUM(duration_minutes)::int AS minutes
     FROM lessons
     WHERE lesson_date >= $1 AND lesson_date < ($1::date + interval '1 month')
       ${studentId ? `AND student_id = $${params.push(studentId)}` : ''}
     GROUP BY study_day, category`,
    params,
  );
  const buckets = [];
  for (let i = 1; i <= days; i++) {
    const date = new Date(Date.UTC(y, m - 1, i));
    const bucket = {
      key: date.toISOString().slice(0, 10),
      label: String(i),
      title: date.toLocaleString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
      today: i === d,
      future: i > d,
    };
    for (const c of CATEGORIES) bucket[c] = 0;
    buckets.push(bucket);
  }
  for (const r of rows) {
    const bucket = buckets.find((x) => x.key === r.study_day);
    if (bucket && r.category in bucket) bucket[r.category] = Math.round((r.minutes / 60) * 100) / 100;
  }
  return buckets;
}

export async function overview() {
  const monthStart = new Date();
  const firstOfMonth = `${monthStart.toISOString().slice(0, 7)}-01`;
  const [[counts], [month], recent, activity] = await Promise.all([
    query(
      `SELECT COUNT(*)::int AS students,
         COUNT(*) FILTER (WHERE status = 'active')::int AS active,
         COUNT(DISTINCT NULLIF(group_name, ''))::int AS groups
       FROM students`,
    ),
    query(
      `SELECT COUNT(*)::int AS lessons, COALESCE(SUM(duration_minutes), 0)::int AS minutes
       FROM lessons WHERE lesson_date >= $1`,
      [firstOfMonth],
    ),
    listLessons({ limit: 6 }),
    monthlyActivity(),
  ]);
  return { counts, month, recent, activity };
}

// ---------- writes ----------

// Unambiguous characters only (no 0/O, 1/I/L), so codes are easy to read out and type.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

/** Run `write(code)` with fresh codes until one isn't already taken. */
async function withFreshCode(write) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await write(newCode());
    } catch (err) {
      const duplicate = /duplicate key|unique/i.test(String(err.message)) && /access_code/.test(String(err.message));
      if (!duplicate || attempt >= 4) throw err;
    }
  }
}

export async function createStudent(input) {
  const s = studentInput(input);
  return withFreshCode(async (code) => {
    const [row] = await query(
      `INSERT INTO students (full_name, phone, email, group_name, level, registered_at, status, notes, access, access_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id, access_code`,
      [s.full_name, s.phone, s.email, s.group_name, s.level, s.registered_at, s.status, s.notes, s.access ?? SECTION_KEYS, code],
    );
    return row;
  });
}

/** A student who signed up on the site: every section closed until the teacher opens it (one trial item each). */
export async function registerStudent({ full_name, phone, email, password_hash }) {
  return withFreshCode(async (code) => {
    try {
      const [row] = await query(
        `INSERT INTO students (full_name, phone, email, level, registered_at, status, password_hash, self_registered, practice_access, access, access_code)
         VALUES ($1, $2, $3, '', CURRENT_DATE, 'active', $4, true, false, '{}', $5) RETURNING id`,
        [full_name, phone, email, password_hash, code],
      );
      return row;
    } catch (err) {
      if (/duplicate key|unique/i.test(String(err.message)) && /email/.test(String(err.message))) {
        throw new ApiError('This email already has an account — sign in instead.', 409, { email: 'Already registered' });
      }
      throw err;
    }
  });
}

/** Open or close sections for a student (the list replaces what they had). */
export async function setAccess(studentId, list) {
  const rows = await query('UPDATE students SET access = $1, updated_at = now() WHERE id = $2 RETURNING access', [
    cleanAccess(list),
    studentId,
  ]);
  if (!rows.length) throw new ApiError('Student not found.', 404);
  return rows[0].access;
}

/** Issue a new sign-in code (the old one stops working; signed-in devices stay signed in). */
export async function regenerateCode(studentId) {
  return withFreshCode(async (code) => {
    const rows = await query('UPDATE students SET access_code = $1 WHERE id = $2 RETURNING access_code', [code, studentId]);
    if (!rows.length) throw new ApiError('Student not found.', 404);
    return rows[0].access_code;
  });
}

export async function updateStudent(studentId, input) {
  const s = studentInput(input);
  const rows = await query(
    `UPDATE students SET full_name = $1, phone = $2, email = $3, group_name = $4, level = $5,
       registered_at = $6, status = $7, notes = $8, access = COALESCE($9, access), updated_at = now()
     WHERE id = $10 RETURNING id`,
    [s.full_name, s.phone, s.email, s.group_name, s.level, s.registered_at, s.status, s.notes, s.access, studentId],
  ).catch((err) => {
    if (/duplicate key|unique/i.test(String(err.message)) && /email/.test(String(err.message))) {
      throw new ApiError('Another account already signs in with this email.', 409, { email: 'Already used by another account' });
    }
    throw err;
  });
  if (!rows.length) throw new ApiError('Student not found.', 404);
}

/** Remove every student with all their records (practice, attempts, photos, vocabulary). */
export async function deleteAllStudents() {
  const rows = await query('DELETE FROM students RETURNING id');
  return rows.length;
}

export async function deleteStudent(studentId) {
  const rows = await query('DELETE FROM students WHERE id = $1 RETURNING id', [studentId]);
  if (!rows.length) throw new ApiError('Student not found.', 404);
}

export async function createLessons(input) {
  const l = lessonInput(input);
  const found = await query('SELECT id FROM students WHERE id = ANY($1::int[])', [l.student_ids]);
  if (found.length !== l.student_ids.length) throw new ApiError('Some students no longer exist.', 422);

  const params = [l.lesson_date, l.kind, l.skill, l.day, l.topic, l.correct, l.total, l.duration_minutes, l.notes];
  const values = l.student_ids.map((sid) => `($${params.push(sid)}, $1, $2, $3, $4, $5, $6, $7, $8, $9)`);
  const rows = await query(
    `INSERT INTO lessons (student_id, lesson_date, kind, skill, day, topic, correct, total, duration_minutes, notes)
     VALUES ${values.join(', ')} RETURNING id`,
    params,
  );
  if (l.correct !== null) {
    await query(`INSERT INTO attempts (lesson_id, correct, total, created_at) VALUES ($1, $2, $3, $4::date + interval '12 hours')`, [
      rows[0].id,
      l.correct,
      l.total,
      l.lesson_date,
    ]);
  }
  return l.student_ids.length;
}

export async function deleteLesson(lessonId) {
  const rows = await query('DELETE FROM lessons WHERE id = $1 RETURNING id', [lessonId]);
  if (!rows.length) throw new ApiError('Lesson not found.', 404);
}

// ---------- student self-service & automatic tracking ----------

/** What a signed-in student sees about themselves — no contact details, no teacher notes. */
export async function studentSelf(studentId, { recent = 8 } = {}) {
  const data = await getStudent(studentId);
  const { id: sid, full_name, group_name, level, avatar_v, access, self_registered } = data.student;
  return {
    student: { id: sid, full_name, group_name, level, avatar_v, access: access ?? [], self_registered },
    stats: data.stats,
    marathon: data.marathon,
    practice: data.practice,
    attempts: data.attempts,
    vocab: data.vocab,
    recent: data.lessons.slice(0, recent).map(({ notes, ...l }) => l),
    activity: data.activity,
  };
}

/**
 * A heartbeat from a marathon page: add the student's active seconds to today's
 * automatic record for that day (created on first beat), and store the score
 * when the page reports one. Marathon totals are fixed, whatever the page says.
 */
export async function track(studentId, input) {
  const kind = oneOf(input, 'kind', KINDS);
  const skill = oneOf(input, 'skill', SKILLS);
  const seconds = optionalInt(input, 'seconds', 0, 900) ?? 0;
  const topic = text(input, 'topic', { max: 200 });
  const sitting = /^[a-z0-9]{6,40}$/i.test(String(input.sitting ?? '')) ? String(input.sitting) : null;

  let day = null;
  let item = null;
  let correct;
  let total;
  if (kind === 'marathon') {
    day = optionalInt(input, 'day', 1, MARATHON_DAYS);
    if (day === null) fail('day', 'Choose a day');
    // The page's own total (the listening days have 26 or 32 questions).
    const max = marathonTotal(skill, day) ?? 60;
    correct = optionalInt(input, 'correct', 0, max);
    total = correct === null ? null : max;
  } else {
    // A Reading Practice passage or Listening Practice test, identified by its page id.
    item = String(input.item ?? '');
    // Reading Practice passages, Listening Practice tests and the Prediction tests.
    const known = skill === 'reading' ? /^(p[1-3]-[a-z0-9-]{1,90}|pred-r-(test|dj)-\d{1,2})$/ : /^(test-\d{1,3}|pred-l-(p[1-4]|\d{1,2})-[a-z0-9-]{1,90}|wave-(\d{1,2}|real)-test-\d{1,2}|wave-\d{1,2}-p[1-4]-[a-z0-9-]{1,90})$/;
    if (!known.test(item)) fail('item', 'Unknown passage');
    if (!topic) fail('topic', 'Missing title');
    correct = optionalInt(input, 'correct', 0, 60);
    total = correct === null ? null : optionalInt(input, 'total', 1, 60);
    if (correct !== null && (total === null || correct > total)) fail('total', 'Invalid score');
  }

  // The page sends its local date (Tashkent is UTC+5); accept it within a day of the server's.
  let lessonDate = new Date().toISOString().slice(0, 10);
  if (input.date) {
    const d = date(input, 'date');
    if (Math.abs(new Date(`${d}T12:00:00Z`) - Date.now()) <= 36 * 3600 * 1000) lessonDate = d;
  }

  const [row] = await query(
    `INSERT INTO lessons (student_id, lesson_date, kind, skill, day, item, topic, duration_minutes, active_seconds, correct, total, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, GREATEST(1, ROUND($8 / 60.0))::int, $8, $9, $10, 'auto')
     ON CONFLICT (student_id, kind, skill, (COALESCE(day, 0)), (COALESCE(item, '')), lesson_date) WHERE source = 'auto'
     DO UPDATE SET
       active_seconds = lessons.active_seconds + EXCLUDED.active_seconds,
       duration_minutes = GREATEST(1, ROUND((lessons.active_seconds + EXCLUDED.active_seconds) / 60.0))::int,
       -- the day's record keeps its best score; each try is stored in attempts
       correct = CASE WHEN EXCLUDED.correct IS NULL THEN lessons.correct
                      WHEN lessons.correct IS NULL THEN EXCLUDED.correct
                      ELSE GREATEST(lessons.correct, EXCLUDED.correct) END,
       total = COALESCE(EXCLUDED.total, lessons.total),
       topic = CASE WHEN lessons.topic = '' THEN EXCLUDED.topic ELSE lessons.topic END
     RETURNING id, active_seconds, correct, total`,
    [studentId, lessonDate, kind, skill, day, item, topic, seconds, correct, total],
  );
  if (correct !== null) {
    // One attempt per page visit: a re-sent result from the same sitting updates it instead.
    // Without a sitting id, the same score re-sent within a minute is treated as a duplicate.
    const updated = sitting
      ? await query('UPDATE attempts SET correct = $2, total = $3 WHERE lesson_id = $1 AND sitting = $4 RETURNING id', [
          row.id, correct, total, sitting,
        ])
      : [];
    if (!updated.length) {
      await query(
        `INSERT INTO attempts (lesson_id, correct, total, sitting)
         SELECT $1, $2, $3, $4 WHERE $4::text IS NOT NULL OR NOT EXISTS (
           SELECT 1 FROM attempts WHERE lesson_id = $1 AND correct = $2 AND created_at > now() - interval '60 seconds')`,
        [row.id, correct, total, sitting],
      );
    }
  }
  await query('UPDATE students SET last_active_at = now() WHERE id = $1', [studentId]);
  return row;
}

// ---------- rating (visible to signed-in students and the teacher) ----------

const PERIODS = { week: 7, month: 30, all: null };

function streak(dates) {
  // Longest run of consecutive study days.
  const days = [...new Set(dates)].sort().map((d) => Date.parse(`${d}T00:00:00Z`) / 86400000);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i && days[i] - days[i - 1] === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

function badges(s) {
  const out = [];
  if (s.records >= 1) out.push({ id: 'first', label: 'First step' });
  if (s.marathon_reading >= 10 || s.marathon_listening >= 10) out.push({ id: 'half', label: 'Halfway marathoner' });
  if (s.marathon_reading >= 20 || s.marathon_listening >= 20) out.push({ id: 'finisher', label: 'Marathon finisher' });
  if (s.practice_done >= 10) out.push({ id: 'p10', label: '10 passages' });
  if (s.practice_done >= 50) out.push({ id: 'p50', label: '50 passages' });
  if (s.minutes >= 300) out.push({ id: 'h5', label: '5-hour club' });
  if (s.minutes >= 1200) out.push({ id: 'h20', label: '20-hour club' });
  if (s.best_streak >= 3) out.push({ id: 's3', label: '3-day streak' });
  if (s.best_streak >= 7) out.push({ id: 's7', label: '7-day streak' });
  if (s.average_band >= 7) out.push({ id: 'b7', label: 'Band 7+' });
  if (s.top_band >= 9) out.push({ id: 'b9', label: 'Perfect 9' });
  return out;
}

/**
 * Every active student's study time and results, for the shared rating page.
 * Only names, groups and levels are shown — never contacts or teacher notes.
 */
export async function leaderboard(period = 'all') {
  const days = PERIODS[period] ?? null;
  const tashkent = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
  const since =
    period === 'month'
      ? `${tashkent.slice(0, 7)}-01` // calendar month: the monthly prize period
      : days
        ? new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10)
        : '0001-01-01';
  const [students, rows] = await Promise.all([
    query(`SELECT id, full_name, group_name, level, avatar_v FROM students WHERE status = 'active' ORDER BY lower(full_name)`),
    query(
      `SELECT l.student_id, l.lesson_date::text AS lesson_date, l.kind, l.skill, l.day, l.item, l.topic,
         l.correct, l.total, l.duration_minutes
       FROM lessons l JOIN students s ON s.id = l.student_id
       WHERE s.status = 'active' AND l.lesson_date >= $1
       ORDER BY l.lesson_date DESC, l.id DESC`,
      [since],
    ),
  ]);
  const by = new Map(students.map((s) => [s.id, []]));
  for (const r of rows) by.get(r.student_id)?.push({ ...r, band: bandFor(r.skill, r.correct, r.total) });

  const list = students.map((s) => {
    const recs = by.get(s.id);
    const marathon = (skill) => new Set(recs.filter((r) => r.kind === 'marathon' && r.skill === skill).map((r) => r.day)).size;
    const bands = recs.map((r) => r.band).filter((b) => b != null);
    const stats = {
      minutes: recs.reduce((t, r) => t + r.duration_minutes, 0),
      records: recs.length,
      marathon_reading: marathon('reading'),
      marathon_listening: marathon('listening'),
      practice_done: new Set(recs.filter((r) => r.item).map((r) => r.item)).size,
      average_band: averageBand(bands),
      top_band: bands.length ? Math.max(...bands) : null,
      best_streak: streak(recs.map((r) => r.lesson_date)),
      last_date: recs[0]?.lesson_date ?? null,
    };
    return {
      id: s.id,
      full_name: s.full_name,
      group_name: s.group_name,
      level: s.level,
      avatar_v: s.avatar_v,
      ...stats,
      badges: badges(stats),
      done: recs.slice(0, 30).map(({ kind, skill, day, item, topic, correct, total, band, lesson_date, duration_minutes }) => ({
        kind, skill, day, item, topic, correct, total, band, lesson_date, duration_minutes,
      })),
    };
  });
  list.sort(
    (a, b) =>
      b.minutes - a.minutes || b.records - a.records || a.full_name.localeCompare(b.full_name),
  );
  return { period: days ? period : 'all', students: list };
}

// ---------- profile photos ----------

/** Set (or with image=null, remove) a student's profile photo. Returns the new version or null. */
export async function setAvatar(studentId, image) {
  if (image == null) {
    await query('UPDATE students SET avatar = NULL, avatar_mime = NULL, avatar_v = NULL WHERE id = $1', [studentId]);
    return null;
  }
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(image));
  if (!m) fail('image', 'Upload a JPG, PNG or WebP photo');
  if ((m[2].length * 3) / 4 > 300 * 1024) fail('image', 'Photo is too large');
  const [row] = await query(
    `UPDATE students SET avatar = decode($1, 'base64'), avatar_mime = $2,
       avatar_v = COALESCE(avatar_v, 0) + 1 WHERE id = $3 RETURNING avatar_v`,
    [m[2], m[1], studentId],
  );
  if (!row) throw new ApiError('Student not found.', 404);
  return row.avatar_v;
}

export async function getAvatar(studentId) {
  const [row] = await query(
    `SELECT avatar_mime AS mime, encode(avatar, 'base64') AS b64 FROM students WHERE id = $1 AND avatar IS NOT NULL`,
    [studentId],
  );
  if (!row) throw new ApiError('No photo.', 404);
  return { mime: row.mime, body: Buffer.from(row.b64, 'base64') };
}

// ---------- attempts ----------

/**
 * Every scored try, grouped per marathon day / practice passage / exercise, oldest
 * attempt first; groups ordered by their latest attempt (newest first).
 */
export async function attemptsFor(studentId) {
  const rows = await query(
    `SELECT l.kind, l.skill, l.day, l.item, l.topic, a.correct, a.total,
       to_char(a.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at
     FROM attempts a JOIN lessons l ON l.id = a.lesson_id
     WHERE l.student_id = $1
     ORDER BY a.created_at, a.id`,
    [studentId],
  );
  const groups = new Map();
  for (const r of rows) {
    const key = r.item || (r.kind === 'marathon' ? `${r.skill}-${r.day}` : `topic:${r.skill}:${r.topic}`);
    if (!groups.has(key)) groups.set(key, { key, kind: r.kind, skill: r.skill, day: r.day, item: r.item, topic: r.topic, tries: [] });
    groups.get(key).tries.push({ correct: r.correct, total: r.total, band: bandFor(r.skill, r.correct, r.total), at: r.at });
  }
  return [...groups.values()].sort((a, b) => b.tries.at(-1).at.localeCompare(a.tries.at(-1).at));
}

/**
 * A classmate's public profile (for the Rating): progress, attempts,
 * badges and rank — never contacts or teacher notes. Active students only.
 */
export async function publicProfile(studentId) {
  const [row] = await query(`SELECT id FROM students WHERE id = $1 AND status = 'active'`, [studentId]);
  if (!row) throw new ApiError('Student not found.', 404);
  const [self, board] = await Promise.all([studentSelf(studentId, { recent: 40 }), leaderboard('all')]);
  const rank = board.students.findIndex((s) => s.id === studentId);
  const entry = board.students[rank];
  return {
    ...self,
    badges: entry?.badges ?? [],
    rank: rank + 1,
    of: board.students.length,
    summary: entry
      ? {
          minutes: entry.minutes,
          marathon_days: entry.marathon_reading + entry.marathon_listening,
          practice_done: entry.practice_done,
          average_band: entry.average_band,
          best_streak: entry.best_streak,
        }
      : null,
  };
}

// ---------- vocabulary flashcards ----------

const VOCAB_BOOKS = { 'essential-words-5': 30, collocations: 60 };

/** Save which cards of one unit the student knows (card positions in the unit). */
export async function saveVocab(studentId, input) {
  const book = oneOf(input, 'book', Object.keys(VOCAB_BOOKS));
  const unit = optionalInt(input, 'unit', 1, VOCAB_BOOKS[book]);
  if (unit === null) fail('unit', 'Choose a unit');
  const total = optionalInt(input, 'total', 1, 200);
  if (total === null) fail('total', 'Missing total');
  const known = Array.isArray(input.known) ? [...new Set(input.known.map(Number))] : [];
  if (known.some((n) => !Number.isInteger(n) || n < 0 || n >= total)) fail('known', 'Invalid cards');
  await query(
    `INSERT INTO vocab_progress (student_id, book, unit, known, total) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (student_id, book, unit) DO UPDATE SET known = EXCLUDED.known, total = EXCLUDED.total, updated_at = now()`,
    [studentId, book, unit, known.sort((a, b) => a - b), total],
  );
  await query('UPDATE students SET last_active_at = now() WHERE id = $1', [studentId]);
  return { book, unit, known, total };
}

export async function vocabFor(studentId) {
  return query(
    `SELECT book, unit, known, total, updated_at::date::text AS date FROM vocab_progress
     WHERE student_id = $1 ORDER BY book, unit`,
    [studentId],
  );
}


/**
 * What every active student did, newest first, for the shared Live activity feed: each
 * scored try (marathon day or practice test), study time without a score, vocabulary
 * progress and mock results. No contact details.
 */
export async function activityFeed({ limit = 80, before = null } = {}) {
  const lim = Math.min(200, Math.max(10, Number(limit) || 80));
  const until = before && !Number.isNaN(Date.parse(before)) ? new Date(before).toISOString() : null;
  const rows = await query(
    `SELECT f.*, s.full_name, s.avatar_v FROM (
       SELECT 'try' AS type, a.created_at AS at, l.student_id, l.kind, l.skill, l.day, l.item, l.topic,
         a.correct, a.total, l.duration_minutes, NULL::text AS book, NULL::int AS unit, NULL::int AS known,
         NULL::text AS mock, NULL::float AS listening, NULL::float AS reading
       FROM attempts a JOIN lessons l ON l.id = a.lesson_id
       UNION ALL
       SELECT 'study', l.created_at, l.student_id, l.kind, l.skill, l.day, l.item, l.topic,
         l.correct, l.total, l.duration_minutes, NULL, NULL, NULL, NULL, NULL, NULL
       FROM lessons l WHERE NOT EXISTS (SELECT 1 FROM attempts a WHERE a.lesson_id = l.id)
       UNION ALL
       SELECT 'vocab', v.updated_at, v.student_id, NULL, NULL, NULL, NULL, NULL,
         NULL, v.total, NULL, v.book, v.unit, cardinality(v.known), NULL, NULL, NULL
       FROM vocab_progress v WHERE cardinality(v.known) > 0
       UNION ALL
       SELECT 'mock', COALESCE(r.finished_at, r.updated_at), r.student_id, NULL, NULL, NULL, NULL, NULL,
         NULL, NULL, NULL, NULL, NULL, NULL, r.mock, r.listening_band::float, r.reading_band::float
       FROM mock_results r WHERE r.listening_band IS NOT NULL OR r.reading_band IS NOT NULL
     ) f JOIN students s ON s.id = f.student_id
     WHERE s.status = 'active' ${until ? 'AND f.at < $2' : ''}
     ORDER BY f.at DESC LIMIT $1`,
    until ? [lim, until] : [lim],
  );
  return rows.map((r) => ({
    ...r,
    at: r.at instanceof Date ? r.at.toISOString() : r.at,
    band: r.type === 'try' || r.type === 'study' ? bandFor(r.skill, r.correct, r.total) : null,
  }));
}
