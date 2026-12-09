// Adds the progress tracker to every marathon and practice page (safe to run again).
// Run after adding new days: npm run add-tracker
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const TAG = '<script src="../../track.js" defer></script>';
let changed = 0;
const DIRS = [
  join('content', 'marathon', 'reading'),
  join('content', 'marathon', 'listening'),
  join('content', 'practice', 'reading'),
  join('content', 'practice', 'listening'),
  join('content', 'practice', 'wave'),
  join('content', 'prediction', 'listening'),
  join('content', 'prediction', 'reading'),
];
for (const dir of DIRS) {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.html'))) {
    const path = join(dir, file);
    const html = readFileSync(path, 'utf8');
    if (html.includes(TAG)) continue;
    const at = html.lastIndexOf('</body>');
    writeFileSync(path, at >= 0 ? html.slice(0, at) + TAG + '\n' + html.slice(at) : html + '\n' + TAG + '\n');
    changed++;
  }
}
console.log(`Tracker added to ${changed} page(s).`);
