# quiet-draw

[![Tests](https://github.com/eldenring2004/quiet-draw/actions/workflows/test.yml/badge.svg)](https://github.com/eldenring2004/quiet-draw/actions/workflows/test.yml)
[Interactive demo](https://eldenring2004.github.io/quiet-draw/) · [Sample data](examples/demo.json) · [Release notes](https://github.com/eldenring2004/quiet-draw/releases)

Turn the same daily prices into a chart for a reader, a short text report for an assistant, and JSON for a script. All three use the same JavaScript calculations. You can check a claim against the input bars without asking a model to read pixels.

**[Try the closing-price slider](https://eldenring2004.github.io/quiet-draw/)**. In this synthetic example, the price reached $86 after a 20-day high of $82.80. Move the close to $82.70. The last candle changes and the report flags a return below the prior high. Move it back to exactly $82.80 and the flag disappears.

[![A chart with the close at 82.70 next to the matching text report highlighting the 20-day high reversal](examples/preview.png)](https://eldenring2004.github.io/quiet-draw/)

## Run locally

Clone the repo and open `index.html` in a browser, even offline. For a terminal or coding agent, use Node.js 22 or later. No install step, account or model API key is needed.

```sh
node read.js DEMO examples/demo.json
node read.js --json DEMO - < examples/demo.json
node --test
```

`--json` emits one record per symbol with the name and all fields from `QD.analyze`. For multiple symbols, pass more `NAME file` pairs. A dash reads standard input. Errors go to stderr and set a nonzero exit code.

Use an array of `[date, open, high, low, close, volumeInMillions]` in ascending date order. Prices must be positive numbers. Omit the last field if volume is unknown. Prefer `YYYY-MM-DD`. For a single year, `MM-DD` uses the current year unless you supply `YEAR` in the CLI or pass a year to `analyze`. The CLI also accepts a moomoo history table with `columns` and `rows`, optionally nested under `data`. It uses `time_key`, `open`, `high`, `low`, `close` and optional `volume` in shares.

## Embed in a page or widget

```html
<div id="price"></div>
<pre id="report"></pre>
<script src="https://cdn.jsdelivr.net/gh/eldenring2004/quiet-draw@v2.0.0/qd.js"></script>
<script>
  const bars = [
    ["2026-04-08", 79, 81, 78, 80, 1.2],
    ["2026-04-09", 80, 82.8, 79, 82, 1.7],
    ["2026-04-10", 82, 86, 76, 82.7, 3.1]
  ];
  QD.draw("price", { type: "ta", title: "DEMO", bars, levels: ["PDH"] });
  document.getElementById("report").textContent = QD.observe(QD.analyze(bars), "DEMO");
</script>
```

Use a local copy of `qd.js` for offline work. Only `candles` and `session` load [TradingView Lightweight Charts 4.2.0](https://github.com/tradingview/lightweight-charts/tree/v4.2.0) on demand from jsDelivr. The remaining charts use SVG or HTML. The library takes data you supply and does not fetch quotes.

## How to interpret the report

- Daily EMAs start at the first close. The 8-week EMA uses the previous week's value and the latest close for the current week. Include enough history for the periods of interest. Week and month levels cover only the bars supplied.
- A 20-day high reversal requires 20 previous bars, a high strictly above their maximum, and a close strictly below it. The low rule is symmetric. Swing highs and lows need three bars on each side. A fresh extreme is provisional.
- The volume node estimates activity by spreading each day's volume evenly across its overlapping price bins. Missing volume contributes zero. The 20-day up/down ratio excludes unchanged closes. A dash means the value is unavailable.

## Chart reference

`QD.draw(target, spec)` accepts a DOM element or ID and a single spec or list. Each spec supports `title`, `sub` and `foot`. The two TradingView charts also accept height `h`.

| type | data |
|---|---|
| `candles` | `bars:[["MM-DD",o,h,l,c,volM]]`, `year`, `ma:[20]`, `lines:[{p}]` (strike lines, dashed blue), `marks:[{d,t,up,c}]` |
| `session` | `segs:[["YYYY-MM-DD HH:MM" ET, count]]`, `step` (min, 5), `series:[{n,base,v:[...],c,w}]`, `ref`, `marks:[{s,i,t,up,dot,c}]`, `pct` |
| `moves` | `rows:[[label, v, v2]]` (v2 = the dot), `band`, `notes:[line, ...]` |
| `oi` | `rows:[[strike, callOI, putOI]]`, `price`, `priceLabel`, `notes:[{k,side,t}]`, `cap`, `overNote` |
| `scatter` | `pts:[[name,x,y,bold]]`, `diag`, `above`, `below`, `xl`, `yl`, `lo`, `hi` |
| `curves` | `series:[{n,c,w,pts:[[x,y]]}]`, `logx`, `xticks:[[x,label]]`, `vlines:[{x,t}]`, `notes:[{x,y,t,c,dot}]` |
| `payoff` | `spreads:[{n,type:'c'|'p',k1,k2,v1,v2,cost,f,o,fl,ol,days,iv,lo,hi,ttl,sb}]` (interactive: tabs and a days-left slider) |
| `calendar` | `rows:[{d,s,ev,me,hot}]`; in `ev`, `**bold**`, `_muted_`, `[blue]` |
| `rank` | `groups:[[group,[[name,v,bold]]]]` |
| `nums` | `items:[{v,l,c}]` (`c` = clay, olive, sky, ink or a hex) |
| `ta` | the picture for one name: candles and volume plus only what the point needs. `bars:[["MM-DD",o,h,l,c,volM]]` (90+), `year`, `show` (55), `invert` (flip for a short), `ema:[21]` (which lines: 5, 10, 21, 50, '8W'), `gaps:'above'|'below'|true`, `levels:['PWH',...]`, `zones:[{lo,hi,t,c}]`, `lines:[{p,t}]`, `marks:[{d,t,up}]`, `structure`, `reads`; `full:true` draws everything (for checking, not for the reader). |
| `rs` | relative strength: `dates`, `bench:{n,c}`, `series:[{n,c,cl}]`; each line is the name against the benchmark since the first date |

## Maintenance and license

This library grew out of chart widgets for Claude. The same report can be generated from a shell or checked in an automated test. [eldenring2004](https://github.com/eldenring2004) maintains the calculations, chart code, command-line interface and releases.

Existing widgets pinned to `@v1` keep the original rendering. For v2, use numeric daily prices, full dates across years, and a positive reference price for percentage sessions. Missing intraday quotes now keep their time slot without contributing a price. See the [tests](test) for the edge cases behind these changes.

For an issue, include the smallest synthetic input that reproduces the result, the version, what you expected and what happened. Please remove account information. For a calculation change, add a regression test and run `node --test`.

quiet-draw is [MIT licensed](LICENSE). TradingView Lightweight Charts™ is separately [Apache-2.0 licensed](https://github.com/tradingview/lightweight-charts/blob/v4.2.0/LICENSE). Copyright (с) 2023 [TradingView, Inc.](https://www.tradingview.com/)
