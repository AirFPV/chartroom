// Klärungslauf zum Audit (6.12.2026) – gleiche Daten-, Modell- und Simulationslogik wie bot/audit.mjs, aber:
// - fester Endtermin 5.12.2026, damit die Zahlen mit dem Audit vergleichbar bleiben
// - Gegencheck A0-ref mit dem eingefrorenen Originalcode des bisherigen Bots (bot/frozen/legacy-1.0 = Branch referenz-v1)
// - Frage 1: Nachrechnung der Zeitmaschine (7 %) und derselben Methode mit den Audit-Modellen
// - Frage 2: vollständige Tabelle aller Varianten inkl. Kosten in CHF, längster Verlustphase, Not-Aus-Tagen
// - Frage 5: v2 gegen v2 + Lernmodell (C2) bei gleichem Risiko, Risiko-/Kostenleiter, Leave-one-out, Top-Trades, Bootstrap
// - NEU: 40 vorab festgelegte, nie zuvor benutzte Coins (einzige Daten, die bei der Entwicklung unberührt waren – Zeitraum aber nicht)
// Start: node --max-old-space-size=8000 bot/clarify.mjs   (GitHub Actions: .github/workflows/clarify.yml → Branch clarify-result)
import fs from 'fs';
import { execSync } from 'child_process';
globalThis.window = globalThis;
await import('../core.js');
const C0 = globalThis.CR_CORE;
const { featVec, outcome, predict, detect, TP, SL, MAXH, FEATS } = C0;
const LIVE = JSON.parse(fs.readFileSync(new URL('../model.json', import.meta.url)));
const { stepMulti, closePos } = await import('./engine.mjs');
// Eingefrorener Originalcode des bisherigen Bots (Branch referenz-v1, Commit 1353016) für den Gegencheck A0-ref
{ const keep = globalThis.CR_CORE; await import('./frozen/legacy-1.0/core.js'); globalThis.C_OLD = globalThis.CR_CORE; globalThis.CR_CORE = keep }
const C_OLD = globalThis.C_OLD, ENG_OLD = await import('./frozen/legacy-1.0/engine.mjs');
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
// NEU: vorab festgelegte Coins, die in KEINEM früheren Skript oder Commit vorkamen (geprüft per git log -S am 6.12.2026).
// Achtung: nur heute noch gelistete Coins → Überlebens-Verzerrung nach oben; gleicher Zeitraum wie U40 (Markt korreliert).
const NEU = SMOKE ? ['QNTUSDT','CHZUSDT'] : ['QNTUSDT','FLOWUSDT','CHZUSDT','KAVAUSDT','GALAUSDT','APEUSDT','DYDXUSDT','1INCHUSDT','SNXUSDT','ZRXUSDT','ENSUSDT','LRCUSDT','ROSEUSDT','CFXUSDT','KSMUSDT','IOTXUSDT','CELOUSDT','ANKRUSDT','BATUSDT','ENJUSDT','SUSHIUSDT','STORJUSDT','WOOUSDT','MINAUSDT','JASMYUSDT','GMXUSDT','LDOUSDT','IMXUSDT','STXUSDT','SEIUSDT','TIAUSDT','WLDUSDT','JUPUSDT','ENAUSDT','PENDLEUSDT','WIFUSDT','BONKUSDT','FLOKIUSDT','ORDIUSDT','RENDERUSDT'];
const END = Date.UTC(2026, 11, 5); // fester Endtermin = Audit vom 5.12.2026 (spätere Kerzen werden ignoriert)
const DATA = {}, UNI = { U40: [], HIST: [], NEU: [] }, delistInfo = [];
for (const s of COINS) { const B = await api(s); if (B.length > 300) { DATA[s] = B; UNI.U40.push(s); UNI.HIST.push(s) } }
for (const s of [...new Set(DELISTED)]) { if (DATA[s]) continue; let B = await api(s), src = 'API'; if (B.length < 300) { B = await archive(s); src = 'Archiv' }
  if (B.length > 300) { DATA[s] = B; UNI.HIST.push(s); const dead = Date.now() - B[B.length - 1].t > 30 * 864e5; delistInfo.push(s + ': ' + B.length + ' Tage, ' + (dead ? 'DELISTET, ' : 'noch gehandelt, ') + new Date(B[0].t).toISOString().slice(0, 10) + '–' + new Date(B[B.length - 1].t).toISOString().slice(0, 10) + ', ' + src) } }
log('Coins U40: ' + UNI.U40.length + ' · zusätzliche historische/delistete Coins: ' + (UNI.HIST.length - UNI.U40.length));
for (const d of delistInfo) log('  + ' + d);
for (const s of NEU) { const B = (await api(s)).filter(b => b.t <= END + 864e5); if (B.length > 300) { DATA[s] = B; UNI.NEU.push(s) } }
log('NEU-Coins mit > 300 Tagen: ' + UNI.NEU.length + ' von ' + NEU.length + ' (' + UNI.NEU.join(', ') + ')');
for (const s in DATA) DATA[s] = DATA[s].filter(b => b.t <= END + 864e5); // Kerze nach END nur als Eröffnungskurs des Folgetags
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
const DAYS = DATA.BTCUSDT.map(b => b.t).filter(t => t >= START && t <= END);
function simulate(code, uni, sigKind, cfg, modelSrc, eng, symsOv) {
  const OLD = eng === 'old', C = OLD ? { ...C_OLD, detect: fastDetect } : { ...C0, detect: fastDetect, signal: SIG[sigKind] }, syms = symsOv || UNI[uni], SM = OLD ? ENG_OLD.stepMulti : stepMulti, CP = OLD ? ENG_OLD.closePos : closePos;
  const blocks = [];
  const st = { id: 'audit', sym: 'MULTI', multi: true, syms, status: 'running', capital: 1e4, equity: 1e4, peak: 1e4, trades: [], subs: {}, bt: true, barMs: 864e5, fgAt, ...cfg,
    onBlock: code === 'A' ? b => blocks.push(b) : undefined };
  const eq = [], gross = []; let invested = 0, haltDays = 0, rdd = 0, haltFrom = null;
  for (const t of DAYS) { const y = new Date(t).getUTCFullYear(), M = modelSrc === 'live' ? LIVE : MODELS[uni === 'NEU' ? 'U40' : uni][y]; const data = {};
    for (const s of syms) { const j = IDX[s].get(t); if (j == null || j < 260) continue; const B = DATA[s]; data[s] = B.slice(j - WIN + 1 < 0 ? 0 : j - WIN + 1, j + 1).concat([B[j + 1] || B[j]]) }
    if (!DATA.BTCUSDT || IDX.BTCUSDT.get(t) == null) continue; { const j = IDX.BTCUSDT.get(t), B = DATA.BTCUSDT; if (!data.BTCUSDT) data.BTCUSDT = B.slice(Math.max(0, j - WIN + 1), j + 1).concat([B[j + 1] || B[j]]) }
    const Mx = M || (/^trend(30|100|Long)?$/.test(sigKind) ? LIVE : null); if (Mx) SM(st, data, C, Mx, t + 864e5); if (st.halted) { haltDays++; if (!haltFrom) haltFrom = t } rdd = Math.max(rdd, 1 - st.equity / Math.max(st.peak || 1e4, st.equity));
    // Bewertung zum Tagesschluss (Mark-to-Market inkl. Ausstiegskosten)
    let open = 0, g = 0; for (const [s, v] of Object.entries(st.subs)) if (v && v.pos) { const j = IDX[s].get(t); if (j == null) continue; const c = DATA[s][j].c, p = v.pos; open += C0.tradeEff(p.side, p.size, p.e, c) - 2 * (cfg.slip || 0) * p.size; g += p.size }
    eq.push([t, st.equity * (1 + open)]); gross.push(g); if (g > 0) invested++ }
  // offene Positionen am Ende schliessen
  for (const [s, v] of Object.entries(st.subs)) if (v && v.pos) { const B = DATA[s]; let j = B.length - 1; while (j > 0 && B[j].t > END) j--; const w = { ...st, sym: s, pos: v.pos, trades: st.trades }; CP(w, B[j].c, B[j].t, 'Ende', OLD ? C_OLD : C0); st.equity = w.equity; v.pos = null }
  return { st, eq, gross, invested, blocks, haltDays, rdd, haltFrom } }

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
// ---------- Zusatz-Kennzahlen ----------
function underwater(eq) { let pk = eq[0][1], pkI = 0, best = 0, bF = 0, bT = 0; for (let i = 0; i < eq.length; i++) { if (eq[i][1] >= pk) { pk = eq[i][1]; pkI = i } else if (i - pkI > best) { best = i - pkI; bF = pkI; bT = i } }
  const d = k => new Date(eq[k][0]).toISOString().slice(0, 10); return { days: Math.round((eq[bT][0] - eq[bF][0]) / 864e5), from: d(bF), to: d(bT), recovered: bT < eq.length - 1 } }
function costs(eq, trades, cfg) { const at = new Map(eq.map(x => [x[0], x[1]])); let fee = 0, slip = 0; for (const t of trades) { let e = at.get(t.t0); if (e == null) { const k = eq.findIndex(x => x[0] >= t.t0); e = k >= 0 ? eq[k][1] : eq[eq.length - 1][1] } fee += e * t.size * 2 * FEE; slip += e * t.size * 2 * (cfg.slip || 0) } return { fee, slip } }
function winCAGR(eq, a, b) { const s = eq.filter(x => x[0] >= a && x[0] <= b); if (s.length < 2) return null; const y = (s[s.length - 1][0] - s[0][0]) / 864e5 / 365; return { cagr: Math.pow(s[s.length - 1][1] / s[0][1], 1 / y) - 1, total: s[s.length - 1][1] / s[0][1] - 1, from: new Date(s[0][0]).toISOString().slice(0, 10), to: new Date(s[s.length - 1][0]).toISOString().slice(0, 10) } }
const iso = t => new Date(t).toISOString().slice(0, 10);

// ---------- Varianten ----------
const V2C = { ...CAND, team: false, bear: false, noPause: true, ddStop: .15 };
const OLDCFG = { tf: '1D', mode: 'strong', trail: 2, beAt: 2, noLearn: true, team: true, bear: true, conv: 2, maxOpen: 5, maxHeat: .06, maxSide: 3 }; // = Einstellungen des alten 1D-Bots (tunedFor('1D') in referenz-v1)
const EXTRA = [
  ['A0-ref', 'Gegencheck: bisheriger Bot, eingefrorener Originalcode referenz-v1', 'U40', 'model', OLDCFG, null, 'old'],
  ['C2', 'v2 + Lernmodell-Filter (sonst identisch mit v2, 0.5 % Risiko)', 'U40', 'trendModel', V2C],
  ['V2-r35', 'v2 mit 0.35 % Risiko je Trade', 'U40', 'trend', { ...V2C, fixedRisk: .0035 }],
  ['V2-r75', 'v2 mit 0.75 % Risiko je Trade', 'U40', 'trend', { ...V2C, fixedRisk: .0075 }],
  ['V2-r100', 'v2 mit 1.0 % Risiko je Trade', 'U40', 'trend', { ...V2C, fixedRisk: .01 }],
  ['C2-r75', 'C2 mit 0.75 % Risiko je Trade', 'U40', 'trendModel', { ...V2C, fixedRisk: .0075 }],
  ['C2-r100', 'C2 mit 1.0 % Risiko je Trade', 'U40', 'trendModel', { ...V2C, fixedRisk: .01 }],
  ['C2-c25', 'C2 Kosten 0.25 % je Seite', 'U40', 'trendModel', { ...V2C, slip: .0015 }],
  ['V2-c40', 'v2 Kosten 0.40 % je Seite', 'U40', 'trend', { ...V2C, slip: .003 }],
  ['C2-c40', 'C2 Kosten 0.40 % je Seite', 'U40', 'trendModel', { ...V2C, slip: .003 }],
  ['V2-c60', 'v2 Kosten 0.60 % je Seite', 'U40', 'trend', { ...V2C, slip: .005 }],
  ['C2-c60', 'C2 Kosten 0.60 % je Seite', 'U40', 'trendModel', { ...V2C, slip: .005 }],
  ['V2-neu', 'v2 auf 40 nie benutzten Coins (NEU)', 'NEU', 'trend', V2C],
  ['C2-neu', 'C2 auf NEU (Modell nur mit U40-Coins trainiert)', 'NEU', 'trendModel', V2C],
  ['A0-neu', 'bisheriger Bot auf NEU', 'NEU', 'model', LEGACY],
  ['V2-neu-x', 'v2 auf NEU ohne Not-Aus (zeigt den Effekt des Not-Aus)', 'NEU', 'trend', { ...V2C, ddStop: 0 }],
  ['C2-neu-x', 'C2 auf NEU ohne Not-Aus', 'NEU', 'trendModel', { ...V2C, ddStop: 0 }],
  ['V2-x', 'v2 ohne Not-Aus (U40)', 'U40', 'trend', { ...V2C, ddStop: 0 }]];
log('NEU-Coins ab: ' + UNI.NEU.map(s => s.replace('USDT', '') + ' ' + iso(DATA[s][0].t)).join(', '));
const ALLV = VARIANTS.concat(EXTRA);
const OUT = { meta: { start: iso(DAYS[0]), end: iso(DAYS[DAYS.length - 1]), coins: UNI.U40.length, hist: UNI.HIST.length, neu: UNI.NEU, fee: FEE, delisted: delistInfo }, variants: {}, refs: {} };
const refs = btcRefs();
for (const [k, curve, tr] of [['BTC-Halten', refs.hold.filter(x => x[0] <= END), []], ['BTC-Trend (MA200)', refs.trend.filter(x => x[0] <= END), refs.trendTrades]]) { const m = metrics(curve, tr, curve.map(() => 1), curve.length, { slip: .0005 }); m.uw = underwater(curve); OUT.refs[k] = { m } }
const RUN = {}, csv = [['code', 'name', 'universum', 'coins', 'start', 'ende', 'erster_trade', 'letzter_trade', 'cagr', 'gesamt', 'max_drawdown', 'dd_von', 'dd_bis', 'dd_dauer_tage', 'laengste_verlustphase_tage', 'verlustphase_von', 'verlustphase_bis', 'trades', 'trefferquote', 'erwartung_R', 'R_ki_unten', 'R_ki_oben', 'investiert_anteil_tage', 'brutto_investiert_mittel', 'umschlag_pa', 'gebuehren_chf', 'slippage_chf', 'kosten_chf', 'kosten_pct_pa', 'kosten_je_seite', 'notaus_tage', 'max_realisierter_dd', 'volatilitaet', 'sharpe', 'calmar', 'endkapital'].join(',')];
for (const [code, name, uni, sigKind, cfg, modelSrc, eng] of ALLV) { const r = simulate(code, uni, sigKind, cfg, modelSrc, eng); const m = metrics(r.eq, r.st.trades, r.gross, r.invested, cfg);
  m.uw = underwater(r.eq); const c = costs(r.eq, r.st.trades, cfg); m.feeCHF = c.fee; m.slipCHF = c.slip; m.haltDays = r.haltDays; m.haltFrom = r.haltFrom ? iso(r.haltFrom) : null; m.realDD = r.rdd; m.costSide = FEE + (cfg.slip || 0);
  const tr = r.st.trades; m.first = tr.length ? iso(Math.min(...tr.map(t => t.t0))) : null; m.last = tr.length ? iso(Math.max(...tr.map(t => t.t1))) : null;
  m.byCoin = byGroup(tr, t => t.sym); m.w2021 = winCAGR(r.eq, Date.UTC(2021, 0, 1), Date.UTC(2026, 10, 30));
  RUN[code] = { r, m, cfg }; OUT.variants[code] = { name, uni, m: { ...m, byCoin: undefined }, eq: r.eq.filter((_, i) => i % 7 === 0 || i === r.eq.length - 1) };
  const yrs = (r.eq[r.eq.length - 1][0] - r.eq[0][0]) / 864e5 / 365;
  csv.push([code, '"' + name + '"', uni, (UNI[uni] || []).length, iso(r.eq[0][0]), iso(r.eq[r.eq.length - 1][0]), m.first || '', m.last || '', m.cagr.toFixed(4), (m.final / 1e4 - 1).toFixed(4), m.dd.toFixed(4), m.ddFrom, m.ddTo, m.ddLen, m.uw.days, m.uw.from, m.uw.to, m.trades, m.hit.toFixed(3), m.expR.toFixed(3), m.ciR[0].toFixed(3), m.ciR[1].toFixed(3), m.invested.toFixed(3), m.grossAvg.toFixed(3), m.turnover.toFixed(2), c.fee.toFixed(0), c.slip.toFixed(0), (c.fee + c.slip).toFixed(0), ((c.fee + c.slip) / 1e4 / yrs).toFixed(4), m.costSide.toFixed(4), r.haltDays, r.rdd.toFixed(4), m.vol.toFixed(4), m.sharpe.toFixed(2), m.calmar.toFixed(2), m.final.toFixed(0)].join(','));
  log(code.padEnd(8) + ' CAGR ' + (m.cagr * 100).toFixed(1).padStart(6) + ' % · MaxDD ' + (m.dd * 100).toFixed(1) + ' % · Trades ' + m.trades + ' · Ø ' + m.expR.toFixed(3) + ' R [' + m.ciR.map(x => x.toFixed(2)).join('; ') + '] · Kosten ' + (c.fee + c.slip).toFixed(0) + ' CHF · Not-Aus-Tage ' + r.haltDays + ' · max. realisierter DD ' + (r.rdd * 100).toFixed(1) + ' % · ' + name) }

// ---------- Frage 1: woher kamen die 7 %? ----------
const rngF = s0 => { let s = s0; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 } };
function zeitmaschine(months, t, cap = 13, N = 10000) { const M = months.map(k => t[k] || []), rnd = rngF(19), res = [];
  for (let k = 0; k < N; k++) { let e = 1; for (let m = 0; m < 12; m++) { let tr = M[Math.floor(rnd() * M.length)]; if (tr.length > cap) { const c = tr.slice(); for (let j = c.length - 1; j > 0; j--) { const q = Math.floor(rnd() * (j + 1)); [c[j], c[q]] = [c[q], c[j]] } tr = c.slice(0, cap) } for (const x of tr) e *= 1 + x } res.push(e - 1) }
  res.sort((a, b) => a - b); return { median: res[N >> 1], p10: res[Math.floor(N * .1)], p90: res[Math.floor(N * .9)] } }
function chrono(months, t, cap) { let e = 1; const rnd = rngF(7); for (const k of months) { let tr = (t[k] || []).slice(); if (cap && tr.length > cap) { for (let j = tr.length - 1; j > 0; j--) { const q = Math.floor(rnd() * (j + 1)); [tr[j], tr[q]] = [tr[q], tr[j]] } tr = tr.slice(0, cap) } for (const x of tr) e *= 1 + x } return { total: e - 1, cagr: Math.pow(e, 12 / months.length) - 1 } }
const Q1 = {};
{ const W = JSON.parse(fs.readFileSync(new URL('./wf-trades.json', import.meta.url))); const n = W.months.reduce((a, k) => a + (W.t[k] || []).length, 0);
  Q1.orig = { src: W.src, months: W.months.length, from: W.months[0], to: W.months[W.months.length - 1], trades: n, zm: zeitmaschine(W.months, W.t), chronoCap: chrono(W.months, W.t, 13), chronoAll: chrono(W.months, W.t, 0) };
  // gleiche Methode mit den Audit-Modellen (fester Seed): jeder Coin eigenes Konto, keine Portfolio-Limits
  const months = W.months, t = {}; let nn = 0;
  for (const s of UNI.U40) { const r = simulate('solo', 'U40', 'model', { ...LEGACY }, null, null, [s]); for (const x of r.st.trades) { const k = new Date(x.t1).toISOString().slice(0, 7); if (!months.includes(k)) continue; (t[k] = t[k] || []).push(x.eff); nn++ } }
  Q1.solo = { trades: nn, zm: zeitmaschine(months, t), chronoCap: chrono(months, t, 13), chronoAll: chrono(months, t, 0) };
  Q1.a0window = RUN.A0.m.w2021; Q1.a0full = { cagr: RUN.A0.m.cagr, total: RUN.A0.m.final / 1e4 - 1 };
  Q1.a0years = RUN.A0.m.yr; Q1.models = Object.fromEntries(YEARS.map(y => [y, MODELS.U40[y] ? MODELS.U40[y].lr.th : null]));
  log('\nFrage 1 – Zeitmaschine (Original wf-trades.json, ' + Q1.orig.from + '…' + Q1.orig.to + ', ' + n + ' Trades): Median ' + (Q1.orig.zm.median * 100).toFixed(1) + ' %, chronologisch mit Deckel ' + (Q1.orig.chronoCap.cagr * 100).toFixed(1) + ' %/J, ohne Deckel ' + (Q1.orig.chronoAll.cagr * 100).toFixed(1) + ' %/J');
  log('  gleiche Methode mit Audit-Modellen: Median ' + (Q1.solo.zm.median * 100).toFixed(1) + ' % · chronologisch ' + (Q1.solo.chronoCap.cagr * 100).toFixed(1) + ' %/J · A0 Portfolio 2021-01…2026-11 ' + (Q1.a0window.cagr * 100).toFixed(1) + ' %/J · A0 2019–2026 ' + (Q1.a0full.cagr * 100).toFixed(1) + ' %/J') }
OUT.q1 = Q1;

// ---------- Frage 5: v2 gegen Lernmodell ----------
const Q5 = {};
{ // a) Jahr für Jahr
  Q5.years = Object.fromEntries(Object.keys(RUN.V2.m.yr).map(y => [y, { v2: RUN.V2.m.yr[y], c2: RUN.C2.m.yr[y], diff: RUN.V2.m.yr[y] - RUN.C2.m.yr[y] }]));
  // b) Monats-Block-Bootstrap der Renditedifferenz
  const mon = eq => { const o = {}; for (const [t, v] of eq) o[new Date(t).toISOString().slice(0, 7)] = v; const k = Object.keys(o).sort(); const r = {}; for (let i = 1; i < k.length; i++) r[k[i]] = Math.log(o[k[i]] / o[k[i - 1]]); return r };
  const a = mon(RUN.V2.r.eq), b = mon(RUN.C2.r.eq), ks = Object.keys(a).filter(k => b[k] != null), d = ks.map(k => a[k] - b[k]), rnd = rngF(42), N = 10000, res = [];
  for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < d.length; j += 3) { const st = Math.floor(rnd() * (d.length - 2)); s += d[st] + d[st + 1] + d[st + 2] } res.push(s / (Math.ceil(d.length / 3) * 3) * 12) }
  res.sort((x, y) => x - y); Q5.boot = { months: d.length, meanPA: d.reduce((x, y) => x + y, 0) / d.length * 12, lo: res[N * .025], hi: res[N * .975], pV2better: res.filter(x => x > 0).length / N };
  // c) Ohne einzelne Coins (Leave-one-out)
  Q5.loo = []; for (const s of UNI.U40) { const syms = UNI.U40.filter(x => x !== s); const rv = simulate('loo', 'U40', 'trend', V2C, null, null, syms), rc = simulate('loo', 'U40', 'trendModel', V2C, null, null, syms);
    const mv = metrics(rv.eq, rv.st.trades, rv.gross, rv.invested, V2C), mc = metrics(rc.eq, rc.st.trades, rc.gross, rc.invested, V2C); Q5.loo.push({ ohne: s, v2: mv.cagr, c2: mc.cagr, v2dd: mv.dd, c2dd: mc.dd }) }
  // d) Ohne die besten Trades
  const top = (tr, k) => { const e = tr.map(t => t.eff).sort((x, y) => y - x), R = tr.map(t => t.risk ? t.eff / t.risk : 0).sort((x, y) => y - x); const s = a => a.reduce((x, y) => x + y, 0); return { k, effSum: s(e.slice(k)), Rsum: s(R.slice(k)) } };
  Q5.top = [0, 1, 5, 10, 20, 40].map(k => ({ k, v2: top(RUN.V2.r.st.trades, k), c2: top(RUN.C2.r.st.trades, k) }));
  // e) Was das Modell aussortiert: v2-Trades, die C2 abgelehnt hätte
  const acc = [], rej = []; for (const t of RUN.V2.r.st.trades) { const B = DATA[t.sym], i = IDX[t.sym].get(t.t0); const M = MODELS.U40[new Date(t.t0).getUTCFullYear()]; if (i == null || !M) continue;
    const s = SIG.trendModel(M, RF[t.sym] ? sliceR(RF[t.sym], 0, i + 1) : detect(B.slice(0, i + 1)), B, i, 'crypto', 'day'); const R = t.risk ? t.eff / t.risk : 0; (s ? acc : rej).push(R) }
  const st = a => { const n = a.length, m = a.reduce((x, y) => x + y, 0) / Math.max(1, n), sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, n - 1)); return { n, m, lo: m - 1.96 * sd / Math.sqrt(Math.max(1, n)), hi: m + 1.96 * sd / Math.sqrt(Math.max(1, n)), sd } };
  const A = st(acc), Rj = st(rej), se = Math.sqrt(A.sd ** 2 / Math.max(1, A.n) + Rj.sd ** 2 / Math.max(1, Rj.n)); Q5.filter = { accepted: A, rejected: Rj, diff: A.m - Rj.m, lo: A.m - Rj.m - 1.96 * se, hi: A.m - Rj.m + 1.96 * se };
  const lo = Q5.loo; log('\nFrage 5 – v2 vs. C2: Monats-Bootstrap Differenz ' + (Q5.boot.meanPA * 100).toFixed(1) + ' %/J [' + (Q5.boot.lo * 100).toFixed(1) + '; ' + (Q5.boot.hi * 100).toFixed(1) + '] · v2 besser in ' + (Q5.boot.pV2better * 100).toFixed(0) + ' % der Stichproben');
  log('  Leave-one-out: v2 ' + (Math.min(...lo.map(x => x.v2)) * 100).toFixed(1) + '…' + (Math.max(...lo.map(x => x.v2)) * 100).toFixed(1) + ' % · C2 ' + (Math.min(...lo.map(x => x.c2)) * 100).toFixed(1) + '…' + (Math.max(...lo.map(x => x.c2)) * 100).toFixed(1) + ' % · v2 > C2 in ' + lo.filter(x => x.v2 > x.c2).length + '/' + lo.length);
  log('  Modell-Filter auf v2-Trades: angenommen ' + A.n + ' Ø ' + A.m.toFixed(3) + ' R · abgelehnt ' + Rj.n + ' Ø ' + Rj.m.toFixed(3) + ' R · Differenz ' + Q5.filter.diff.toFixed(3) + ' [' + Q5.filter.lo.toFixed(3) + '; ' + Q5.filter.hi.toFixed(3) + ']') }
OUT.q5 = Q5;

// ---------- Ausgabe ----------
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/clarify.json', JSON.stringify(OUT)); fs.writeFileSync('out/varianten.csv', csv.join('\n'));
fs.writeFileSync('out/leave_one_out.csv', ['ohne_coin,v2_cagr,c2_cagr,v2_dd,c2_dd'].concat(Q5.loo.map(x => [x.ohne, x.v2.toFixed(4), x.c2.toFixed(4), x.v2dd.toFixed(4), x.c2dd.toFixed(4)].join(','))).join('\n'));
for (const k of ['A0', 'A0-ref', 'V2', 'C2', 'V2-neu', 'C2-neu']) fs.writeFileSync('out/trades_' + k + '.csv', ['coin,richtung,signal_tag,ausstieg_tag,einstieg,ausstieg,positionswert,risiko,ergebnis_konto,R,grund'].concat(RUN[k].r.st.trades.map(t => [t.sym, t.side > 0 ? 'long' : 'short', iso(t.t0), iso(t.t1), t.e, t.x, t.size, t.risk, t.eff, t.risk ? (t.eff / t.risk).toFixed(3) : '', '"' + (t.why || '') + '"'].join(','))).join('\n'));
log('\nLaufzeit ' + Math.round((Date.now() - T0) / 1000) + ' s'); fs.writeFileSync('out/clarify.txt', LOG.join('\n'));
