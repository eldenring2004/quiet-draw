const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {spawnSync} = require('node:child_process');
const path = require('node:path');
const QD = require('../qd');
const sample = require('../examples/demo.json');
function run(args, input) {
  return spawnSync(process.execPath, ['read.js', ...args], {
    cwd: path.join(__dirname,'..'), encoding:'utf8', input:JSON.stringify(input)
  });
}

test('demo, CLI and library use the same data and report', () => {
  const html = readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const embedded = html.match(/<script type="application\/json" id="sample">([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(embedded), sample);
  const cli = run(['DEMO','examples/demo.json']);
  assert.equal(cli.status, 0, cli.stderr);
  assert.equal(cli.stdout.trim(), QD.observe(QD.analyze(sample),'DEMO'));
});

test('a close at the previous high is different from a close below it', () => {
  const b = structuredClone(sample);
  const high = Math.max(...b.slice(-21,-1).map(r=>r[2]));
  assert.equal(high, 82.8);
  for (const close of [82.7,82.8,82.9]) {
    b.at(-1)[4] = close;
    assert.equal(QD.observe(QD.analyze(b)).includes('20D high swept'), close < high);
  }
});

test('read reordered moomoo columns from stdin and emit one JSON record', () => {
  const data = {columns:['time_key','volume','close','high','open','low'],
    rows:[['2026-01-02 00:00:00',1500000,'99','102','100','98']]};
  const cli = run(['--json','DEMO','-'], {data});
  assert.equal(cli.status, 0, cli.stderr);
  const result = JSON.parse(cli.stdout);
  assert.equal(result.px,99);
  assert.deepEqual(result.V,[1.5]);
  assert.equal(result.name,'DEMO');
  assert.equal(result.D[0],'2026-01-02');
});

test('CLI reports missing columns and unmatched arguments on stderr', () => {
  const missing = run(['DEMO','-'], {columns:['time_key'],rows:[]});
  assert.equal(missing.status,1);
  assert.match(missing.stderr,/Missing columns: open, high, low, close/);
  assert.equal(missing.stdout,'');
  assert.match(run(['DEMO']).stderr,/Usage/);
});
