// Moves the exam engine that every Reading Practice page repeats inline (the same big
// <style> and <script> blocks) into content/practice/reading/_shared/<hash>.css|js, linked
// from each page. Pages built from different template versions simply point at different
// files. This keeps the content bundle under Vercel's function size limit.
// Safe to run again. Run after merge-practice / import-practice (and before add-tracker or after, either works).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join('content', 'practice', 'reading');
const sharedDir = join(dir, '_shared');
mkdirSync(sharedDir, { recursive: true });

// Inline <script> / <style> blocks without attributes, as in the import scripts.
const BLOCK = /<(script|style)>([\s\S]*?)<\/\1>/g;
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
// Shared files are served to everyone, so a block is shared only when many pages carry it
// and it holds no passage text or answers.
const MIN_PAGES = 10;
const isPrivate = (body) => /"answer"\s*:|"content"\s*:\s*"<div>/.test(body);

const files = readdirSync(dir).filter((f) => f.endsWith('.html'));
const pages = files.map((f) => ({ f, html: readFileSync(join(dir, f), 'utf8') }));
const count = new Map();
for (const p of pages) {
  for (const h of new Set([...p.html.matchAll(BLOCK)].filter((b) => b[2].length > 2000 && !isPrivate(b[2])).map((b) => hash(b[0])))) {
    count.set(h, (count.get(h) || 0) + 1);
  }
}
// A block that is already in _shared is linked however few new pages repeat it.
const shared = new Set([...count].filter(([h, n]) => n >= MIN_PAGES || ['js', 'css'].some((x) => existsSync(join(sharedDir, `${h}.${x}`)))).map(([h]) => h));

let saved = 0;
let changed = 0;
for (const p of pages) {
  const html = p.html.replace(BLOCK, (block, tag, body) => {
    const h = hash(block);
    if (!shared.has(h)) return block;
    const name = `${h}.${tag === 'script' ? 'js' : 'css'}`;
    const out = join(sharedDir, name);
    if (!existsSync(out)) writeFileSync(out, body);
    saved += block.length;
    return tag === 'script' ? `<script src="_shared/${name}"></script>` : `<link rel="stylesheet" href="_shared/${name}">`;
  });
  if (html !== p.html) {
    writeFileSync(join(dir, p.f), html);
    changed++;
  }
}
console.log(`${changed} page(s) changed; ${readdirSync(sharedDir).length} shared files; ${(saved / 1e6).toFixed(0)} MB of repeated code removed.`);
