// Runde 0 (Grundlage + Ertragsquellen). Keine Optimierung.
// 1) Abgleich Labor-Simulator mit den Engine-Ergebnissen (catchup:true) und Messung von Fehler F1 (catchup:false = korrigiert).
// 2) Ertragsquellen der korrigierten Basis (v2-Regeln, PIT, ohne Not-Aus): Long/Short, Marktphase, Liquidität, Coin-Gruppe,
//    Haltedauer/Ausstieg, grosse Gewinner, Verlustserien, verpasste Signale (virtuell nachgerechnet).
import fs from 'fs';
import { DATA, RF, IDX, FEE, U40, log, LOG, DEAD, iso, T0 } from './data.mjs';
import { simulate, metrics } from './sim.mjs';
const OUT = { round: 'r0', runs: {} }; const f = x => (x * 100).toFixed(1) + ' %';
const show = (k, r) => { OUT.runs[k] = { cfg: r.cfg, m: r.m, stat: { ...r.stat, missed: r.stat.missed.length }, eqM: r.eqs.filter((_, i) => i % 7 === 0) }; log(k.padEnd(26) + ' CAGR ' + f(r.m.cagr).padStart(7) + ' · DD ' + f(r.m.dd).padStart(6) + ' · Sharpe ' + r.m.sharpe.toFixed(2) + ' · Trades ' + r.m.trades + ' · Ø ' + r.m.expR.toFixed(3) + ' R · investiert ' + f(r.stat.inv) + ' · Ø brutto ' + f(r.stat.gross) + ' · Nachhol-Einstiege ' + r.stat.catchupOpens) };
log('== Abgleich mit Engine-Ergebnissen (Diagnose 6.12.: U40 +8.0 %/8.3 %, PIT A +6.3/17.0, B +10.3/22.5, C +11.1/17.9) ==');
const R = {};
for (const [k, c] of Object.entries({ 'U40-C-engine': { uni: 'U40', catchup: true }, 'PIT-A-engine': { halt: 'perm', catchup: true }, 'PIT-B-engine': { halt: 'mtm30', catchup: true }, 'PIT-C-engine': { catchup: true },
  'U40-C': { uni: 'U40' }, 'PIT-A': { halt: 'perm' }, 'PIT-B (r1-0-Regeln)': { halt: 'mtm30' }, 'PIT-C (ohne Not-Aus)': {} })) { R[k] = simulate(c); show(k, R[k]) }
// ---------- Ertragsquellen der korrigierten Basis ----------
const base = R['PIT-C (ohne Not-Aus)'], T = base.trades, Rof = t => t.risk ? t.eff / t.risk : 0;
const grp = (name, keyFn) => { const g = {}; for (const t of T) { const k = keyFn(t); const a = g[k] = g[k] || { n: 0, R: 0, w: 0, eff: 0, Rs: [] }; a.n++; const r = Rof(t); a.R += r; a.Rs.push(r); a.eff += t.eff; if (t.eff > 0) a.w++ }
  const o = {}; for (const [k, a] of Object.entries(g)) { const m = a.R / a.n, sd = Math.sqrt(a.Rs.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.n - 1)); o[k] = { n: a.n, sumR: +a.R.toFixed(1), meanR: +m.toFixed(3), lo: +(m - 1.96 * sd / Math.sqrt(a.n)).toFixed(3), hi: +(m + 1.96 * sd / Math.sqrt(a.n)).toFixed(3), hit: +(a.w / a.n).toFixed(2), effSum: +(a.eff * 100).toFixed(1) } }
  OUT.sources = OUT.sources || {}; OUT.sources[name] = o; log('\n' + name + ':'); for (const [k, x] of Object.entries(o).sort()) log('  ' + String(k).padEnd(22) + ' n ' + String(x.n).padStart(4) + ' · Ø ' + x.meanR.toFixed(3) + ' R [' + x.lo + '; ' + x.hi + '] · Summe ' + x.sumR + ' R · Treffer ' + Math.round(x.hit * 100) + ' %') };
log('\n== Ertragsquellen: Basis PIT ohne Not-Aus, korrigiert (' + T.length + ' Trades) ==');
grp('Richtung', t => t.side > 0 ? 'Long' : 'Short');
grp('Richtung × BTC-Phase (BTC über MA200 beim Signal)', t => (t.side > 0 ? 'Long' : 'Short') + ' / BTC ' + (t.reg == null ? '?' : t.reg ? 'über' : 'unter'));
grp('Liquidität (Rang in der Monatsauswahl)', t => t.rank < 0 ? 'ausserhalb' : t.rank < 10 ? 'Rang 1–10' : t.rank < 20 ? 'Rang 11–20' : 'Rang 21–40');
grp('Coin-Gruppe', t => (U40.includes(t.sym) ? 'Entwicklungs-Coin (U40)' : 'andere') + (DEAD.has(t.sym) ? ', später delistet' : ''));
grp('Ausstieg', t => t.why);
grp('Haltedauer', t => t.held <= 3 ? '1–3 Tage' : t.held <= 10 ? '4–10 Tage' : t.held <= 30 ? '11–30 Tage' : t.held < 60 ? '31–59 Tage' : '60 Tage (Zeit)');
grp('Jahr', t => new Date(t.t1).getUTCFullYear());
{ const Rs = T.map(Rof).sort((a, b) => b - a), tot = Rs.reduce((a, b) => a + b, 0); const top = k => Rs.slice(k).reduce((a, b) => a + b, 0);
  OUT.winners = { total: tot, without: Object.fromEntries([1, 5, 10, 20, 40].map(k => [k, top(k)])), top1pct: Rs.slice(0, Math.ceil(Rs.length / 100)).reduce((a, b) => a + b, 0) / tot, top5pct: Rs.slice(0, Math.ceil(Rs.length / 20)).reduce((a, b) => a + b, 0) / tot };
  log('\nGrosse Gewinner: Summe ' + tot.toFixed(1) + ' R · ohne beste 10: ' + top(10).toFixed(1) + ' · ohne beste 20: ' + top(20).toFixed(1) + ' · ohne beste 40: ' + top(40).toFixed(1) + ' · beste 1 % der Trades = ' + f(OUT.winners.top1pct) + ' der Summe, beste 5 % = ' + f(OUT.winners.top5pct));
  const S = T.slice().sort((a, b) => a.t1 - b.t1); let cur = 0, mx = 0, run = 0, mxR = 0, pk = 0, cum = 0; for (const t of S) { const r = Rof(t); if (r < 0) { cur++; mx = Math.max(mx, cur) } else cur = 0; cum += r; pk = Math.max(pk, cum); mxR = Math.max(mxR, pk - cum) }
  OUT.streaks = { maxLosers: mx, maxRDrawdown: mxR }; log('Verlustserien: längste Serie ' + mx + ' Verlusttrades in Folge · grösster Rückgang in R-Summe ' + mxR.toFixed(1) + ' R') }
// ---------- verpasste Signale virtuell nachrechnen (gleiche Ausstiegsregeln, einzeln) ----------
function virtual(s, j, dir, atr, cfg) { const B = DATA[s]; if (!B[j + 1]) return null; const e = B[j + 1].o; let sl = e - dir * cfg.SL * atr, be = false, held = 0;
  for (let k = j + 1; k < B.length; k++) { const b = B[k]; held++; const hit = dir > 0 ? b.l <= sl : b.h >= sl; let x = null; if (hit) x = (dir > 0 ? b.o < sl : b.o > sl) ? b.o : sl; else if (held >= cfg.maxh) x = b.c;
    if (x != null) return (dir * (x - e) / e - 2 * (FEE + cfg.slip)) / (cfg.SL * atr / e + 2 * FEE);
    if (!be && (dir > 0 ? b.h - e : e - b.l) >= atr * cfg.beAt) { sl = e * (1 + dir * 2 * FEE); be = true } if (be) { const ns = dir > 0 ? b.h - cfg.trail * atr : b.l + cfg.trail * atr; if (dir > 0 ? ns > sl : ns < sl) sl = ns } }
  return null }
{ const M = base.stat.missed.filter(x => x.j != null), g = {}; for (const x of M) { const r = virtual(x.s, x.j, x.dir, x.atr, base.cfg); if (r == null) continue; const k = x.why + ' / ' + (x.dir > 0 ? 'Long' : 'Short'); (g[k] = g[k] || []).push(r) }
  OUT.missed = {}; log('\nVerpasste Signale (virtuell, einzeln gerechnet):'); for (const [k, a] of Object.entries(g)) { const m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); OUT.missed[k] = { n: a.length, meanR: m, lo: m - 1.96 * sd / Math.sqrt(a.length), hi: m + 1.96 * sd / Math.sqrt(a.length) }; log('  ' + k.padEnd(24) + ' n ' + String(a.length).padStart(5) + ' · Ø ' + m.toFixed(3) + ' R [' + (m - 1.96 * sd / Math.sqrt(a.length)).toFixed(3) + '; ' + (m + 1.96 * sd / Math.sqrt(a.length)).toFixed(3) + ']') }
  const tr = base.trades.map(Rof); log('  zum Vergleich ausgeführte Trades: n ' + tr.length + ' · Ø ' + (tr.reduce((a, b) => a + b, 0) / tr.length).toFixed(3) + ' R') }
OUT.yearsBase = base.m.yr; log('\nJahre Basis: ' + Object.entries(base.m.yr).map(([y, v]) => y + ' ' + f(v)).join(' · '));
fs.mkdirSync('out/lab', { recursive: true }); fs.writeFileSync('out/lab/r0.json', JSON.stringify(OUT)); log('\nLaufzeit ' + Math.round((Date.now() - T0) / 1000) + ' s'); fs.writeFileSync('out/lab/r0.txt', LOG.join('\n'));
