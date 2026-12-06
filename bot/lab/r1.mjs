// Runde 1: H1 Kapazität Long, H2 Trends länger halten, H3 Relative Stärke (siehe REGISTER.md, vor dem Lauf festgelegt).
import fs from 'fs';
import { DATA, IDX, DAYS, log, LOG, T0, iso, btcUp, ma } from './data.mjs';
import { simulate, metrics, deflatedSharpe, atDrawdown } from './sim.mjs';
import { walkForward } from './wf.mjs';
const f = x => (x * 100).toFixed(1) + ' %', OUT = { round: 'r1', runs: {}, hyp: {} }, A21 = Date.UTC(2021, 0, 1);
const line = (k, m) => k.padEnd(30) + ' CAGR ' + f(m.cagr).padStart(7) + ' · DD ' + f(m.dd).padStart(6) + ' · Calmar ' + m.calmar.toFixed(2) + ' · Sharpe ' + m.sharpe.toFixed(2) + (m.trades ? ' · Trades ' + m.trades + ' · Ø ' + m.expR.toFixed(3) + ' R' : '');
const keep = (k, r) => { OUT.runs[k] = { cfg: r.cfg, m: r.m, inv: r.stat.inv, gross: r.stat.gross, adds: r.stat.adds, eqM: r.eqs.filter((_, i) => i % 7 === 0).map(x => [x[0], +x[1].toFixed(1)]) }; log(line(k, r.m) + ' · investiert ' + f(r.stat.inv) + ' · Ø brutto ' + f(r.stat.gross)) };
// Referenzen
const ref = (fn) => { let v = 1e4; const out = []; for (let i = 0; i < DAYS.length; i++) { if (i) v *= fn(i); out.push([DAYS[i], v]) } return out };
const B = DATA.BTCUSDT, bi = t => IDX.BTCUSDT.get(t);
const hold = ref(i => B[bi(DAYS[i])].c / B[bi(DAYS[i - 1])].c);
const btcT = ref(i => { const j = bi(DAYS[i - 1]); return j >= 199 && B[j].c > ma(B, j, 200) ? B[bi(DAYS[i])].c / B[j].c - (B[j - 1] && !(B[j - 1].c > ma(B, j - 1, 200)) ? .003 : 0) : 1 });
for (const [k, e] of [['Bitcoin halten', hold], ['Bitcoin über MA200', btcT]]) { const m = metrics(e, []); OUT.runs[k] = { m, eqM: e.filter((_, i) => i % 7 === 0).map(x => [x[0], +x[1].toFixed(1)]) }; log(line(k, m)) }
const R = {}; const run = (k, c) => { R[k] = simulate(c); keep(k, R[k]); return R[k] };
run('B0 Basis', {}); run('r1-0-Regeln', { halt: 'mtm30' });
const H = { H1: {}, H2: {}, H3: {} };
for (const n of [5, 10, 15]) H.H1['H1 Long, ' + n + ' Pos.'] = { longOnly: true, maxOpen: n, maxSide: n, maxHeat: n * .012 };
for (const tr of [2, 3, 4]) for (const mh of [60, 180]) H.H2['H2 Trail ' + tr + ', max ' + mh + ' T.'] = { trail: tr, maxh: mh };
for (const lb of [30, 60, 90]) H.H3['H3 RS ' + lb + ' T.'] = { rs: { lb, K: 5, regime: true }, SL: 3, maxOpen: 5, maxSide: 5, maxHeat: .06, longOnly: true };
for (const [h, cs] of Object.entries(H)) { log('\n== ' + h + ' =='); for (const [k, c] of Object.entries(cs)) run(k, c) }
const N = 70 + Object.keys(R).length, srs = Object.values(R).map(r => r.m.srDaily);
log('\n== Bewertung (Walk-Forward 2021–2026, gleiches Risiko, Stress, Mehrfachtest N = ' + N + ') ==');
const b0wf = metrics(R['B0 Basis'].eqs, R['B0 Basis'].trades, A21), b0dd = atDrawdown({});
log(line('B0 Basis 2021–2026', b0wf) + ' · CAGR bei 25 % Rückgang ' + f(b0dd.best.cagr) + ' (Risiko ' + f(b0dd.best.risk) + (b0dd.best.note ? ', ' + b0dd.best.note : '') + ')');
OUT.base = { wf: b0wf, atDD: b0dd, dsr: deflatedSharpe(R['B0 Basis'].m, srs) };
for (const [h, cs] of Object.entries(H)) { const runs = Object.fromEntries(Object.keys(cs).map(k => [k, R[k]])); const wf = walkForward(runs); const last = wf.picks[2026], cfg = cs[last];
  const dd = atDrawdown(cfg), stress = simulate({ ...cfg, slip: .0015 }), sB = simulate({ slip: .0015 }), Rs = R[last].trades.map(t => t.risk ? t.eff / t.risk : 0).sort((a, b) => b - a);
  const dsr = deflatedSharpe(R[last].m, srs), ok = (wf.m.calmar > b0wf.calmar) && (dd.best.cagr > b0dd.best.cagr) && (stress.m.calmar > sB.m.calmar);
  OUT.hyp[h] = { picks: wf.picks, wf: wf.m, wfEq: wf.eqs.filter((_, i) => i % 7 === 0), last, atDD: dd, stress: stress.m, stressBase: sB.m, withoutTop20: Rs.slice(20).reduce((a, b) => a + b, 0), totalR: Rs.reduce((a, b) => a + b, 0), dsr, promising: ok };
  log(h + ': Walk-Forward-Wahlen ' + Object.entries(wf.picks).map(([y, k]) => y + ' ' + k.replace(/^H\d /, '')).join(' · '));
  log('   ' + line('Walk-Forward 2021–2026', wf.m));
  log('   zuletzt gewählt: ' + last + ' · CAGR bei 25 % Rückgang ' + f(dd.best.cagr) + ' (Risiko je Trade ' + f(dd.best.risk) + (dd.best.note ? ', ' + dd.best.note : '') + ') · Risiko-Stufen ' + dd.pts.map(p => f(p.risk) + '→' + f(p.cagr) + '/' + f(p.dd)).join(' '));
  log('   Kosten 0.25 %: ' + f(stress.m.cagr) + ' / ' + f(stress.m.dd) + ' (B0: ' + f(sB.m.cagr) + ' / ' + f(sB.m.dd) + ') · Summe ' + Rs.reduce((a, b) => a + b, 0).toFixed(1) + ' R, ohne beste 20: ' + Rs.slice(20).reduce((a, b) => a + b, 0).toFixed(1) + ' R · DSR ' + f(dsr.dsr) + ' (Schwelle Sharpe ' + dsr.sr0Annual.toFixed(2) + ') → ' + (ok ? 'VIELVERSPRECHEND' : 'nicht vielversprechend'));
  log('   Jahre: ' + Object.entries(R[last].m.yr).map(([y, v]) => y + ' ' + f(v)).join(' · ')) }
fs.mkdirSync('out/lab', { recursive: true }); fs.writeFileSync('out/lab/r1.json', JSON.stringify(OUT)); log('\nLaufzeit ' + Math.round((Date.now() - T0) / 1000) + ' s'); fs.writeFileSync('out/lab/r1.txt', LOG.join('\n'));
