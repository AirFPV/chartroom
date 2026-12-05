// Test: Momentum-Rotation. Jede Woche: die N Coins mit der besten Rendite der letzten L Tage halten (gleich gewichtet),
// nur wenn Bitcoin über seinem 200-Tage-Schnitt liegt, sonst Bargeld. Gebühren 0.1 % auf jeden Umschichtungs-Betrag.
// Achtung Überlebens-Fehler: die Liste enthält nur Coins, die es heute noch gibt (tote Coins fehlen) → Ergebnis eher zu gut.
import fs from 'fs';
const LOG = []; const log = m => { LOG.push(m); console.log(m) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const COINS = ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
async function kl(sym) { let out = [], end = null; for (let p = 0; p < 4; p++) { let rows = null;
  for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + '/api/v3/klines?symbol=' + sym + '&interval=1d&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) continue; rows = await r.json(); break } catch (e) {} }
  if (!rows || !rows.length) break; out = rows.map(x => ({ t: +x[0], c: +x[4] })).concat(out); end = +rows[0][0] - 1; if (rows.length < 1000) break; await sleep(40) } return out }
const P = {}; for (const s of COINS) { const B = await kl(s); P[s] = new Map(B.map(b => [b.t, b.c])) }
const days = [...P.BTCUSDT.keys()].sort((a, b) => a - b);
const px = (s, t) => P[s].get(t);
const FEE = .001;
function sim({ L, N, filter, hold, btcOnly }) { // hold: Tage zwischen Umschichtungen
  let eq = 1, w = {}, curve = [], pk = 1, dd = 0; const byY = {};
  for (let k = 200; k < days.length; k++) { const t = days[k], t0 = days[k - 1];
    // Tagesrendite der Positionen
    let r = 0; for (const s in w) { const a = px(s, t0), b = px(s, t); if (a && b) r += w[s] * (b / a - 1) }
    eq *= 1 + r; for (const s in w) { const a = px(s, t0), b = px(s, t); if (a && b) w[s] *= (b / a) / (1 + r) }
    const y = new Date(t).getUTCFullYear(); byY[y] = byY[y] || { s: eq / (1 + r) }; byY[y].e = eq;
    pk = Math.max(pk, eq); dd = Math.max(dd, 1 - eq / pk);
    if ((k - 200) % hold !== 0) continue;
    // neue Ziel-Gewichte
    let tgt = {};
    let btcOk = true; if (filter) { let s = 0; for (let j = k - 199; j <= k; j++) s += px('BTCUSDT', days[j]); btcOk = px('BTCUSDT', t) > s / 200 }
    if (btcOk && btcOnly) tgt = { BTCUSDT: 1 };
    else if (btcOk) { const sc = []; for (const s of COINS) { const a = px(s, days[k - L]), b = px(s, t); if (a && b && P[s].has(days[k - 60])) sc.push([s, b / a - 1]) }
      sc.sort((a, b) => b[1] - a[1]); const top = sc.slice(0, N).filter(x => x[1] > 0); for (const [s] of top) tgt[s] = 1 / N }
    let turn = 0; const all = new Set([...Object.keys(w), ...Object.keys(tgt)]); for (const s of all) turn += Math.abs((tgt[s] || 0) - (w[s] || 0));
    eq *= 1 - turn * FEE; w = tgt }
  const yrs = (days[days.length - 1] - days[200]) / 864e5 / 365, cagr = Math.pow(eq, 1 / yrs) - 1;
  return { cagr, dd, eq, byY: Object.fromEntries(Object.entries(byY).map(([y, v]) => [y, v.e / v.s - 1])) } }
const fmt = (n, r) => n.padEnd(44) + ' Ø/Jahr ' + (r.cagr * 100).toFixed(1).padStart(6) + ' % · grösster Rückgang −' + (r.dd * 100).toFixed(0) + ' % · ' + Object.entries(r.byY).map(([y, v]) => y.slice(2) + ':' + (v >= 0 ? '+' : '') + (v * 100).toFixed(0)).join(' ');
log('Zeitraum ' + new Date(days[200]).toISOString().slice(0, 10) + ' bis ' + new Date(days[days.length - 1]).toISOString().slice(0, 10) + ', Gebühren 0.1 %');
log(fmt('Vergleich: Bitcoin nur halten', sim({ L: 1, N: 1, filter: false, hold: 1e9 }).cagr != null ? (() => { let eq = px('BTCUSDT', days[days.length - 1]) / px('BTCUSDT', days[200]); const yrs = (days[days.length - 1] - days[200]) / 864e5 / 365; let pk = 0, dd = 0; const byY = {}; for (let k = 200; k < days.length; k++) { const v = px('BTCUSDT', days[k]); pk = Math.max(pk, v); dd = Math.max(dd, 1 - v / pk); const y = new Date(days[k]).getUTCFullYear(); byY[y] = byY[y] || { s: px('BTCUSDT', days[k - 1]) }; byY[y].e = v } return { cagr: Math.pow(eq, 1 / yrs) - 1, dd, byY: Object.fromEntries(Object.entries(byY).map(([y, v]) => [y, v.e / v.s - 1])) } })() : null));
log(fmt('Vergleich: Bitcoin halten nur über MA200', sim({ L: 1, N: 1, filter: true, hold: 1, btcOnly: true })));
for (const L of [14, 28, 56]) for (const N of [3, 5, 10]) for (const filter of [true, false]) log(fmt('Rotation ' + L + ' T., Top ' + N + (filter ? ', BTC-Filter' : ', ohne Filter'), sim({ L, N, filter, hold: 7 })));
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/rot.txt', LOG.join('\n'));
