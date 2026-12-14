const test = require('node:test');
const assert = require('node:assert/strict');
const QD = require('../qd');

// Capture what draw hands to the chart engine, without fetching it from a CDN.
function element() {
  return {style:{}, children:[], appendChild(el){this.children.push(el)},
    setAttribute(key,value){this[key] = String(value)}};
}
global.document = {head:element(), createElement:element, createElementNS:element,
  createTextNode:text=>({text})};
test('missing quotes keep their time slot without printing a 100% drop', async () => {
  const series = [];
  global.LightweightCharts = {createChart:()=>({
    addLineSeries:()=>({setData:data=>series.push(data)}),
    timeScale:()=>({fitContent(){}})
  })};
  const base = {type:'session',segs:[['2026-03-09 09:30',3]],
    series:[{n:'A',base:100,v:[100,null,102]}]};
  QD.draw(element(),[base,{...base,pct:false}]);
  await Promise.resolve();
  const t = Date.UTC(2026,2,9,8,30)/1000;
  assert.deepEqual(series, [[0,2],[100,102]].map(([a,b])=>
    [{time:t,value:a},{time:t+300},{time:t+600,value:b}]));
});

test('flat data produces finite SVG coordinates', () => {
  for (const spec of [
    {type:'ta',bars:[['2026-01-02',100,100,100,100]]},
    {type:'moves',rows:[['DEMO',0]]},
    {type:'curves',series:[{n:'A',pts:[[0,2],[1,2]]}]},
    {type:'scatter',pts:[['A',3,3]]}
  ]) {
    const root = element();
    QD.draw(root,spec);
    assert.doesNotMatch(JSON.stringify(root),/NaN|Infinity|Could not draw/,spec.type);
  }
});
