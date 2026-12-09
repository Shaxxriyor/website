import { readFile } from 'node:fs/promises';
import { join, extname, posix } from 'node:path';

// Content paths are URL paths: always "/"-separated, whatever the server's OS (on Windows,
// path.normalize turned "practice/reading/x" into "practice\\reading\\x" and every check failed).
const normalize = posix.normalize;
import { sectionLabel, sectionOf } from '../src/lib/access.js';

// Course materials live in /content (not /public) and are served only through
// api/content: free samples for everyone, everything else for signed-in
// students and the teacher.

const ROOT = join(process.cwd(), 'content');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.pdf': 'application/pdf',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

/** The Listening Practice exam engine, shared by every test page (no test content in it). */
export const isEngine = (path) => /^(practice\/(listening|reading|wave)|prediction\/listening)\/_shared\/[a-f0-9]{12}\.(js|css)$/.test(path);

/** Clean a requested path; null when it tries to leave /content or isn't a known file type. */
export function cleanPath(raw) {
  const path = normalize(String(raw || '')).replace(/^([/\\])+/, '');
  if (!path || path.startsWith('..') || path.includes('\0') || !TYPES[extname(path)]) return null;
  if (!/^(marathon|practice|vocab|mock|prediction)\//.test(path)) return null;
  if (path.endsWith('.json') && !/^vocab\/[a-z0-9-]+\/unit-\d{2}\.json$/.test(path)) return null;
  // Scripts and styles only for the shared engine.
  if (/\.(js|css)$/.test(path) && !isEngine(path)) return null;
  return path;
}

export async function readContent(path) {
  const body = await readFile(join(ROOT, path));
  return { body, type: TYPES[extname(path)] };
}

/** Friendly page shown instead of a locked lesson. */
export function lockedPage(path, reason = 'signin') {
  const section = sectionOf(path);
  const back = section || 'all';
  const what = sectionLabel(section);
  const body =
    reason === 'access'
      ? `<h1>${what} is not open for you yet</h1>
<p>Your teacher opens each section for your account. Until then you can try one ${section === 'mock' ? 'section' : 'item'} of every section. Write to your teacher to open ${what}.</p>
<a class="go" href="/#/${back}">Back to READING_CDI</a>`
      : `<h1>Create a free account</h1>
<p>Sign up on READING_CDI to try one day or test of every section. Your teacher then opens the full course for you.</p>
<a class="go" href="/#/${back}">Sign up on READING_CDI</a>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Locked · READING_CDI</title><meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;800;900&display=swap" rel="stylesheet">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:500 16px/1.5 Urbanist,system-ui,-apple-system,"Segoe UI",sans-serif;
color:#0e0f0c;background:#f5f7fb}.c{max-width:420px;margin:24px;padding:36px 30px;border-radius:28px;text-align:center;background:#fff;
box-shadow:inset 0 0 0 1px rgba(14,15,12,.06)}.i{width:56px;height:56px;margin:0 auto 8px;border-radius:18px;background:#ff8f9b;display:grid;place-items:center}
h1{margin:10px 0 8px;font-size:30px;font-weight:900;letter-spacing:-.035em;line-height:1.05}p{margin:0 0 22px;color:#454745}
a{display:flex;justify-content:center;align-items:center;min-height:50px;margin-top:10px;padding:0 22px;border-radius:999px;text-decoration:none;font-weight:800}
.go{color:#12284a;background:#ff8f9b}.tg{color:#fff;background:#0e0f0c}</style></head>
<body><div class="c"><div class="i"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#12284a" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>${body}
<a class="tg" href="https://t.me/READING_CDI" rel="noopener">Telegram: @READING_CDI</a></div></body></html>`;
}
