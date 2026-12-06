// Runde 2: H4 Kapazität+Halten, H5 Mischung Trend/RS, H6 Aufstocken (siehe REGISTER.md, vor dem Lauf festgelegt).
import fs from 'fs';
import { log, LOG, T0 } from './data.mjs';
import { simulate, metrics, deflatedSharpe, atDrawdown } from './sim.mjs';
import { walkForward } from './wf.mjs';
const f = x => (x * 100).toFixed(1) + ' %', OUT = { round: 'r2', runs: {}, hyp: {} }, A21 = Date.UTC(2021, 0, 1);
const line = (k, m) => k.padEnd(34) + ' CAGR ' + f(m.cagr).padStart(7) + ' · DD ' + f(m.dd).padStart(6) + ' · Calmar ' + m.calmar.toFixed(2) + ' · Sharpe ' + m.sharpe.toFixed(2) + (m.trades ? ' · Trades ' + m.trades + ' · Ø ' + m.expR.toFixed(3) + ' R' : '');
const R = {}; const keep = (k, r) => { R[k] = r; OUT.runs[k] = { cfg: r.cfg, m: r.m, inv: r.stat && r.stat.inv, gross: r.stat && r.stat.gross, adds: r.stat && r.stat.adds, eqM: r.eqs.filter((_, i) => i % 7 === 0).map(x => [x[0], +x[1].toFixed(1)]) }; log(line(k, r.m) + (r.stat ? ' · Ø brutto ' + f(r.stat.gross) + (r.stat.adds ? ' · Zusatzeinheiten ' + r.stat.adds : '') : '')) };
const H2S = { trail: 3, maxh: 60 }, RS = { rs: { lb: 30, K: 5, regime: true }, SL: 3, maxOpen: 5, maxSide: 5, maxHeat: .06, longOnly: true };
keep('B0 Basis', simulate({})); keep('H2* Trail 3', simulate(H2S)); keep('H3* RS 30', simulate(RS));
const blend = (a, b, w) => { const ea = a.eqs, eb = b.eqs; let v = 1e4; const out = [[ea[0][0], v]]; for (let i = 1; i < ea.length; i++) { v *= 1 + w * (ea[i][1] / ea[i - 1][1] - 1) + (1 - w) * (eb[i][1] / eb[i - 1][1] - 1); out.push([ea[i][0], v]) } return { eqs: out, trades: a.trades.concat(b.trades), m: metrics(out, a.trades.concat(b.trades)), cfg: { blend: w } } };
const scaleDD = (eqs, target = .25) => { let lo = .1, hi = 20; const sc = k => { let v = 1e4; const o = [[eqs[0][0], v]]; for (let i = 1; i < eqs.length; i++) { v *= 1 + k * (eqs[i][1] / eqs[i - 1][1] - 1); if (v <= 0) v = 1e-6; o.push([eqs[i][0], v]) } return metrics(o, []) };
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sc(m).dd > target) hi = m; else lo = m } const m = sc(lo); return { k: lo, cagr: m.cagr, dd: m.dd } };
const H = { H4: {}, H5: {}, H6: {} };
log('\n== H4 =='); for (const n of [5, 10]) { const c = { ...H2S, longOnly: true, maxOpen: n, maxSide: n, maxHeat: n * .012 }; H.H4['H4 Trail 3 Long ' + n + ' Pos.'] = c; keep('H4 Trail 3 Long ' + n + ' Pos.', simulate(c)) }
log('\n== H5 =='); for (const w of [.5, .7]) { const k = 'H5 Mischung Trend ' + w * 100 + ' / RS ' + Math.round((1 - w) * 100); H.H5[k] = null; keep(k, blend(R['H2* Trail 3'], R['H3* RS 30'], w)) }
{ const a = R['H2* Trail 3'].eqs, b = R['H3* RS 30'].eqs, ra = [], rb = []; for (let i = 1; i < a.length; i++) { ra.push(a[i][1] / a[i - 1][1] - 1); rb.push(b[i][1] / b[i - 1][1] - 1) } const ma = ra.reduce((x, y) => x + y) / ra.length, mb = rb.reduce((x, y) => x + y) / rb.length;
  const c = ra.reduce((s, x, i) => s + (x - ma) * (rb[i] - mb), 0) / Math.sqrt(ra.reduce((s, x) => s + (x - ma) ** 2, 0) * rb.reduce((s, x) => s + (x - mb) ** 2, 0)); OUT.corr = c; log('Korrelation der Tagesrenditen Trend/RS: ' + c.toFixed(2)) }
log('\n== H6 =='); for (const mx of [1, 2]) { const c = { ...H2S, pyramid: { at: 1, max: mx, frac: .5 } }; H.H6['H6 Aufstocken max ' + mx] = c; keep('H6 Aufstocken max ' + mx, simulate(c)) }
const N = 84 + 6, srs = Object.values(R).map(r => r.m.srDaily);
log('\n== Bewertung (Walk-Forward 2021–2026, 25 % Rückgang, Stress, N = ' + N + ') ==');
const ref = {}; for (const k of ['B0 Basis', 'H2* Trail 3']) { const r = R[k]; ref[k] = { wf: metrics(r.eqs, r.trades, A21), dd: scaleDD(r.eqs), ddRisk: atDrawdown(r.cfg) }; log(line(k + ' 2021–26', ref[k].wf) + ' · bei 25 % Rückgang: ' + f(ref[k].ddRisk.best.cagr) + ' (Risiko skaliert) / ' + f(ref[k].dd.cagr) + ' (Renditen skaliert ×' + ref[k].dd.k.toFixed(2) + ')') }
OUT.ref = ref;
for (const [h, cs] of Object.entries(H)) { const keys = Object.keys(cs); const runs = Object.fromEntries(keys.map(k => [k, R[k]])); const wf = walkForward(runs); const last = wf.picks[2026];
  const sdd = scaleDD(R[last].eqs), rdd = cs[last] ? atDrawdown(cs[last]) : null; let stress = null;
  if (cs[last]) stress = simulate({ ...cs[last], slip: .0015 }).m; else { const a = simulate({ ...H2S, slip: .0015 }), b = simulate({ ...RS, slip: .0015 }); stress = blend(a, b, +last.match(/Trend (\d+)/)[1] / 100).m }
  const sRef = simulate({ ...H2S, slip: .0015 }).m, Rs = R[last].trades.map(t => t.risk ? t.eff / t.risk : 0).sort((a, b) => b - a), dsr = deflatedSharpe(R[last].m, srs);
  const best25 = rdd ? rdd.best.cagr : sdd.cagr, ok = wf.m.calmar > ref['H2* Trail 3'].wf.calmar && best25 > ref['H2* Trail 3'].ddRisk.best.cagr && stress.calmar > sRef.calmar;
  OUT.hyp[h] = { picks: wf.picks, wf: wf.m, wfEq: wf.eqs.filter((_, i) => i % 7 === 0), last, scaleDD: sdd, atDD: rdd, stress, dsr, withoutTop20: Rs.slice(20).reduce((a, b) => a + b, 0), promising: ok };
  log(h + ': WF-Wahlen ' + Object.entries(wf.picks).map(([y, k]) => y + ' ' + k.replace(/^H\d /, '')).join(' · '));
  log('   ' + line('Walk-Forward 2021–2026', wf.m));
  log('   zuletzt gewählt: ' + last + ' · bei 25 % Rückgang ' + (rdd ? f(rdd.best.cagr) + ' (Risiko ' + f(rdd.best.risk) + ')' : '') + ' / ' + f(sdd.cagr) + ' (Renditen ×' + sdd.k.toFixed(2) + ')' + ' · Kosten 0.25 %: ' + f(stress.cagr) + ' / ' + f(stress.dd) + ' (H2*: ' + f(sRef.cagr) + ' / ' + f(sRef.dd) + ') · ohne beste 20: ' + Rs.slice(20).reduce((a, b) => a + b, 0).toFixed(1) + ' R · DSR ' + f(dsr.dsr) + ' → ' + (ok ? 'VIELVERSPRECHEND' : 'nicht vielversprechend'));
  log('   Jahre: ' + Object.entries(R[last].m.yr).map(([y, v]) => y + ' ' + f(v)).join(' · ')) }
fs.mkdirSync('out/lab', { recursive: true }); fs.writeFileSync('out/lab/r2.json', JSON.stringify(OUT)); log('\nLaufzeit ' + Math.round((Date.now() - T0) / 1000) + ' s'); fs.writeFileSync('out/lab/r2.txt', LOG.join('\n'));
