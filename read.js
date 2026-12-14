#!/usr/bin/env node
const fs = require('node:fs');
const QD = require('./qd.js');

function bars(input) {
  const d = input?.data ?? input;
  if (!Array.isArray(d?.columns) || !Array.isArray(d.rows)) return d;
  const columns = ['time_key', 'open', 'high', 'low', 'close', 'volume'];
  const idx = columns.map(k => d.columns.indexOf(k));
  const missing = columns.slice(0, 5).filter((_, i) => idx[i] === -1);
  if (missing.length) throw new Error('Missing columns: ' + missing.join(', '));
  const number = v => typeof v === 'string' && v.trim() ? Number(v) : v;
  return d.rows.map(r => {
    const [date, o, h, l, c, vol] = idx.map(i => r[i]);
    return [String(date).slice(0, 10), ...[o,h,l,c].map(number),
      vol == null ? 0 : typeof number(vol) === 'number' ? number(vol) / 1e6 : NaN];
  });
}

const args = process.argv.slice(2);
const json = args[0] === '--json';
if (json) args.shift();
const usage = 'Usage: node read.js [--json] NAME bars.json [NAME file ...] (use - for stdin)';
try {
  if (!args.length || args.length % 2) throw new Error(usage);
  for (let i = 0; i < args.length; i += 2) {
    const [name, file] = args.slice(i, i + 2);
    const input = JSON.parse(fs.readFileSync(file === '-' ? 0 : file, 'utf8'));
    const data = QD.analyze(bars(input), process.env.YEAR || undefined);
    console.log(json ? JSON.stringify({name, ...data}) : QD.observe(data, name) + '\n');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
