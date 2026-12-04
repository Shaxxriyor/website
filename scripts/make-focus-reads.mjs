// Builds the read-only Focus Reading pages (passage text, no questions) from
// scripts/focus-texts.json into content/practice/reading/focus-<slug>.html.
// They sit with the Reading Practice tests, so the server locks them the same way:
// only students the teacher has opened Reading Practice for (and the teacher) can read them.
// Run after editing the texts: node scripts/make-focus-reads.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const texts = JSON.parse(readFileSync(join('scripts', 'focus-texts.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Paragraph text may carry <i> for titles; nothing else is let through.
const para = (s) => esc(s).replace(/&lt;(\/?)i&gt;/g, '<$1i>');

for (const t of texts) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(t.title)} – Focus Reading | READING_CDI</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;700;800&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<style>
:root{--ink:#0e0f0c;--muted:#5e6168;--line:rgba(14,15,12,.1);--red:#c8102e;--pink:#ff8f9b;--blue:#cfe5ff;--navy:#12284a;--page:#f5f7fb}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--page);color:var(--ink);font:500 16px/1.5 Urbanist,system-ui,sans-serif;-webkit-user-select:none;user-select:none}
.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:rgba(245,247,251,.9);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.back{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px 0 10px;border-radius:999px;background:var(--navy);color:#fff;text-decoration:none;font-weight:700;font-size:14px}
.back:hover{background:#1b3a66}
.tag{font:600 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--red)}
main{max-width:720px;margin:0 auto;padding:28px 18px 80px}
.kicker{display:inline-block;padding:4px 11px;border-radius:999px;background:var(--blue);color:var(--navy);font-size:13px;font-weight:700}
h1{margin:14px 0 6px;font-size:clamp(30px,6vw,44px);line-height:1.05;letter-spacing:-.03em;font-weight:800}
.sub{margin:0 0 20px;color:var(--muted);font-style:italic;font-size:16px}
figure{margin:0 0 26px;border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 18px 36px -24px rgba(18,40,74,.45)}
figure img{display:block;width:100%;height:auto;pointer-events:none}
article{background:#fff;border-radius:20px;padding:clamp(18px,4vw,34px);box-shadow:0 1px 0 rgba(14,15,12,.04)}
article p{margin:0 0 1.1em;font:400 clamp(17px,2.3vw,19px)/1.75 "Source Serif 4",Georgia,serif;text-align:justify;hyphens:auto}
article p:last-child{margin-bottom:0}
.letter{font:800 1em/1 Urbanist,sans-serif;margin-right:.45em;color:var(--red)}
.note{margin:18px 0 0;padding:14px 16px;border-radius:14px;background:#fff4f5;border:1px solid #ffd5da;color:var(--navy);font-size:15px}
.note b{color:var(--red)}
@media print{body{display:none}}
</style>
</head>
<body oncontextmenu="return false">
<header class="top">
  <a class="back" href="../../#/focus-reading"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Focus Reading</a>
  <span class="tag">Read only</span>
</header>
<main>
  <span class="kicker">Reading Passage ${t.passage}</span>
  <h1>${esc(t.title)}</h1>
  ${t.sub ? `<p class="sub">${esc(t.sub)}</p>` : ''}
  <figure><img src="../../focus/${esc(t.image)}.webp" alt="" draggable="false"></figure>
  <article>
${t.paragraphs.map(([l, p]) => `    <p>${l ? `<span class="letter">${esc(l)}</span>` : ''}${para(p)}</p>`).join('\n')}
  </article>
  ${t.complete ? '' : '<p class="note"><b>This is the part of the passage we have so far.</b> The rest of the text and the full CDI test with questions will be added here soon.</p>'}
</main>
<script>
// Deterrents only, like the test pages: no copying, dragging, saving or printing the text.
['copy','cut','dragstart'].forEach(function(ev){document.addEventListener(ev,function(e){e.preventDefault();});});
document.addEventListener('keydown',function(e){var k=(e.key||'').toLowerCase();if((e.ctrlKey||e.metaKey)&&['c','x','s','p','u','a'].indexOf(k)>-1)e.preventDefault();});
</script>
</body>
</html>
`;
  writeFileSync(join('content', 'practice', 'reading', `focus-${t.slug}.html`), html);
}
console.log(`Wrote ${texts.length} Focus Reading page(s).`);
