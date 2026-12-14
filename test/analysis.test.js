const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze, observe } = require('../qd');
const flat = n => Array.from({length:n}, (_, i) =>
  [new Date(Date.UTC(2026, 0, i+1)).toISOString().slice(0,10), 100, 100, 100, 100, 0]);

test('constant prices do not produce a trend, a volume node or a stack', () => {
  const a = analyze(flat(40));
  assert.equal(a.volNode, null);
  assert.equal(a.swings.length, 0);
  const text = observe(a);
  assert.match(text, /at, flat/);
  assert.match(text, /Stack flat/);
  assert.doesNotMatch(text, /bullish|bearish|falling|rising|tested/);
});

test('a sweep requires twenty prior bars, excluding today', () => {
  const b = flat(21);
  b.forEach(r=>r.splice(2,2,101,99));
  b[20].splice(2, 2, 102, 98);
  const sweeps = bars => analyze(bars).events.filter(x=>x.k.startsWith('20D')).map(x=>x.k);
  assert.deepEqual(sweeps(b.slice(1)), []);
  assert.deepEqual(sweeps(b), ['20D low', '20D high']);
});

test('weekly EMA uses the previous completed week throughout this week', () => {
  const a = analyze([['2025-12-26',90,95,89,90],['2025-12-29',99,102,98,99],
    ['2026-01-02',108,111,101,108],['2026-01-05',103,104,101,103]]);
  assert.deepEqual(a.ema['8W'], [90,92,94,96]);
  assert.deepEqual(a.levels, {PDH:111,PDL:101,PWH:111,PWL:98,PMH:102,PML:89});
});

test('a partial fill trims a gap, a full fill removes it', () => {
  const b = [['01-02',10,11,9,10],['01-05',10,16,10,15],['01-06',16,17,15,16],
    ['01-07',16,16,13,15],['01-08',15,16,11,12]];
  assert.deepEqual(analyze(b.slice(0,4),2026).gapsBelow, [{lo:11,hi:13,i:1,up:true}]);
  assert.deepEqual(analyze(b,2026).gapsBelow, []);
});

test('reject invalid daily inputs with row context', () => {
  assert.throws(()=>analyze([]), /at least one/);
  for (const row of [['2026-02-29',1,1,1,1],['2026-01-02',1,1,1,null],
    ['2026-01-02',1,0,1,1],['2026-01-02',1,1,1,1,-1], ...flat(1)]) {
    assert.throws(()=>analyze([...flat(1),row]), /bar 2/);
  }
});

test('a down-only sample reports zero up volume, and flat trades stay neutral', () => {
  const b = flat(21);
  b.forEach(r=>r[5]=1);
  b[20].splice(1,4,100,100,90,90);
  const a = analyze(b);
  assert.equal(a.udVol, 0);
  assert.match(observe(a),/U\/D 20d 0.00/);
  assert.equal(analyze([['2026-01-02',100,100,100,100,1]]).volNode,100);
});
