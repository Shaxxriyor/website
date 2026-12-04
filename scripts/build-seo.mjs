// Public, indexable pages for search engines, written into dist/ after `vite build`:
//
//   dist/passages/index.html            every Reading passage, linked
//   dist/passages/<slug>/index.html     one page per passage: title, format, links
//   dist/sitemap.xml, dist/robots.txt
//
// The app itself lives behind #/ addresses that search engines don't index, and the passages
// are locked (and marked noindex), so a search for a passage's title had nothing to find.
// These pages describe each passage and link to it and to the Telegram channel. They carry
// no passage text: the passages themselves stay behind the account.
//
// Run: node scripts/build-seo.mjs   (the "build" script runs it after vite build)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readingPractice } from '../src/data/readingPractice.js';
import { listeningPractice } from '../src/data/listeningPractice.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE = (process.env.SITE_URL || 'https://www.readingcdi.uz').replace(/\/$/, '');
const TELEGRAM = 'https://t.me/READING_CDI';
const TODAY = new Date().toISOString().slice(0, 10);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
const norm = (s) => slugify(s.replace(/\(version \d+\)/i, ''));

// Reading Marathon days, read from src/data/mock.js (it imports JSX icons, so it can't be
// imported here). Rows look like:   [6, "The History of the Pencil (version 2)", 1],
async function marathonDays() {
  const src = await readFile(join(ROOT, 'src/data/mock.js'), 'utf8');
  const block = src.slice(src.indexOf('export const readingMarathon'));
  return [...block.matchAll(/\[\s*(\d+),\s*"((?:[^"\\]|\\.)+)",\s*(\d)\s*\]/g)].map((m) => ({
    day: Number(m[1]),
    title: JSON.parse(`"${m[2]}"`),
    passage: Number(m[3]),
  }));
}

// One entry per passage title. A title in both the practice library and the marathon gets one
// page that links to both.
async function passages() {
  const days = await marathonDays();
  const byKey = new Map();
  for (const p of readingPractice) {
    const key = slugify(p.title);
    if (byKey.has(key)) continue;
    byKey.set(key, {
      slug: key,
      title: p.title,
      passage: p.passage,
      questions: p.questions,
      practiceUrl: `/practice/reading/${p.id}.html`,
      marathon: null,
    });
  }
  for (const d of days) {
    // Exact title first ("…Pencil (version 2)" is its own passage), then ignoring "(version N)".
    const match =
      byKey.get(slugify(d.title)) ?? [...byKey.values()].find((p) => norm(p.title) === norm(d.title));
    const day = { day: d.day, url: `/marathon/reading/day-${String(d.day).padStart(2, '0')}.html` };
    if (match && !match.marathon) {
      match.marathon = day;
      continue;
    }
    if (match) continue;
    const key = slugify(d.title);
    byKey.set(key, { slug: key, title: d.title, passage: d.passage, questions: 20, practiceUrl: null, marathon: day });
  }
  return [...byKey.values()].sort((a, b) => a.title.localeCompare(b.title, 'en'));
}

const CSS = `
:root{--bg:#f5f7fb;--card:#fff;--soft:#e7ecf3;--ink:#0e0f0c;--ink2:#454745;--muted:#6a6d68;--lime:#ff8f9b;--forest:#12284a;
--line:rgba(14,15,12,.09)}*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:500 17px/1.55 Urbanist,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:inherit}.wrap{max-width:960px;margin:0 auto;padding:28px max(20px,env(safe-area-inset-left))}
.top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.logo{display:inline-flex;align-items:center;gap:10px;text-decoration:none;font-weight:800;letter-spacing:.06em}
.logo b{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:var(--lime);color:var(--forest);font-weight:900;letter-spacing:0}
.crumbs{font-size:14px;color:var(--muted)}.crumbs a{text-decoration:none;font-weight:700;color:var(--ink)}
h1{margin:40px 0 12px;font-size:clamp(40px,7vw,76px);font-weight:900;line-height:.98;letter-spacing:-.045em;text-wrap:balance}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px;padding:0;list-style:none}
.meta li{padding:6px 14px;border-radius:999px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-size:14.5px;font-weight:700}
.lede{max-width:38em;color:var(--ink2);font-size:19px}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:28px 0 8px}
.btn{display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:0 24px;border-radius:999px;font-weight:800;text-decoration:none;
transition:transform .3s cubic-bezier(.34,1.56,.64,1),background-color .2s}.btn:hover{transform:translateY(-2px)}
.btn--lime{background:var(--lime);color:var(--forest)}.btn--lime:hover{background:#ffa9b2}
.btn--dark{background:var(--ink);color:#fff}.btn--line{box-shadow:inset 0 0 0 2px var(--ink)}
.card{margin-top:36px;padding:28px;border-radius:28px;background:var(--forest);color:#fff}
.card h2{margin:0 0 8px;font-size:28px;font-weight:900;letter-spacing:-.03em}.card p{margin:0 0 18px;color:#cfe5ff;max-width:36em}
h2.sec{margin:48px 0 14px;font-size:30px;font-weight:900;letter-spacing:-.03em}
.list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin:0;padding:0;list-style:none}
.list a{display:flex;align-items:center;gap:12px;padding:12px 16px 12px 12px;border-radius:20px;background:var(--card);
box-shadow:inset 0 0 0 1px var(--line);text-decoration:none;font-weight:700;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
.list a:hover{transform:translateY(-2px)}.list i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:14px;
font-style:normal;font-size:13px;font-weight:800;background:var(--soft)}.list .p1 i{background:#ffd3b4}.list .p2 i{background:#bfeaff}.list .p3 i{background:#ffd5da}
footer{margin:56px 0 24px;padding-top:20px;border-top:1px solid var(--line);font-size:14px;color:var(--muted);display:flex;flex-wrap:wrap;gap:8px 20px}
footer a{font-weight:700;color:var(--ink);text-decoration:none}
@media (max-width:560px){.btn{width:100%;justify-content:center}}`;

const head = ({ title, description, path, jsonLd }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="READING_CDI">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#f5f7fb">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;700;800;900&display=swap" rel="stylesheet">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>`;

const top = (crumb) => `<header class="top">
  <a class="logo" href="/"><b>R</b>READING_CDI</a>
  <span class="crumbs"><a href="/">Home</a> · <a href="/passages/">Reading passages</a>${crumb ? ` · ${esc(crumb)}` : ''}</span>
</header>`;

const foot = `<footer>
  <span>READING_CDI · IELTS Reading &amp; Listening in CDI format</span>
  <a href="${TELEGRAM}" rel="noopener">Telegram: @READING_CDI</a>
  <a href="/passages/">All Reading passages</a>
  <a href="/">readingcdi.uz</a>
</footer>`;

const ORG = { '@type': 'Organization', name: 'READING_CDI', url: `${SITE}/`, sameAs: [TELEGRAM] };

function passagePage(p, all) {
  const path = `/passages/${p.slug}/`;
  const where = [p.practiceUrl && 'Reading Practice', p.marathon && `Reading Marathon, Day ${p.marathon.day}`].filter(Boolean);
  const title = `${p.title} – IELTS Reading Passage ${p.passage} | READING_CDI`;
  const description = `Practise “${p.title}”, an IELTS Reading Passage ${p.passage} with ${p.questions} questions, on the real computer-delivered (CDI) test screen at READING_CDI. Join @READING_CDI on Telegram for daily IELTS practice.`;
  const related = all.filter((x) => x.passage === p.passage && x.slug !== p.slug);
  const start = Math.max(0, related.findIndex((x) => x.title.localeCompare(p.title, 'en') > 0) - 3);
  const nearby = related.slice(start, start + 6);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LearningResource',
        name: p.title,
        description,
        url: `${SITE}${path}`,
        inLanguage: 'en',
        learningResourceType: 'Practice test',
        educationalLevel: 'IELTS Academic',
        teaches: 'IELTS Reading',
        isAccessibleForFree: false,
        provider: ORG,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'READING_CDI', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Reading passages', item: `${SITE}/passages/` },
          { '@type': 'ListItem', position: 3, name: p.title, item: `${SITE}${path}` },
        ],
      },
    ],
  };
  const open = p.practiceUrl || p.marathon.url;
  return `${head({ title, description, path, jsonLd })}
<body><div class="wrap">
${top(p.title)}
<main>
  <h1>${esc(p.title)}</h1>
  <ul class="meta">
    <li>IELTS Reading · Passage ${p.passage}</li>
    <li>${p.questions} questions</li>
    <li>Computer-delivered (CDI) format</li>
    ${p.marathon ? '<li>Uzbek translation in the marathon</li>' : ''}
  </ul>
  <p class="lede">“${esc(p.title)}” is an IELTS Reading Passage ${p.passage} on READING_CDI, set on the same computer-delivered screen as the real test: timed, scored the moment you finish, with your result saved for your teacher. You'll find it in ${esc(where.join(' and '))}.</p>
  <div class="actions">
    <a class="btn btn--lime" href="${open}">Open the passage →</a>
    ${p.practiceUrl && p.marathon ? `<a class="btn btn--line" href="${p.marathon.url}">Marathon Day ${p.marathon.day} with Uzbek translation</a>` : ''}
    <a class="btn btn--dark" href="${TELEGRAM}" rel="noopener">Telegram: @READING_CDI</a>
  </div>
  <section class="card">
    <h2>New here?</h2>
    <p>Create a free account on READING_CDI to try one day or test of every section for free. Your teacher then opens the full library: ${readingPractice.length} Reading passages, ${listeningPractice.length} Listening tests and two 20-day marathons.</p>
    <a class="btn btn--lime" href="/">Go to READING_CDI</a>
  </section>
  ${
    nearby.length
      ? `<h2 class="sec">More Passage ${p.passage} practice</h2>
  <ul class="list">${nearby.map((x) => `<li class="p${x.passage}"><a href="/passages/${x.slug}/"><i>P${x.passage}</i>${esc(x.title)}</a></li>`).join('')}</ul>`
      : ''
  }
</main>
${foot}
</div></body></html>
`;
}

function indexPage(all) {
  const path = '/passages/';
  const title = 'IELTS Reading passages in CDI format | READING_CDI';
  const description = `${all.length} IELTS Reading passages (Passage 1, 2 and 3) to practise on the real computer-delivered test screen at READING_CDI. Join @READING_CDI on Telegram for daily practice.`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: 'IELTS Reading passages', url: `${SITE}${path}`, description, provider: ORG },
      ORG,
    ],
  };
  const group = (n) => all.filter((p) => p.passage === n);
  return `${head({ title, description, path, jsonLd })}
<body><div class="wrap">
${top('')}
<main>
  <h1>IELTS Reading passages</h1>
  <p class="lede">${all.length} passages in computer-delivered (CDI) format, the way the real test shows them. Open one to practise, or join <a href="${TELEGRAM}" rel="noopener"><b>@READING_CDI</b></a> on Telegram for a new test every day.</p>
  <div class="actions"><a class="btn btn--lime" href="/">Go to READING_CDI</a><a class="btn btn--dark" href="${TELEGRAM}" rel="noopener">Telegram: @READING_CDI</a></div>
  ${[1, 2, 3]
    .map(
      (n) => `<h2 class="sec">Passage ${n} · ${group(n).length}</h2>
  <ul class="list">${group(n).map((x) => `<li class="p${n}"><a href="/passages/${x.slug}/"><i>P${n}</i>${esc(x.title)}</a></li>`).join('')}</ul>`,
    )
    .join('\n  ')}
</main>
${foot}
</div></body></html>
`;
}

const all = await passages();
for (const p of all) {
  const dir = join(DIST, 'passages', p.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), passagePage(p, all));
}
await writeFile(join(DIST, 'passages', 'index.html'), indexPage(all));

const urls = ['/', '/passages/', ...all.map((p) => `/passages/${p.slug}/`)];
await writeFile(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}
</urlset>
`,
);
await writeFile(
  join(DIST, 'robots.txt'),
  `User-agent: *
Allow: /
Disallow: /api/
Sitemap: ${SITE}/sitemap.xml
`,
);
console.log(`build-seo: ${all.length} passage pages, sitemap with ${urls.length} addresses (${SITE})`);
