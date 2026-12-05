// Audit des Chart-Room-Auto-Traders: Portfolio-Backtest mit der ECHTEN Bot-Engine (bot/engine.mjs, stepMulti).
// - Gemeinsames Konto, alle Limits (Positionen, Gesamtrisiko, Richtung, Investitionsquote), tägliche Entscheidung nach Kerzenschluss.
// - Lernmodell Jahr für Jahr NUR mit Daten trainiert, deren Ergebnis vor Jahresbeginn feststand (fester Zufalls-Seed → reproduzierbar).
// - Einstieg zur Eröffnung der Folgekerze, Gebühr 0.1 % + Slippage 0.05 % je Seite (Stresstest: 0.25 % je Seite).
// - Varianten sind VORAB festgelegt (siehe VARIANTS) – keine Optimierung auf dem Testzeitraum.
// - Wichtig: Die gesamte Historie 2018–2026 wurde bei der Entwicklung bereits mehrfach angesehen. Sie ist daher KEIN unberührter
//   Testabschnitt. Die unabhängige Prüfung ist das prospektive Paper-Trading ab dem 6.12.2026.
// Start: node --max-old-space-size=8000 bot/audit.mjs   (läuft auch per GitHub Actions: .github/workflows/audit.yml)
import fs from 'fs';
import { execSync } from 'child_process';
globalThis.window = globalThis;
await import('../core.js');
const C0 = globalThis.CR_CORE;
const { featVec, outcome, predict, detect, TP, SL, MAXH, FEATS } = C0;
const LIVE = JSON.parse(fs.readFileSync(new URL('../model.json', import.meta.url)));
const { stepMulti, closePos } = await import('./engine.mjs');
const LOG = []; const log = m => { LOG.push(m); console.log(m) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T0 = Date.now();
const SMOKE = !!process.env.SMOKE;

// ---------- Daten ----------
const COINS = SMOKE ? ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT'] : ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
// Kandidaten für inzwischen delistete / umbenannte Paare (historisch handelbar) – Daten aus dem öffentlichen Binance-Archiv
const DELISTED = SMOKE ? [] : ['LUNAUSDT','FTTUSDT','SRMUSDT','XMRUSDT','WAVESUSDT','BCHSVUSDT','BCCUSDT','MATICUSDT','EOSUSDT','OMGUSDT','ANCUSDT','MIRUSDT','KEEPUSDT','NUUSDT','BTTUSDT','XEMUSDT','VENUSDT','HNTUSDT','ZECUSDT','DASHUSDT','BTSUSDT','NANOUSDT','QTUMUSDT','ICXUSDT','ONTUSDT','IOTAUSDT','NEOUSDT','ZILUSDT','KNCUSDT','MKRUSDT','COMPUSDT','YFIUSDT','SXPUSDT','CVCUSDT','REPUSDT','LENDUSDT','MCOUSDT','STRATUSDT','HCUSDT','TOMOUSDT','BNTUSDT','AGIXUSDT','OCEANUSDT','FETUSDT','RNDRUSDT','FTMUSDT','EOSUSDT'];
async function api(sym) { let out = [], end = null; for (let p = 0; p < 4; p++) { let rows = null;
  for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + '/api/v3/klines?symbol=' + sym + '&interval=1d&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) continue; rows = await r.json(); break } catch (e) {} }
  if (!rows || !rows.length) break; out = rows.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] })).concat(out); end = +rows[0][0] - 1; if (rows.length < 1000) break; await sleep(40) } return out }
fs.mkdirSync('/tmp/arc', { recursive: true });
async function archive(sym) { const months = []; for (let y = 2017; y <= 2026; y++) for (let m = 1; m <= 12; m++) { if (y === 2017 && m < 7 || y === 2026 && m > 11) continue; months.push(y + '-' + String(m).padStart(2, '0')) }
  const rows = [];
  for (let k = 0; k < months.length; k += 12) await Promise.all(months.slice(k, k + 12).map(async ym => { try {
    const r = await fetch('https://data.binance.vision/data/spot/monthly/klines/' + sym + '/1d/' + sym + '-1d-' + ym + '.zip'); if (!r.ok) return;
    const f = '/tmp/arc/' + sym + ym + '.zip'; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); const csv = execSync('unzip -p ' + f).toString();
    for (const line of csv.split('\n')) { const a = line.split(','); let t = +a[0]; if (!t) continue; if (t > 1e14) t = Math.round(t / 1000); rows.push({ t, o: +a[1], h: +a[2], l: +a[3], c: +a[4] }) } } catch (e) {} }));
  const m = new Map(); for (const r of rows) m.set(r.t, r); return [...m.values()].sort((a, b) => a.t - b.t) }
const DATA = {}, UNI = { U40: [], HIST: [] }, delistInfo = [];
for (const s of COINS) { const B = await api(s); if (B.length > 300) { DATA[s] = B; UNI.U40.push(s); UNI.HIST.push(s) } }
for (const s of [...new Set(DELISTED)]) { if (DATA[s]) continue; let B = await api(s), src = 'API'; if (B.length < 300) { B = await archive(s); src = 'Archiv' }
  if (B.length > 300) { DATA[s] = B; UNI.HIST.push(s); const dead = Date.now() - B[B.length - 1].t > 30 * 864e5; delistInfo.push(s + ': ' + B.length + ' Tage, ' + (dead ? 'DELISTET, ' : 'noch gehandelt, ') + new Date(B[0].t).toISOString().slice(0, 10) + '–' + new Date(B[B.length - 1].t).toISOString().slice(0, 10) + ', ' + src) } }
log('Coins U40: ' + UNI.U40.length + ' · zusätzliche historische/delistete Coins: ' + (UNI.HIST.length - UNI.U40.length));
for (const d of delistInfo) log('  + ' + d);
let FG = {}; try { const r = await fetch('https://api.alternative.me/fng/?limit=0'); const j = await r.json(); for (const d of j.data) FG[new Date(+d.timestamp * 1000).toISOString().slice(0, 10)] = +d.value } catch (e) {}
log('Fear & Greed: ' + Object.keys(FG).length + ' Tage (ab 2018-02); vorher keine Daten → Filter inaktiv');
const fgAt = t => { const d = new Date(t).toISOString().slice(0, 10); return FG[d] != null ? FG[d] : null }; // Wert des Kerzentages, um 00:00 UTC veröffentlicht → bei Kerzenschluss bekannt

// ---------- Indikatoren einmal für die ganze Reihe (identisch zur kausalen Berechnung, siehe bot/tests.mjs) ----------
const RF = {}, POS = new Map(), IDX = {};
for (const s in DATA) { const B = DATA[s]; RF[s] = detect(B); IDX[s] = new Map(B.map((b, i) => [b.t, i])); B.forEach((b, i) => POS.set(b, { s, i })) }
function sliceR(R, a, n) { const sl = k => R[k].slice(a, a + n); const occ = R.occ.filter(o => o.i >= a && o.i < a + n).map(o => ({ ...o, i: o.i - a, from: o.from - a }));
  return { C: sl('C'), m20: sl('m20'), m50: sl('m50'), rsi: sl('rsi'), atr: sl('atr'), occ, n, byBar: R.byBar.slice(a, a + n) } }
const fastDetect = bars => { const p = POS.get(bars[0]); return p ? sliceR(RF[p.s], p.i, bars.length) : detect(bars) };

// ---------- Walk-Forward-Modelle (fester Seed) ----------
let seed = 19; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 };
function fitLR(set, key, epochs) { const N = set.length, d = set[0].x.length, mu = new Array(d).fill(0), sd = new Array(d).fill(0);
  for (const s of set) for (let k = 0; k < d; k++) mu[k] += s.x[k] / N; for (const s of set) for (let k = 0; k < d; k++) sd[k] += (s.x[k] - mu[k]) ** 2 / N; for (let k = 0; k < d; k++) sd[k] = Math.sqrt(sd[k]) || 1;
  const w = new Array(d).fill(0); let b = 0; const mw = new Array(d).fill(0), vw = new Array(d).fill(0); let mb = 0, vb = 0, t = 0; const lr = .005, b1 = .9, b2 = .999, eps = 1e-8, l2 = 1e-4, BS = 1024, idx = [...Array(N).keys()];
  for (let ep = 0; ep < epochs; ep++) { for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]] }
    for (let st = 0; st < N; st += BS) { const gw = new Array(d).fill(0); let gb = 0, m = 0; for (let q = st; q < Math.min(N, st + BS); q++) { const s = set[idx[q]]; let z = b; for (let k = 0; k < d; k++) z += w[k] * (s.x[k] - mu[k]) / sd[k]; const p = 1 / (1 + Math.exp(-z)), e = p - s[key].win; for (let k = 0; k < d; k++) gw[k] += e * (s.x[k] - mu[k]) / sd[k]; gb += e; m++ }
      t++; for (let k = 0; k < d; k++) { const g = gw[k] / m + l2 * w[k]; mw[k] = b1 * mw[k] + (1 - b1) * g; vw[k] = b2 * vw[k] + (1 - b2) * g * g; w[k] -= lr * (mw[k] / (1 - b1 ** t)) / (Math.sqrt(vw[k] / (1 - b2 ** t)) + eps) }
      const g = gb / m; mb = b1 * mb + (1 - b1) * g; vb = b2 * vb + (1 - b2) * g * g; b -= lr * (mb / (1 - b1 ** t)) / (Math.sqrt(vb / (1 - b2 ** t)) + eps) } }
  const r = v => +v.toFixed(5); return { w: w.map(r), b: r(b), mu: mu.map(r), sd: sd.map(r) } }
const FEE = .001;
function samples(syms, tEnd) { const out = []; for (const s of syms) { const B = DATA[s], R = RF[s]; for (let i = 60; i + MAXH < B.length; i++) { if (B[i + MAXH].t >= tEnd) break;
  const x = featVec(R, B, i, 'crypto', 'day'); if (!x) continue; const oL = outcome(B, R, i, 1), oS = outcome(B, R, i, -1); if (!oL || !oS) continue;
  out.push({ t: B[i].t, x: Float64Array.from(x), oL, oS, fR: 2 * FEE / (SL * R.atr[i] / R.C[i]) }) } } return out.sort((a, b) => a.t - b.t) }
function pickTh(m, val) { const pL = val.map(s => predict(m.long, s.x)), pS = val.map(s => predict(m.short, s.x)), minN = Math.max(60, Math.round(val.length * .01)), maxN = Math.round(val.length * .2);
  const best = (p, key) => { let bt = 1.01, bS = 0; for (let th = .2; th <= .95; th += .0025) { let n = 0, R = 0; for (let i = 0; i < val.length; i++) if (p[i] >= th) { n++; R += val[i][key].R - val[i].fR } if (n < minN || n > maxN) continue; const avg = R / n, sc = avg * Math.sqrt(n); if (avg > .03 && sc > bS) { bS = sc; bt = +th.toFixed(4) } } return bt };
  return { long: best(pL, 'oL'), short: best(pS, 'oS') } }
const MODELS = { U40: {}, HIST: {} }, YEARS = []; for (let y = 2019; y <= 2026; y++) YEARS.push(y);
for (const u of ['U40', 'HIST']) for (const y of YEARS) { seed = 19 + y; const all = samples(UNI[u], Date.UTC(y, 0, 1)); if (all.length < 3000) { MODELS[u][y] = null; continue }
  const cut = Math.floor(all.length * .8), tr = all.slice(0, cut), va = all.slice(cut); const L = fitLR(tr, 'oL', 8), S = fitLR(tr, 'oS', 8), th = pickTh({ long: L, short: S }, va);
  const base = { long: tr.reduce((a, s) => a + s.oL.win, 0) / tr.length, short: tr.reduce((a, s) => a + s.oS.win, 0) / tr.length };
  MODELS[u][y] = { ...LIVE, lr: { feats: FEATS, long: L, short: S, th, TP, SL, MAXH, base }, ver: u + '-' + y + '-seed' + (19 + y) };
  log('Modell ' + u + ' ' + y + ': Training bis ' + new Date(tr[tr.length - 1].t).toISOString().slice(0, 10) + ' (' + tr.length + ' Beispiele), Schwellen L ' + th.long + ' / S ' + th.short) }

// ---------- Signal-Varianten ----------
const ma = (B, i, n) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += B[k].c; return s / n };
const trendSig = (R, B, i, L = 50) => C0.trendSignal(R, B, i, L); // dieselbe Funktion wie im Live-Bot
const SIG = {
  model: (M, R, B, i, cls, tfg) => C0.signal(M, R, B, i, cls, tfg),
  trend: (M, R, B, i) => trendSig(R, B, i),
  trend30: (M, R, B, i) => trendSig(R, B, i, 30),
  trend100: (M, R, B, i) => trendSig(R, B, i, 100),
  trendLong: (M, R, B, i) => { const s = trendSig(R, B, i); return s && s.dir > 0 ? s : null },
  trendModel: (M, R, B, i, cls, tfg) => { const s = trendSig(R, B, i); if (!s || !M || !M.lr) return null; const x = featVec(R, B, i, cls, tfg); if (!x) return null;
    const pL = predict(M.lr.long, x), pS = predict(M.lr.short, x), okk = s.dir > 0 ? pL > pS && pL >= M.lr.base.long : pS > pL && pS >= M.lr.base.short; return okk ? { ...s, pL, pS } : null } };

// ---------- Portfolio-Simulation ----------
const BASE_LIVE = { tf: '1D', mode: 'strong', trail: 2, beAt: 2, noLearn: true, team: true, bear: true, maxOpen: 5, maxHeat: .06, maxSide: 3 };
const CAND = { ...BASE_LIVE, slip: .0005, fixedRisk: .005 };
const LEGACY = { ...BASE_LIVE, conv: 2, legacyEntry: true, legacySize: true, legacyPause: true, slip: 0 };
const VARIANTS = [
  ['A0', 'Referenz: bisheriger Bot (alte Regeln, inkl. 2 %-Regel)', 'U40', 'model', LEGACY],
  ['A0b', 'Referenz ohne 2 %-Regel', 'U40', 'model', { ...LEGACY, conv: 0 }],
  ['A', 'Kandidat: vollständiger Bot (korrigiert, 0.5 % Risiko)', 'U40', 'model', CAND],
  ['B', 'Einfache Trendfolge (50-T.-Ausbruch + MA200), ohne Modell/Agenten', 'U40', 'trend', { ...CAND, team: false, bear: false }],
  ['C', 'Trendfolge + Lernmodell', 'U40', 'trendModel', { ...CAND, team: false, bear: false }],
  ['D', 'Trendfolge + Lernmodell + Agenten (inkl. BTC-Filter)', 'U40', 'trendModel', CAND],
  ['A-bear', 'A ohne Bitcoin-200-T.-Filter', 'U40', 'model', { ...CAND, bear: false }],
  ['A-fg', 'A ohne Angst/Gier-Filter', 'U40', 'model', { ...CAND, fgMode: 'off' }],
  ['A-fginv', 'A mit umgekehrtem Angst/Gier-Filter', 'U40', 'model', { ...CAND, fgMode: 'inv' }],
  ['A-vol', 'A ohne Volatilitäts-Agent', 'U40', 'model', { ...CAND, noVolAgent: true }],
  ['A-trend', 'A ohne Trend-Agent (MA200/MA20/50)', 'U40', 'model', { ...CAND, noTrendAgent: true }],
  ['A-pause', 'A ohne Verlustpausen', 'U40', 'model', { ...CAND, noPause: true }],
  ['A-cost', 'A Kostenstress (0.25 % je Seite)', 'U40', 'model', { ...CAND, slip: .0015 }],
  ['B-cost', 'B Kostenstress (0.25 % je Seite)', 'U40', 'trend', { ...CAND, team: false, bear: false, slip: .0015 }],
  ['A-hist', 'A mit historischen/delisteten Coins', 'HIST', 'model', CAND],
  ['B-hist', 'B mit historischen/delisteten Coins', 'HIST', 'trend', { ...CAND, team: false, bear: false }],
  ['A-tr15', 'A Empfindlichkeit: Trail 1.5 ATR', 'U40', 'model', { ...CAND, trail: 1.5 }],
  ['A-tr25', 'A Empfindlichkeit: Trail 2.5 ATR', 'U40', 'model', { ...CAND, trail: 2.5 }],
  ['A-be15', 'A Empfindlichkeit: Einstand ab 1.5 ATR', 'U40', 'model', { ...CAND, beAt: 1.5 }],
  ['A-be25', 'A Empfindlichkeit: Einstand ab 2.5 ATR', 'U40', 'model', { ...CAND, beAt: 2.5 }],
  ['B-30', 'B Empfindlichkeit: 30-T.-Ausbruch', 'U40', 'trend30', { ...CAND, team: false, bear: false }],
  ['B-100', 'B Empfindlichkeit: 100-T.-Ausbruch', 'U40', 'trend100', { ...CAND, team: false, bear: false }],
  ['B-tr15', 'B Empfindlichkeit: Trail 1.5 ATR', 'U40', 'trend', { ...CAND, team: false, bear: false, trail: 1.5 }],
  ['B-tr25', 'B Empfindlichkeit: Trail 2.5 ATR', 'U40', 'trend', { ...CAND, team: false, bear: false, trail: 2.5 }],
  ['B-long', 'B nur Long', 'U40', 'trendLong', { ...CAND, team: false, bear: false }],
  ['B-pause', 'B ohne Verlustpausen', 'U40', 'trend', { ...CAND, team: false, bear: false, noPause: true }],
  ['V2', 'v2 (empfohlen): B mit festem Risiko + Not-Aus 15 % statt Selbsteinschätzung', 'U40', 'trend', { ...CAND, team: false, bear: false, noPause: true, ddStop: .15 }],
  ['V2-cost', 'v2 Kostenstress (0.25 % je Seite)', 'U40', 'trend', { ...CAND, team: false, bear: false, noPause: true, ddStop: .15, slip: .0015 }],
  ['V2-hist', 'v2 mit historischen/delisteten Coins', 'HIST', 'trend', { ...CAND, team: false, bear: false, noPause: true, ddStop: .15 }],
  ['A-live', 'Info: bisheriger Bot mit heutigem Live-Modell (kennt die Daten = geschönt)', 'U40', 'model', LEGACY, 'live']];
const START = Date.UTC(2019, 0, 1), WIN = 320;
const DAYS = DATA.BTCUSDT.map(b => b.t).filter(t => t >= START);
function simulate(code, uni, sigKind, cfg, modelSrc) {
  const C = { ...C0, detect: fastDetect, signal: SIG[sigKind] }, syms = UNI[uni];
  const blocks = [];
  const st = { id: 'audit', sym: 'MULTI', multi: true, syms, status: 'running', capital: 1e4, equity: 1e4, peak: 1e4, trades: [], subs: {}, bt: true, barMs: 864e5, fgAt, ...cfg,
    onBlock: code === 'A' ? b => blocks.push(b) : undefined };
  const eq = [], gross = []; let invested = 0;
  for (const t of DAYS) { const y = new Date(t).getUTCFullYear(), M = modelSrc === 'live' ? LIVE : MODELS[uni][y]; const data = {};
    for (const s of syms) { const j = IDX[s].get(t); if (j == null || j < 260) continue; const B = DATA[s]; data[s] = B.slice(j - WIN + 1 < 0 ? 0 : j - WIN + 1, j + 1).concat([B[j + 1] || B[j]]) }
    if (!data.BTCUSDT) continue;
    const Mx = M || (/^trend(30|100|Long)?$/.test(sigKind) ? LIVE : null); if (Mx) stepMulti(st, data, C, Mx, t + 864e5);
    // Bewertung zum Tagesschluss (Mark-to-Market inkl. Ausstiegskosten)
    let open = 0, g = 0; for (const [s, v] of Object.entries(st.subs)) if (v && v.pos) { const j = IDX[s].get(t); if (j == null) continue; const c = DATA[s][j].c, p = v.pos; open += C0.tradeEff(p.side, p.size, p.e, c) - 2 * (cfg.slip || 0) * p.size; g += p.size }
    eq.push([t, st.equity * (1 + open)]); gross.push(g); if (g > 0) invested++ }
  // offene Positionen am Ende schliessen
  for (const [s, v] of Object.entries(st.subs)) if (v && v.pos) { const B = DATA[s]; const w = { ...st, sym: s, pos: v.pos, trades: st.trades }; closePos(w, B[B.length - 1].c, B[B.length - 1].t, 'Ende', C0); st.equity = w.equity; v.pos = null }
  return { st, eq, gross, invested, blocks } }

// ---------- Kennzahlen ----------
function metrics(eq, trades, gross, invested, cfg) {
  const v = eq.map(x => x[1]), n = v.length, yrs = (eq[n - 1][0] - eq[0][0]) / 864e5 / 365, cagr = Math.pow(v[n - 1] / v[0], 1 / yrs) - 1;
  const rets = []; for (let i = 1; i < n; i++) rets.push(v[i] / v[i - 1] - 1); const mu = rets.reduce((a, b) => a + b, 0) / rets.length, sd = Math.sqrt(rets.reduce((a, b) => a + (b - mu) ** 2, 0) / rets.length);
  let pk = v[0], pkI = 0, dd = 0, ddS = 0, ddE = 0, ddLen = 0, curStart = 0; for (let i = 0; i < n; i++) { if (v[i] >= pk) { pk = v[i]; pkI = i } const d = 1 - v[i] / pk; if (d > dd) { dd = d; ddS = pkI; ddE = i } }
  let rec = n - 1; for (let i = ddE; i < n; i++) if (v[i] >= v[ddS]) { rec = i; break } ddLen = Math.round((eq[rec][0] - eq[ddS][0]) / 864e5);
  let longest = 0, s0 = 0, p2 = v[0]; for (let i = 0; i < n; i++) { if (v[i] >= p2) { p2 = v[i]; longest = Math.max(longest, i - s0); s0 = i } } longest = Math.max(longest, n - 1 - s0);
  const byY = {}; for (const [t, x] of eq) { const y = new Date(t).getUTCFullYear(); (byY[y] = byY[y] || [x, x])[1] = x } const yr = {}; let prev = v[0]; for (const y of Object.keys(byY).sort()) { yr[y] = byY[y][1] / prev - 1; prev = byY[y][1] }
  const tr = trades, R = tr.map(t => t.risk ? t.eff / t.risk : 0), wins = tr.filter(t => t.eff > 0), loss = tr.filter(t => t.eff <= 0);
  const mR = R.length ? R.reduce((a, b) => a + b, 0) / R.length : 0, sR = R.length > 1 ? Math.sqrt(R.reduce((a, b) => a + (b - mR) ** 2, 0) / (R.length - 1)) : 0;
  const hold = tr.map(t => (t.t1 - t.t0) / 864e5).sort((a, b) => a - b), turn = tr.reduce((a, t) => a + 2 * t.size, 0) / yrs, cost = tr.reduce((a, t) => a + 2 * (FEE + (cfg.slip || 0)) * t.size, 0) / yrs;
  return { cagr, yr, dd, ddFrom: new Date(eq[ddS][0]).toISOString().slice(0, 10), ddTo: new Date(eq[ddE][0]).toISOString().slice(0, 10), ddLen, underwater: Math.round(longest), vol: sd * Math.sqrt(365), sharpe: sd ? mu / sd * Math.sqrt(365) : 0, calmar: dd ? cagr / dd : 0,
    trades: tr.length, hit: tr.length ? wins.length / tr.length : 0, avgWin: wins.length ? wins.reduce((a, t) => a + t.eff, 0) / wins.length : 0, avgLoss: loss.length ? loss.reduce((a, t) => a + t.eff, 0) / loss.length : 0,
    expR: mR, ciR: [mR - 1.96 * sR / Math.sqrt(Math.max(1, R.length)), mR + 1.96 * sR / Math.sqrt(Math.max(1, R.length))], expPct: tr.length ? tr.reduce((a, t) => a + t.eff, 0) / tr.length : 0,
    turnover: turn, costPA: cost, holdMed: hold.length ? hold[hold.length >> 1] : 0, holdAvg: hold.length ? hold.reduce((a, b) => a + b, 0) / hold.length : 0, invested: invested / eq.length, grossAvg: gross.reduce((a, b) => a + b, 0) / gross.length, final: v[n - 1] } }
const btcUpAt = t => { const B = DATA.BTCUSDT, i = IDX.BTCUSDT.get(t); return i >= 199 ? B[i].c > ma(B, i, 200) : null };
function byGroup(trades, keyFn) { const g = {}; for (const t of trades) { const k = keyFn(t); const a = g[k] = g[k] || { n: 0, R: 0, eff: 0, w: 0 }; a.n++; a.R += t.risk ? t.eff / t.risk : 0; a.eff += t.eff; if (t.eff > 0) a.w++ } return g }

// ---------- Referenzen: Bitcoin halten, Bitcoin-Trend (über MA200, Ein-/Ausstieg zur nächsten Eröffnung) ----------
function btcRefs(cost = FEE + .0005) { const B = DATA.BTCUSDT, i0 = IDX.BTCUSDT.get(DAYS[0]); const hold = [], trend = [], trades = []; let e = 1e4, pos = false, pend = null, entry = 0;
  for (let i = i0; i < B.length; i++) { hold.push([B[i].t, 1e4 * B[i].c / B[i0].c]);
    if (i > i0) { const B0 = B[i - 1], B1 = B[i];
      if (pend !== null && pend !== pos) { if (pos) { e *= B1.o / B0.c; trades.push({ eff: B1.o / entry - 1 - 2 * cost, risk: 0, t0: 0, t1: B1.t, size: 1 }) } e *= 1 - cost; pos = pend; if (pos) { entry = B1.o; e *= B1.c / B1.o } }
      else if (pos) e *= B1.c / B0.c; pend = null }
    trend.push([B[i].t, e]); const up = i >= 199 && B[i].c > ma(B, i, 200); if (up !== pos) pend = up }
  return { hold, trend, trendTrades: trades } }

// ---------- Läufe ----------
const OUT = { meta: { start: new Date(DAYS[0]).toISOString().slice(0, 10), end: new Date(DAYS[DAYS.length - 1]).toISOString().slice(0, 10), coins: UNI.U40.length, hist: UNI.HIST.length, delisted: delistInfo, fgDays: Object.keys(FG).length }, variants: {}, refs: {} };
const refs = btcRefs();
for (const [k, curve, tr] of [['BTC-Halten', refs.hold, []], ['BTC-Trend (MA200)', refs.trend, refs.trendTrades]]) { const m = metrics(curve, tr, curve.map(() => 1), curve.length, { slip: .0005 }); OUT.refs[k] = { m, eq: curve.filter((_, i) => i % 7 === 0) } }
let A_blocks = [], A_trades = [];
for (const [code, name, uni, sigKind, cfg, modelSrc] of VARIANTS) { const t1 = Date.now(); const r = simulate(code, uni, sigKind, cfg, modelSrc); const m = metrics(r.eq, r.st.trades, r.gross, r.invested, cfg);
  m.byCoin = byGroup(r.st.trades, t => t.sym); m.byPhase = byGroup(r.st.trades, t => { const u = btcUpAt(t.t0); return u == null ? '?' : u ? 'BTC über MA200' : 'BTC unter MA200' }); m.byYearTrades = byGroup(r.st.trades, t => new Date(t.t1).getUTCFullYear());
  OUT.variants[code] = { name, uni, m, eq: r.eq.filter((_, i) => i % 7 === 0 || i === r.eq.length - 1) };
  if (code === 'A') { A_blocks = r.blocks; A_trades = r.st.trades }
  { const tr = r.st.trades, sumEff = tr.reduce((a, t) => a + t.eff, 0), coins = Object.entries(m.byCoin).sort((a, b) => b[1].eff - a[1].eff), top3 = coins.slice(0, 3).reduce((a, c) => a + c[1].eff, 0);
    const effs = tr.map(t => t.eff).sort((a, b) => b - a), top5p = effs.slice(0, Math.ceil(effs.length * .05)).reduce((a, b) => a + b, 0);
    m.conc = { sumEff, top3Coins: coins.slice(0, 3).map(c => c[0]), top3Share: sumEff ? top3 / sumEff : null, withoutTop3: sumEff - top3, top5pctTrades: top5p, withoutTop5pct: sumEff - top5p };
    if (code === 'V2') { OUT.tradesV2 = tr.map(t => [t.sym, t.side, t.t0, t.t1, +t.eff.toFixed(5), t.risk ? +(t.eff / t.risk).toFixed(3) : 0]) }
    if (code === 'B') { OUT.tradesB = tr.map(t => [t.sym, t.side, t.t0, t.t1, +t.eff.toFixed(5), t.risk ? +(t.eff / t.risk).toFixed(3) : 0]) } }
  log(code.padEnd(8) + ' CAGR ' + (m.cagr * 100).toFixed(1).padStart(6) + ' % · MaxDD ' + (m.dd * 100).toFixed(1) + ' % · Sharpe ' + m.sharpe.toFixed(2) + ' · Trades ' + m.trades + ' · Ø ' + m.expR.toFixed(3) + ' R [' + m.ciR.map(x => x.toFixed(2)).join('; ') + '] · ' + name + ' (' + Math.round((Date.now() - t1) / 1000) + ' s)') }

// ---------- Filter-Diagnose: blockierte Signale von A mit virtuellem Vergleichstrade (gleiche Regeln) ----------
function virtual(b) { const B = DATA[b.sym], i = IDX[b.sym].get(b.t); if (i == null || i + 1 >= B.length) return null; const e = B[i + 1].o, atr = b.atr, d = b.dir, slp = CAND.slip + FEE;
  let sl = e - d * SL * atr, be = false; for (let k = i + 1; k < Math.min(B.length, i + 1 + 60); k++) { const x = B[k];
    if (k > i + 1 || true) { if (d > 0 ? x.l <= sl : x.h >= sl) { const px = d > 0 ? Math.min(k === i + 1 ? e : x.o, sl) : Math.max(k === i + 1 ? e : x.o, sl); return (d * (px - e) / e - 2 * slp) / (SL * atr / e + 2 * slp) } }
    if (!be && (d > 0 ? x.h - e : e - x.l) >= atr * CAND.beAt) { sl = e * (1 + d * 2 * FEE); be = true }
    if (be) { const ns = d > 0 ? x.h - CAND.trail * atr : x.l + CAND.trail * atr; if (d > 0 ? ns > sl : ns < sl) sl = ns } }
  const k = Math.min(B.length - 1, i + 60); return (d * (B[k].c - e) / e - 2 * slp) / (SL * atr / e + 2 * slp) }
const fil = {}; const blockCsv = ['zeit,coin,richtung,filter,grund,modell,virtuelles_R'];
for (const b of A_blocks) { const f = /Markt/.test(b.why) ? 'BTC-200-T.-Filter' : /Stimmung/.test(b.why) ? 'Angst/Gier' : /Risiko/.test(b.why) ? 'Volatilität' : /Quant/.test(b.why) ? 'Trend-Agent' : /News/.test(b.why) ? 'News' : /Gebühren/.test(b.why) ? 'Gebühren-Filter' : /wild/.test(b.why) ? 'Wilder Markt' : 'Sonstiges';
  const v = virtual(b); const a = fil[f] = fil[f] || { n: 0, R: 0, w: 0, long: 0 }; if (v != null) { a.n++; a.R += v; if (v > 0) a.w++; if (b.dir > 0) a.long++ }
  blockCsv.push([new Date(b.t).toISOString().slice(0, 10), b.sym, b.dir > 0 ? 'long' : 'short', f, '"' + b.why.replace(/"/g, "'") + '"', 'U40-' + new Date(b.t).getUTCFullYear(), v == null ? '' : v.toFixed(3)].join(',')) }
OUT.filters = fil; const takenR = A_trades.length ? A_trades.reduce((a, t) => a + (t.risk ? t.eff / t.risk : 0), 0) / A_trades.length : 0;
log('\nFilter-Diagnose (Variante A): virtuelles Ø R der blockierten Signale vs. Ø R der ausgeführten Trades (' + takenR.toFixed(3) + ' R)');
for (const [f, a] of Object.entries(fil)) log('  ' + f.padEnd(20) + ' blockiert ' + String(a.n).padStart(4) + ' · virtuell Ø ' + (a.n ? (a.R / a.n).toFixed(3) : '-') + ' R · Treffer ' + (a.n ? (a.w / a.n * 100).toFixed(0) : '-') + ' %');
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/audit.json', JSON.stringify(OUT)); fs.writeFileSync('out/blocked_A.csv', blockCsv.join('\n'));
fs.writeFileSync('out/trades_A.csv', ['coin,richtung,einstieg_zeit,ausstieg_zeit,einstieg,ausstieg,positionswert,risiko,ergebnis_konto,R,grund'].concat(A_trades.map(t => [t.sym, t.side > 0 ? 'long' : 'short', new Date(t.t0).toISOString().slice(0, 10), new Date(t.t1).toISOString().slice(0, 10), t.e, t.x, t.size, t.risk, t.eff, t.risk ? (t.eff / t.risk).toFixed(3) : '', t.why].join(','))).join('\n'));
log('\nLaufzeit ' + Math.round((Date.now() - T0) / 1000) + ' s'); fs.writeFileSync('out/audit.txt', LOG.join('\n'));
