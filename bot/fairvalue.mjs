// Test: Fair-Value-Bänder (Mean Reversion). Fair Value = gleitender Durchschnitt, Bänder = ± k × Standardabweichung.
// Kauf, wenn der Schlusskurs unter das untere Band fällt; Verkauf (Ausstieg), wenn er wieder den Fair Value erreicht.
// Optional Short über dem oberen Band. Stopp 2 ATR, max. 60 Kerzen. Gebühren 0.1 % pro Seite. Keine Optimierung auf Testdaten.
import fs from 'fs';
const LOG = []; const log = m => { LOG.push(m); console.log(m) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const COINS = ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
async function kl(sym, iv, pages) { let out = [], end = null; for (let p = 0; p < pages; p++) { let rows = null;
  for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + '/api/v3/klines?symbol=' + sym + '&interval=' + iv + '&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) continue; rows = await r.json(); break } catch (e) {} }
  if (!rows || !rows.length) break; out = rows.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] })).concat(out); end = +rows[0][0] - 1; if (rows.length < 1000) break; await sleep(40) } return out }
const FEE = .001;
function run(B, P) { const n = B.length, c = B.map(b => b.c), tr = []; let pos = null, s = 0, s2 = 0, atr = null;
  for (let i = 1; i < n; i++) { const b = B[i]; const t = Math.max(b.h - b.l, Math.abs(b.h - c[i - 1]), Math.abs(b.l - c[i - 1])); atr = atr == null ? t : (atr * 13 + t) / 14;
    s += c[i]; s2 += c[i] * c[i]; if (i >= P.n) { s -= c[i - P.n]; s2 -= c[i - P.n] ** 2 } if (i < P.n + 20) continue;
    const m = s / P.n, sd = Math.sqrt(Math.max(0, s2 / P.n - m * m)), lo = m - P.k * sd, hi = m + P.k * sd;
    if (pos) { const held = i - pos.i; let x = null, why = '';
      if (pos.d > 0 && b.l <= pos.sl) { x = Math.min(b.o, pos.sl); why = 'Stopp' } else if (pos.d < 0 && b.h >= pos.sl) { x = Math.max(b.o, pos.sl); why = 'Stopp' }
      else if (pos.d > 0 && b.c >= (P.exit === 'band' ? hi : m)) { x = b.c; why = 'Ziel' } else if (pos.d < 0 && b.c <= (P.exit === 'band' ? lo : m)) { x = b.c; why = 'Ziel' } else if (held >= 60) { x = b.c; why = 'Zeit' }
      if (x != null) { const R = (pos.d * (x - pos.e) - 2 * FEE * pos.e) / pos.risk; tr.push({ t: b.t, R }); pos = null } }
    if (!pos) { let d = 0; if (b.c < lo && c[i - 1] >= (m - P.k * sd)) d = 1; else if (P.short && b.c > hi) d = -1;
      if (P.trend && d > 0) { /* nur kaufen, wenn langfristiger Trend aufwärts */ let s200 = 0; if (i >= 200) { for (let k = i - 199; k <= i; k++) s200 += c[k]; if (b.c < s200 / 200) d = 0 } else d = 0 }
      if (d) pos = { d, e: b.c, i, risk: 2 * atr, sl: b.c - d * 2 * atr } } }
  return tr }
const V = [['Bollinger 20/2, Ausstieg am Fair Value', { n: 20, k: 2 }], ['Bollinger 20/2, Ausstieg am oberen Band', { n: 20, k: 2, exit: 'band' }], ['50/2, Ausstieg am Fair Value', { n: 50, k: 2 }], ['20/2 + Short über Band', { n: 20, k: 2, short: true }], ['20/2 nur im Aufwärtstrend (MA200)', { n: 20, k: 2, trend: true }], ['20/2.5, Ausstieg am Fair Value', { n: 20, k: 2.5 }]];
for (const [iv, pg] of [['1d', 4], ['4h', 12]]) { const data = []; for (const s of COINS) { const B = await kl(s, iv, pg); if (B.length > 400) data.push(B) }
  log('\n=== ' + iv + ' · ' + data.length + ' Coins ==='); for (const [name, P] of V) { const byY = {}; let n = 0, R = 0, w = 0;
    for (const B of data) for (const t of run(B, P)) { const y = new Date(t.t).getUTCFullYear(); (byY[y] = byY[y] || [0, 0])[0]++; byY[y][1] += t.R; n++; R += t.R; if (t.R > 0) w++ }
    log(name.padEnd(42) + ' Trades ' + String(n).padStart(5) + ' · Treffer ' + (n ? (w / n * 100).toFixed(1) : '-') + ' % · Ø ' + (n ? (R / n).toFixed(3) : '-') + ' R · Jahre im Plus ' + Object.values(byY).filter(v => v[1] > 0).length + '/' + Object.keys(byY).length + ' · ' + Object.entries(byY).map(([y, v]) => y + ':' + (v[1] >= 0 ? '+' : '') + v[1].toFixed(0)).join(' ')) } }
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/fv.txt', LOG.join('\n'));
