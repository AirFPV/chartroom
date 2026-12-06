// Forschungslabor: eigener Tages-Simulator für Portfolio-Strategien (Paper-Forschung, keine Orders).
// Bildet die v2-Regeln der Engine nach (Einstieg zur Eröffnung nach dem Signal, Stopp 1.5 ATR, Einstand ab beAt×ATR,
// Nachziehen trail×ATR, max. maxh Tage, Kurslücken zum Eröffnungskurs, Gebühr + Slippage je Seite, Funding für Shorts,
// Shorts nur mit Perpetual, Limits: Positionen, je Richtung, Gesamtrisiko, Positionswert, Investition ≤ 100 %).
// catchup:true bildet zusätzlich das Nachholen verpasster Kerzen der Engine nach (siehe REGISTER: Fehler F1), nur zum Abgleich.
import { DATA, RF, IDX, DAYS, UNIV, FUND, perpAt, iso, FEE, END, lastIdx, ma, btcUp } from './data.mjs';

const MA = {}; // 200-Tage-Schnitt je Coin (vorberechnet)
function ma200(s, j) { const a = MA[s] || (MA[s] = (() => { const B = DATA[s], o = new Float64Array(B.length); let x = 0; for (let i = 0; i < B.length; i++) { x += B[i].c; if (i >= 200) x -= B[i - 200].c; o[i] = i >= 199 ? x / 200 : NaN } return o })()); return a[j] }
function donch(B, j, L) { let hh = -Infinity, ll = Infinity; for (let k = j - L; k < j; k++) { if (B[k].h > hh) hh = B[k].h; if (B[k].l < ll) ll = B[k].l } return [hh, ll] }
export const DEF = { uni: 'PIT', risk: .005, maxOpen: 5, maxSide: 3, maxHeat: .06, maxPos: .35, maxGross: 1, slip: .0005, funding: true, longOnly: false,
  L: [50], SL: 1.5, beAt: 2, trail: 2, maxh: 60, halt: null, pyramid: null, regime: null, catchup: false, order: 'engine', rs: null, freeHeatAtBE: false };

// Signal am Tagesschluss von Kerze j (nur Daten bis j)
function signal(cfg, s, B, j) { const atr = RF[s].atr[j]; if (j < 200 || !atr) return null; const m = ma200(s, j); if (!(m > 0)) return null; const c = B[j].c;
  let dir = 0; for (const L of cfg.L) { const [hh, ll] = donch(B, j, L); const d = c > hh && c > m ? 1 : c < ll && c < m ? -1 : 0; if (d) { dir = d; break } }
  if (!dir) return null; return { dir, atr } }

export function simulate(cfgIn) {
  const cfg = { ...DEF, ...cfgIn }, U = UNIV[cfg.uni];
  let eq = 1e4, pkR = 1e4, pkM = 1e4, halted = false, haltUntil = 0;
  const pos = new Map(), trades = [], eqs = [], lastBar = {}, stat = { missed: [], gross: 0, gl: 0, gs: 0, inv: 0, halt: 0, blockedNoPerp: 0, catchupOpens: 0, adds: 0 };
  const close = (s, p, px, t, why) => { let eff = 0; for (const u of p.units) eff += u.size * (p.side * (px - u.e) / u.e) - 2 * (FEE + cfg.slip) * u.size; eff += p.fund || 0;
    eq *= 1 + eff - (p.fund || 0); // Funding wurde schon täglich gebucht; eff im Trade enthält es zur Auswertung
    trades.push({ sym: s, side: p.side, e: p.units[0].e, x: px, t0: p.t, t1: t, size: p.units.reduce((a, u) => a + u.size, 0), risk: p.risk0, eff, why, units: p.units.length, held: p.held, fund: p.fund || 0, reg: p.reg, rank: p.rank });
    pos.delete(s); pkR = Math.max(pkR, eq) };
  const caps = (exclude) => { let heat = 0, gross = 0, n = 0; const side = { 1: 0, '-1': 0 }; for (const [k, p] of pos) { if (k === exclude) continue; n++; side[p.side]++; heat += p.risk; gross += p.units.reduce((a, u) => a + u.size, 0) } return { n, side, heat, gross } };
  const mult = t => { if (!cfg.regime) return 1; const up = btcUp(t); return up == null ? 1 : up ? cfg.regime.up : cfg.regime.down };
  const tryOpen = (s, sg, B, j, t, ctx, rank) => { // ctx: Grenzen (bei catchup: Stand vor dem Coin, wie in der Engine)
    if (cfg.longOnly && sg.dir < 0) return false;
    if (cfg.funding && sg.dir < 0 && !perpAt(s, B[j].t)) { stat.blockedNoPerp++; return false }
    if (halted) { stat.missed.push({ s, t: B[j].t, why: 'Not-Aus' }); return false }
    if (ctx.n >= cfg.maxOpen) { stat.missed.push({ s, t: B[j].t, j, dir: sg.dir, atr: sg.atr, why: 'Positionen' }); return false }
    if (ctx.side[sg.dir] >= cfg.maxSide) { stat.missed.push({ s, t: B[j].t, j, dir: sg.dir, atr: sg.atr, why: 'Richtung' }); return false }
    const e = (B[j + 1] || B[j]).o, f = cfg.risk * mult(B[j].t), sd = cfg.SL * sg.atr / e + 2 * FEE; let size = f / sd, risk = f;
    const lim = Math.min(cfg.maxPos, Math.max(0, cfg.maxGross - ctx.gross)); if (size > lim) { size = lim; risk = lim * sd }
    if (size < .02) { stat.missed.push({ s, t: B[j].t, j, dir: sg.dir, atr: sg.atr, why: 'Investition' }); return false }
    if (risk > Math.max(0, cfg.maxHeat - ctx.heat) + 1e-9) { stat.missed.push({ s, t: B[j].t, j, dir: sg.dir, atr: sg.atr, why: 'Gesamtrisiko' }); return false }
    pos.set(s, { side: sg.dir, t: B[j].t, atr: sg.atr, sl: e - sg.dir * cfg.SL * sg.atr, be: false, held: 0, units: [{ e, size }], risk0: risk, risk, lastAdd: e, fund: 0, reg: btcUp(B[j].t), rank });
    return true };
  const manage = (s, p, B, k) => { const b = B[k]; p.held++;
    const hit = p.side > 0 ? b.l <= p.sl : b.h >= p.sl; if (hit) { const gap = p.side > 0 ? b.o < p.sl : b.o > p.sl; close(s, p, gap ? b.o : p.sl, b.t, p.tr ? 'Nachgezogener Stopp' : p.be ? 'Stopp (Einstand)' : 'Stopp'); return }
    if (p.held >= cfg.maxh) { close(s, p, b.c, b.t, 'Zeit'); return }
    const e0 = p.units[0].e;
    if (!p.be && (p.side > 0 ? b.h - e0 : e0 - b.l) >= p.atr * cfg.beAt) { p.sl = e0 * (1 + p.side * 2 * FEE); p.be = true; if (cfg.freeHeatAtBE) p.risk = 0 } // Engine: Risiko bleibt angerechnet
    if (p.be && cfg.trail) { const ns = p.side > 0 ? b.h - cfg.trail * p.atr : b.l + cfg.trail * p.atr; if (p.side > 0 ? ns > p.sl : ns < p.sl) { p.sl = ns; p.tr = true } }
    // Aufstocken (nur Hypothese): nach jedem weiteren pyramid.at×ATR Gewinn eine Zusatzeinheit, Risiko bis zum gemeinsamen Stopp
    if (cfg.pyramid && p.units.length <= cfg.pyramid.max && p.side * (b.c - p.lastAdd) >= cfg.pyramid.at * p.atr && B[k + 1]) {
      const e = B[k + 1].o, dist = Math.abs(e - p.sl) / e + 2 * FEE, f = cfg.risk * cfg.pyramid.frac * mult(b.t), c = caps(null); let size = f / dist;
      const lim = Math.min(cfg.maxPos - p.units.reduce((a, u) => a + u.size, 0), Math.max(0, cfg.maxGross - c.gross)); if (size > lim) size = Math.max(0, lim);
      const addRisk = size * dist; if (size >= .01 && c.heat + addRisk <= cfg.maxHeat + 1e-9) { p.units.push({ e, size }); p.risk += addRisk; p.lastAdd = e; stat.adds++ } } };
  let mon = '', act = [], lastReb = 0;
  for (const t of DAYS) { const m = iso(t).slice(0, 7); if (m !== mon) { mon = m; act = U[m] || [] }
    // Delisting / Datenende
    for (const [s, p] of [...pos]) { const B = DATA[s]; if (B[B.length - 1].t < t) close(s, p, B[B.length - 1].c, B[B.length - 1].t, 'Delisting') }
    const cands = [];
    if (cfg.rs) { // Relative Stärke: wöchentlich Top-K nach lb-Tage-Rendite, nur Long, optional nur bei BTC über MA200
      for (const [s, p] of [...pos]) { const j = IDX[s].get(t); if (j == null) continue; const B = DATA[s]; if (B[j].t > p.t) { p.held++; const b = B[j]; if (b.l <= p.sl) { close(s, p, b.o < p.sl ? b.o : p.sl, b.t, 'Stopp'); continue } if (cfg.rs.trail) { const ns = b.h - cfg.rs.trail * p.atr; if (ns > p.sl) { p.sl = ns; p.tr = true } } } }
      if (t - lastReb >= 7 * 864e5) { lastReb = t; const up = btcUp(t), sc = [];
        for (const s of act) { const j = IDX[s].get(t); if (j == null || j < 260) continue; const B = DATA[s]; const r = B[j].c / B[j - cfg.rs.lb].c - 1; if (r > 0 && RF[s].atr[j]) sc.push([s, r, j]) }
        sc.sort((a, b) => b[1] - a[1]); const keepSet = new Set(sc.slice(0, cfg.rs.K * 2).map(x => x[0])), target = (cfg.rs.regime && up === false) ? [] : sc.slice(0, cfg.rs.K);
        for (const [s, p] of [...pos]) { if (!keepSet.has(s) || (cfg.rs.regime && up === false)) { const j = IDX[s].get(t), B = DATA[s]; if (j != null) close(s, p, (B[j + 1] || B[j]).o, t, 'Umschichtung') } }
        for (const [s, , j] of target) if (!pos.has(s)) tryOpen(s, { dir: 1, atr: RF[s].atr[j] }, DATA[s], j, t, caps(s), act.indexOf(s)) } }
    const syms = cfg.rs ? [] : [...new Set([...act, ...pos.keys()])];
    for (const s of syms) { const j = IDX[s].get(t); if (j == null) continue; const B = DATA[s]; if (j < 260 && !pos.has(s)) continue;
      let from = j; if (cfg.catchup) { const w0 = Math.max(0, j - 319) + 60, lb = lastBar[s]; const st = lb == null ? j : Math.max(w0, IDX[s].get(lb) != null ? IDX[s].get(lb) + 1 : w0); from = Math.min(j, st) }
      const ctx = caps(s);
      for (let k = from; k <= j; k++) { const p = pos.get(s); if (p && B[k].t > p.t) manage(s, p, B, k);
        if (!pos.has(s)) { const sg = signal(cfg, s, B, k); if (sg) { if (k === j) cands.push({ s, sg, B, j, rank: act.indexOf(s) }); else if (tryOpen(s, sg, B, k, t, ctx, act.indexOf(s))) stat.catchupOpens++ } } }
      lastBar[s] = t }
    // Einstieg: Reihenfolge wie Engine (Shorts zuerst, dann nach Auswahl-Rang) oder nach Rang
    if (cfg.order === 'engine') cands.sort((a, b) => (a.sg.dir < 0 ? 0 : 1) - (b.sg.dir < 0 ? 0 : 1));
    for (const c of cands) tryOpen(c.s, c.sg, c.B, c.j, t, caps(c.s), c.rank);
    // Funding (Shorts, ab dem Tag nach dem Einstieg)
    if (cfg.funding) for (const [s, p] of pos) { if (p.side > 0 || p.t >= t) continue; const f = FUND[s] && FUND[s].day[iso(t)]; if (!f) continue; const sz = p.units.reduce((a, u) => a + u.size, 0); eq *= 1 + sz * f; p.fund += sz * f }
    // Tageswert inkl. offener Positionen
    let o = 0, g = 0, gl = 0, gs = 0; for (const [s, p] of pos) { const j = IDX[s].get(t); const c = j != null ? DATA[s][j].c : p.units[0].e; for (const u of p.units) { o += u.size * (p.side * (c - u.e) / u.e) - 2 * (FEE + cfg.slip) * u.size; g += u.size; if (p.side > 0) gl += u.size; else gs += u.size } }
    const ev = eq * (1 + o); eqs.push([t, ev]); stat.gross += g; stat.gl += gl; stat.gs += gs; if (g > 0) stat.inv++;
    // Not-Aus-Varianten
    if (cfg.halt === 'perm') { if (!halted && eq / pkR <= .85) halted = true; else if (halted && eq / pkR > .9) halted = false }
    if (cfg.halt === 'mtm30') { if (halted && t >= haltUntil) { halted = false; pkM = ev } else if (!halted) { pkM = Math.max(pkM, ev); if (ev / pkM <= .85) { halted = true; haltUntil = t + 30 * 864e5 } } }
    if (halted) stat.halt++ }
  for (const [s, p] of [...pos]) { const B = DATA[s]; let j = B.length - 1; while (j > 0 && B[j].t > END) j--; close(s, p, B[j].c, B[j].t, 'Ende') }
  const n = eqs.length; stat.gross /= n; stat.gl /= n; stat.gs /= n; stat.inv /= n;
  return { cfg, eqs, trades, stat, m: metrics(eqs, trades) } }

export function metrics(eqs, trades, from, to) {
  let E = eqs; if (from || to) E = eqs.filter(x => (!from || x[0] >= from) && (!to || x[0] <= to)); const v = E.map(x => x[1]), n = v.length;
  const yrs = (E[n - 1][0] - E[0][0]) / 864e5 / 365, cagr = Math.pow(v[n - 1] / v[0], 1 / yrs) - 1;
  const r = []; for (let i = 1; i < n; i++) r.push(v[i] / v[i - 1] - 1); const mu = r.reduce((a, b) => a + b, 0) / r.length, sd = Math.sqrt(r.reduce((a, b) => a + (b - mu) ** 2, 0) / r.length);
  let pk = v[0], pkI = 0, dd = 0, uw = 0, uwF = 0, uwT = 0; for (let i = 0; i < n; i++) { if (v[i] >= pk) { pk = v[i]; pkI = i } dd = Math.max(dd, 1 - v[i] / pk); if (i - pkI > uw) { uw = i - pkI; uwF = pkI; uwT = i } }
  const yr = {}; { let prev = v[0], cur = null; for (const [t, x] of E) { const y = new Date(t).getUTCFullYear(); if (cur !== y) { if (cur != null) prev = yr[cur].end; cur = y; yr[y] = { start: prev } } yr[y].end = x } for (const y in yr) yr[y] = yr[y].end / yr[y].start - 1 }
  const T = trades ? trades.filter(t => (!from || t.t1 >= from) && (!to || t.t1 <= to)) : [], R = T.map(t => t.risk ? t.eff / t.risk : 0), mR = R.length ? R.reduce((a, b) => a + b, 0) / R.length : 0, sR = R.length > 1 ? Math.sqrt(R.reduce((a, b) => a + (b - mR) ** 2, 0) / (R.length - 1)) : 0;
  const skew = r.reduce((a, b) => a + ((b - mu) / sd) ** 3, 0) / r.length, kurt = r.reduce((a, b) => a + ((b - mu) / sd) ** 4, 0) / r.length;
  return { cagr, dd, calmar: dd ? cagr / dd : 0, vol: sd * Math.sqrt(365), sharpe: sd ? mu / sd * Math.sqrt(365) : 0, srDaily: sd ? mu / sd : 0, skew, kurt, days: n, uw: { days: Math.round((E[uwT][0] - E[uwF][0]) / 864e5), from: iso(E[uwF][0]), to: iso(E[uwT][0]) }, yr,
    trades: T.length, expR: mR, ciR: [mR - 1.96 * sR / Math.sqrt(Math.max(1, R.length)), mR + 1.96 * sR / Math.sqrt(Math.max(1, R.length))], final: v[n - 1] / v[0] } }

// Deflated Sharpe Ratio (Bailey & López de Prado 2014): Wahrscheinlichkeit, dass der beste von N Versuchen echt > 0 ist
const Phi = x => 0.5 * (1 + erf(x / Math.SQRT2)); function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + .3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x)) }
function invPhi(p) { let lo = -10, hi = 10; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (Phi(m) < p) lo = m; else hi = m } return (lo + hi) / 2 }
export function deflatedSharpe(m, trialSRs) { const N = Math.max(1, trialSRs.length), mu = trialSRs.reduce((a, b) => a + b, 0) / N, V = N > 1 ? trialSRs.reduce((a, b) => a + (b - mu) ** 2, 0) / (N - 1) : 0, g = .5772156649;
  const sr0 = N > 1 ? Math.sqrt(V) * ((1 - g) * invPhi(1 - 1 / N) + g * invPhi(1 - 1 / (N * Math.E))) : 0;
  const z = (m.srDaily - sr0) * Math.sqrt(m.days - 1) / Math.sqrt(Math.max(1e-9, 1 - m.skew * m.srDaily + (m.kurt - 1) / 4 * m.srDaily ** 2)); return { sr0Annual: sr0 * Math.sqrt(365), dsr: Phi(z), N } }

// CAGR bei vorgegebenem max. Rückgang: Risiko je Trade skalieren (mehrere Läufe), linear interpolieren
export function atDrawdown(cfg, target = .25, levels = [.0025, .005, .01, .015, .02, .03]) {
  const pts = levels.map(r => { const x = simulate({ ...cfg, risk: r, maxHeat: Math.max(cfg.maxHeat || .06, r * 12) }); return { risk: r, cagr: x.m.cagr, dd: x.m.dd } });
  let best = null; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a.dd <= target && b.dd >= target) { const w = (target - a.dd) / Math.max(1e-9, b.dd - a.dd); best = { risk: a.risk + w * (b.risk - a.risk), cagr: a.cagr + w * (b.cagr - a.cagr), dd: target } } }
  if (!best) { const ok = pts.filter(p => p.dd <= target); best = ok.length ? { ...ok[ok.length - 1], note: 'Ziel-Rückgang nicht erreicht' } : { ...pts[0], note: 'schon kleinstes Risiko über Ziel' } }
  return { pts, best } }
