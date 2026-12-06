// Builds the Writing Prediction (Task 2) page from scripts/writing-task2.json:
//  - content/prediction/writing/task2.html: the questions laid out like the PDF (Times bold
//    on a white sheet, the READING_CDI logo and watermark), with a button per question type.
//  - src/data/predictionWriting.js: only the types and counts, for the site's buttons
//    (the question text stays in the locked page).
// The page sits under prediction/, so the server locks it like the other predictions.
// Run after editing the questions: node scripts/make-writing-prediction.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const data = JSON.parse(readFileSync(join('scripts', 'writing-task2.json'), 'utf8'));
const logo = `data:image/webp;base64,${readFileSync(join('scripts', 'readingcdi-logo.webp')).toString('base64')}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const types = data.types.map((t) => ({ ...t, count: data.questions.filter((q) => q.type === t.id).length }));
for (const q of data.questions) if (!types.some((t) => t.id === q.type)) throw new Error(`Question ${q.no}: unknown type ${q.type}`);

const chip = (id, label, count) =>
  `<a class="chip" href="#${id}" data-type="${id}">${esc(label)} <span>${count}</span></a>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(data.title)} – Writing Task 2 | READING_CDI</title>
<style>
:root{--ink:#000;--navy:#12284a;--red:#c8102e;--viewer:#e8eaed}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--viewer);color:var(--ink);-webkit-user-select:none;user-select:none}
/* The bar above the page: back, one button per question type, the PDF. */
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;background:rgba(232,234,237,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid rgba(0,0,0,.08);font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif}
.bar a{text-decoration:none}
.back,.pdf{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 14px;border-radius:999px;color:#fff;background:var(--navy)}
.back:hover,.pdf:hover{background:#1b3a66}
.types{display:flex;flex-wrap:wrap;gap:6px;flex:1 1 auto;justify-content:center}
.chip{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 12px 0 14px;border-radius:999px;color:var(--navy);background:#fff;box-shadow:inset 0 0 0 1px rgba(18,40,74,.14)}
.chip span{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#eef2f8;font-size:12px}
.chip:hover{box-shadow:inset 0 0 0 1.5px var(--navy)}
.chip.is-on{color:#fff;background:var(--navy);box-shadow:none}
.chip.is-on span{background:var(--red);color:#fff}
/* The page itself, as in the PDF: US Letter, 1in margins, Times New Roman bold. */
.sheet{position:relative;width:min(816px,100% - 24px);margin:24px auto 48px;padding:96px 96px 88px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.18),0 10px 30px -12px rgba(0,0,0,.25);overflow:hidden;font-family:"Times New Roman",Times,"Liberation Serif",serif;font-weight:700}
.logo{position:absolute;top:13px;right:35px;width:96px;height:auto;pointer-events:none}
.mark{position:absolute;left:50%;top:50%;width:78%;max-width:560px;transform:translate(-50%,-50%) rotate(-32deg);opacity:.07;pointer-events:none}
h1{position:relative;margin:0 0 14px;text-align:center;font-size:32px;line-height:1.15;font-weight:700}
p{position:relative;margin:0 0 14px;font-size:18.67px;line-height:1.36;text-align:justify;hyphens:none}
.q[hidden]{display:none}
.q b{font-weight:700}
.ask{display:block;margin-top:14px}
.empty{font-family:system-ui,sans-serif;font-weight:500;color:#5e6168;text-align:center}
@media (max-width:720px){
  .bar{padding:8px 10px}
  .types{order:3;flex-basis:100%;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
  .types::-webkit-scrollbar{display:none}
  .chip{flex:none}
  .pdf{margin-left:auto}
  .sheet{width:calc(100% - 16px);margin:12px auto 32px;padding:64px 20px 40px}
  .logo{top:12px;right:16px;width:76px}
  h1{font-size:25px}
  p{font-size:17px;text-align:left}
}
@media print{body{display:none}}
</style>
</head>
<body oncontextmenu="return false">
<header class="bar">
  <a class="back" href="../../#/prediction/writing"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Prediction</a>
  <nav class="types" aria-label="Question type">
    ${chip('all', 'All', data.questions.length)}
    ${types.map((t) => chip(t.id, t.label, t.count)).join('\n    ')}
  </nav>
  <a class="pdf" href="${esc(data.pdf)}" download><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>PDF</a>
</header>
<main class="sheet">
  <img class="mark" src="${logo}" alt="" draggable="false">
  <img class="logo" src="${logo}" alt="READING_CDI" draggable="false">
  <h1>${esc(data.title)}</h1>
  <p>${esc(data.note)}</p>
${data.questions
  .map(
    (q) =>
      `  <p class="q" data-type="${q.type}">${q.no}. ${esc(q.text)}${q.ask ? `<span class="ask">${esc(q.ask)}</span>` : ''}</p>`,
  )
  .join('\n')}
</main>
<script>
// A question type opens from the address (#opinion), so the site's buttons link straight to it.
(function(){
  var chips=[].slice.call(document.querySelectorAll('.chip'));
  var qs=[].slice.call(document.querySelectorAll('.q'));
  function show(){
    var t=(location.hash||'#all').slice(1);
    if(!chips.some(function(c){return c.dataset.type===t;}))t='all';
    chips.forEach(function(c){var on=c.dataset.type===t;c.classList.toggle('is-on',on);if(on)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current');});
    qs.forEach(function(q){q.hidden=t!=='all'&&q.dataset.type!==t;});
    var on=document.querySelector('.chip.is-on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'center'});
  }
  addEventListener('hashchange',function(){show();scrollTo(0,0);});
  show();
})();
// Deterrents only, like the other pages: no copying, saving or printing the text here.
['copy','cut','dragstart'].forEach(function(ev){document.addEventListener(ev,function(e){e.preventDefault();});});
document.addEventListener('keydown',function(e){var k=(e.key||'').toLowerCase();if((e.ctrlKey||e.metaKey)&&['c','x','s','p','u','a'].indexOf(k)>-1)e.preventDefault();});
</script>
</body>
</html>
`;
writeFileSync(join('content', 'prediction', 'writing', 'task2.html'), html);

const js = `// Generated by scripts/make-writing-prediction.mjs — do not edit by hand.
// December Prediction, Writing Task 2: the question types and how many questions each has.
// The questions themselves are in content/prediction/writing/task2.html (locked like the other predictions).
export const predictionWriting = ${JSON.stringify(
  { title: data.title, week: data.week, total: data.questions.length, page: 'prediction/writing/task2.html', pdf: `prediction/writing/${data.pdf}`, types },
  null,
  2,
)};
`;
writeFileSync(join('src', 'data', 'predictionWriting.js'), js);
console.log(`Wrote the Writing Task 2 page: ${data.questions.length} questions, ${types.length} types.`);
