// Checks model answers follow "what | where | why || what | where | why".
//   node scripts/check-models.mjs [file ...]     (default: every file in data/models)
import fs from 'node:fs';
import path from 'node:path';

const dir = 'data/models';
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f));
const MIN = { what: 6, where: 8, why: 10 };
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
let problems = 0, answers = 0;
for (const file of files) {
  let id = '';
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('## ')) { id = line.slice(3); continue; }
    const m = line.match(/^([^:#]{1,40}):\s*(.+)$/);
    if (!id || !m) continue;
    const levels = m[2].split('||');
    if (levels.length !== 2) { console.log(`${id} / ${m[1]}: expected two levels separated by ||`); problems++; continue; }
    levels.forEach((lvl, i) => {
      answers++;
      const seg = lvl.split(' | ').map((t) => t.trim());
      const tag = `${id} / ${m[1]} (${i ? 'Higher' : 'N5'})`;
      if (seg.length !== 3) { console.log(`${tag}: has ${seg.length} parts, needs 3 (what | where | why)`); problems++; return; }
      ['what', 'where', 'why'].forEach((k, j) => {
        if (words(seg[j]) < MIN[k]) { console.log(`${tag}: "${k}" is only ${words(seg[j])} words`); problems++; }
        if (!/[.!?]$/.test(seg[j])) { console.log(`${tag}: "${k}" should end with a full stop`); problems++; }
      });
      if (words(lvl) > 85) { console.log(`${tag}: ${words(lvl)} words, too long for one mark`); problems++; }
    });
  }
}
console.log(`${answers} answers checked, ${problems} problem(s)`);
process.exit(problems ? 1 : 0);
