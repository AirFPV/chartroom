// Forschungsvariante zu v2 (Paper-Trading, keine echten Orders). Die eingefrorenen Versionen in bot/frozen/ bleiben unberührt.
// Schritt 1 (MODE=diag): Long/Short-Beiträge, tatsächliche Short-Kosten (Funding der USDT-Perpetuals), historisch korrekte Coin-Auswahl.
// Schritt 2 (MODE=test): höchstens drei VORAB festgelegte Änderungen aus bot/research-prereg.json, gleiches Risikobudget.
// Historisch korrekte Coin-Auswahl ("PIT"): Kandidaten = alle USDT-Spot-Paare, die Binance je im öffentlichen Archiv geführt hat
// (inkl. später delisteter); jeden Monat die 40 mit dem höchsten Ø-Handelsvolumen der letzten 90 Tage, nur mit Daten bis zum Vortag.
// Auswahl "IND": dieselbe Regel ohne die 40 Entwicklungs-Coins (U40). Achtung: seit 6.12.2026 (Wahl von r1-0) bereits zur Auswahl verwendet, nicht mehr unberührt.
// Start: MODE=diag node --max-old-space-size=12000 bot/research.mjs   (GitHub Actions: .github/workflows/research.yml → Branch research-result)
import fs from 'fs';
import { execSync } from 'child_process';
globalThis.window = globalThis;
await import('../core.js');
const C0 = globalThis.CR_CORE;
const { detect } = C0;
const LIVE = JSON.parse(fs.readFileSync(new URL('../model.json', import.meta.url)));
const { stepMulti, closePos } = await import('./engine.mjs');
const MODE = process.env.MODE || 'diag', SMOKE = !!process.env.SMOKE;
const LOG = []; const log = m => { LOG.push(m); console.log(m) };
const T0 = Date.now(), START = Date.UTC(2019, 0, 1), END = Date.UTC(2026, 11, 5), WIN = 320, FEE = .001;
const iso = t => new Date(t).toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const U40 = ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];

// ---------- Archiv-Liste (S3) ----------
async function s3list(prefix) { const out = { dirs: [], keys: [] }; let marker = '';
  for (let k = 0; k < 50; k++) { let x = null; for (let a = 0; a < 3 && !x; a++) { try { const r = await fetch('https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=' + encodeURIComponent(prefix) + (marker ? '&marker=' + encodeURIComponent(marker) : '')); if (r.ok) x = await r.text() } catch (e) { await sleep(500) } }
    if (!x) break; for (const m of x.matchAll(/<Prefix>([^<]+)<\/Prefix>/g)) if (m[1] !== prefix) out.dirs.push(m[1]); for (const m of x.matchAll(/<Key>([^<]+)<\/Key>/g)) out.keys.push(m[1]);
    if (!/<IsTruncated>true/.test(x)) break; const nm = x.match(/<NextMarker>([^<]+)<\/NextMarker>/); marker = nm ? nm[1] : (out.keys[out.keys.length - 1] || out.dirs[out.dirs.length - 1]); }
  return out }
async function pool(items, n, fn) { const res = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; res[k] = await fn(items[k]) } })); return res }
fs.mkdirSync('/tmp/arc', { recursive: true });
async function zipCsv(url) { for (let a = 0; a < 3; a++) { try { const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) { await sleep(300); continue } const f = '/tmp/arc/' + Math.random().toString(36).slice(2) + '.zip'; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); const s = execSync('unzip -p ' + f).toString(); fs.unlinkSync(f); return s } catch (e) { await sleep(300) } } return null }

// ---------- Kandidaten ----------
const BADBASE = /(USD|^EUR|^GBP|^AUD|^TRY|^BRL|^RUB|^BIDR|^IDRT|^BVND|^NGN|^UAH|^ZAR|^PAXG|^XAUT|^WBTC|^WBETH|^BETH|BULL$|BEAR$|^(BTC|ETH|BNB|XRP|ADA|DOT|LINK|LTC|EOS|TRX|XLM|XTZ|YFI|FIL|SXP|UNI|AAVE|SUSHI|1INCH|BCH)(UP|DOWN)$)/;
const okSym = s => /^[A-Z0-9]{2,15}USDT$/.test(s) && !BADBASE.test(s.slice(0, -4)) || s === 'BTCUSDT';
let SYMS = (await s3list('data/spot/monthly/klines/')).dirs.map(d => d.split('/')[4]).filter(Boolean).filter(okSym);
if (SMOKE) SYMS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'LUNAUSDT', 'FTTUSDT', 'QNTUSDT', 'CHZUSDT'];
log('Kandidaten (USDT-Spot, je im Archiv, ohne Stablecoins/Hebel-Token): ' + SYMS.length);
async function api(sym) { let out = [], end = null; for (let p = 0; p < 4; p++) { let rows = null;
  for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + '/api/v3/klines?symbol=' + sym + '&interval=1d&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) continue; rows = await r.json(); break } catch (e) {} }
  if (!rows || !rows.length) break; out = rows.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] })).concat(out); end = +rows[0][0] - 1; if (rows.length < 1000) break; await sleep(30) } return out }
async function archive(sym) { const L = await s3list('data/spot/monthly/klines/' + sym + '/1d/'); const files = L.keys.filter(k => k.endsWith('.zip'));
  const rows = []; await pool(files, 8, async k => { const csv = await zipCsv('https://data.binance.vision/' + k); if (!csv) return; for (const line of csv.split('\n')) { const a = line.split(','); let t = +a[0]; if (!t) continue; if (t > 1e14) t = Math.round(t / 1000); rows.push({ t, o: +a[1], h: +a[2], l: +a[3], c: +a[4], q: +a[7] }) } });
  const m = new Map(); for (const r of rows) m.set(r.t, r); return [...m.values()].sort((a, b) => a.t - b.t) }
const DATA = {}; let nApi = 0, nArc = 0;
await pool(SYMS, 8, async s => { let B = await api(s), src = 'api'; if (!B.length || Date.now() - B[B.length - 1].t > 20 * 864e5 || B.length < 30) { const A = await archive(s); if (A.length > B.length) { B = A; src = 'arc' } }
  B = B.filter(b => b.t <= END + 864e5 && b.c > 0); if (B.length >= 300) { DATA[s] = B; src === 'api' ? nApi++ : nArc++ } });
log('Mit ≥ 300 Tageskerzen: ' + Object.keys(DATA).length + ' (API ' + nApi + ', Archiv ' + nArc + ')');
// Strukturbrüche (Neu-Stückelung, Neustart unter gleichem Kürzel, z. B. COCOS 2021, LUNA 2022): Tagesänderung über ×50 oder unter ÷50
// → die Reihe wird dort getrennt; der Teil davor endet wie ein Delisting (offene Positionen zum letzten Schlusskurs), der Teil danach ist ein neuer Coin.
const BREAKS = [], SEG = {}, BRK = [];
for (const s of Object.keys(DATA)) { const B = DATA[s]; const cuts = []; for (let i = 1; i < B.length; i++) if (Math.abs(Math.log(B[i].c / B[i - 1].c)) > Math.log(50)) cuts.push(i);
  if (!cuts.length) continue; let a = 0; cuts.concat([B.length]).forEach((c, k) => { const seg = B.slice(a, c); const name = c === B.length ? s : s.slice(0, -4) + '_' + (k + 1) + 'USDT'; if (seg.length >= 300 || c === B.length) DATA[name] = seg;
    if (c < B.length) { SEG[name] = { orig: s, breakT: B[c].t, pre: B[c - 1].c, post: B[c].c, post3: (B[c + 3] || B[c]).c }; BRK.push({ sym: s, segment: name, kept: seg.length >= 300, bars: seg.length, date: iso(B[c].t), pre: B[c - 1].c, post: B[c].c, ratio: B[c].c / B[c - 1].c, post3: (B[c + 3] || B[c]).c }) } a = c });
  if (DATA[s].length < 300) delete DATA[s]; BREAKS.push(s.replace('USDT', '') + ' ' + cuts.map(i => iso(B[i].t)).join('/')) }
log('Strukturbrüche getrennt: ' + (BREAKS.join(', ') || 'keine'));
const DEAD = new Set(Object.keys(DATA).filter(s => DATA[s][DATA[s].length - 1].t < END - 30 * 864e5));
log('Davon vor dem 5.11.2026 delistet/eingestellt: ' + DEAD.size);

// ---------- Indikatoren ----------
const RF = {}, POS = new Map(), IDX = {};
for (const s in DATA) { const B = DATA[s]; RF[s] = detect(B); IDX[s] = new Map(B.map((b, i) => [b.t, i])); B.forEach((b, i) => POS.set(b, { s, i })) }
const ma = (B, i, n) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += B[k].c; return s / n };
function sliceR(R, a, n) { const sl = k => R[k].slice(a, a + n); const occ = R.occ.filter(o => o.i >= a && o.i < a + n).map(o => ({ ...o, i: o.i - a, from: o.from - a }));
  return { C: sl('C'), m20: sl('m20'), m50: sl('m50'), rsi: sl('rsi'), atr: sl('atr'), occ, n, byBar: R.byBar.slice(a, a + n) } }
const fastDetect = bars => { const p = POS.get(bars[0]); return p ? sliceR(RF[p.s], p.i, bars.length) : detect(bars) };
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

const symOf = bars => { const p = POS.get(bars[0]); return p ? p.s : null };
const DAYS = DATA.BTCUSDT.map(b => b.t).filter(t => t >= START && t <= END);

// ---------- historisch korrekte Coin-Auswahl ----------
function lastIdx(s, t) { const B = DATA[s]; let lo = 0, hi = B.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (B[m].t < t) { r = m; lo = m + 1 } else hi = m - 1 } return r } // letzte Kerze VOR t
function rankAt(t, N, excl) { const c = []; for (const s in DATA) { if (excl && excl.has(s)) continue; const j = lastIdx(s, t); if (j < 260 || t - DATA[s][j].t > 3 * 864e5) continue; let q = 0; for (let k = j - 89; k <= j; k++) q += DATA[s][k].q || 0; c.push([s, q / 90]) }
  return c.sort((a, b) => b[1] - a[1]).slice(0, N).map(x => x[0]) }
const MONTHS = [...new Set(DAYS.map(t => iso(t).slice(0, 7)))];
// live-nah: wie der Paper-Bot zuerst die 150 Paare mit dem höchsten Volumen des Vortags, daraus Top 40 nach 90-Tage-Ø
function rankAtLive(t, N) { const c = []; for (const s in DATA) { const j = lastIdx(s, t); if (j < 0 || t - DATA[s][j].t > 3 * 864e5) continue; c.push([s, DATA[s][j].q || 0]) } const pre = new Set(c.sort((a, b) => b[1] - a[1]).slice(0, 150).map(x => x[0]));
  return rankAt(t, N, new Set(Object.keys(DATA).filter(s => !pre.has(s)))) }
const UNIV = { U40: {}, PIT: {}, IND: {}, PITLIVE: {} }; const exU = new Set(U40);
for (const m of MONTHS) { const t = Date.parse(m + '-01T00:00:00Z'); UNIV.U40[m] = U40.filter(s => DATA[s]); UNIV.PIT[m] = rankAt(t, 40); UNIV.IND[m] = rankAt(t, 40, exU); if (MODE === 'abc') UNIV.PITLIVE[m] = rankAtLive(t, 40) }
{ const ov = {}; for (const m of MONTHS) { const y = m.slice(0, 4); (ov[y] = ov[y] || []).push(UNIV.PIT[m].filter(s => exU.has(s)).length) }
  log('PIT-Auswahl: Anteil U40-Coins je Jahr (Ø von 40): ' + Object.entries(ov).map(([y, a]) => y + ' ' + (a.reduce((x, z) => x + z, 0) / a.length).toFixed(1)).join(' · '));
  for (const u of ['PIT', 'IND']) { const all = new Set(MONTHS.flatMap(m => UNIV[u][m])); log(u + ': ' + all.size + ' verschiedene Coins, davon später delistet ' + [...all].filter(s => DEAD.has(s)).length) } }

// ---------- Funding (Short-Kosten über USDT-Perpetuals) ----------
const used = new Set(MONTHS.flatMap(m => [...UNIV.PIT[m], ...UNIV.IND[m], ...UNIV.U40[m], ...(UNIV.PITLIVE[m] || [])]));
const PERPS = new Set((await s3list('data/futures/um/monthly/fundingRate/')).dirs.map(d => d.split('/')[5]).filter(Boolean));
const FUND = {}; // FUND[sym][yyyy-mm-dd] = Summe der Funding-Raten des Tages (positiv: Long zahlt Short)
await pool([...used], 6, async s => { const base = s.slice(0, -4), p = [s, '1000' + base + 'USDT', '1000000' + base + 'USDT', '1M' + base + 'USDT'].find(x => PERPS.has(x)); if (!p) return;
  const L = await s3list('data/futures/um/monthly/fundingRate/' + p + '/'); const day = {};
  await pool(L.keys.filter(k => k.endsWith('.zip')), 6, async k => { const csv = await zipCsv('https://data.binance.vision/' + k); if (!csv) return; for (const line of csv.split('\n')) { const a = line.split(','); const t = +a[0]; if (!t) continue; const v = +a[a.length - 1]; if (!isFinite(v)) continue; const d = iso(t); day[d] = (day[d] || 0) + v } });
  if (Object.keys(day).length) FUND[s] = { perp: p, day, first: Object.keys(day).sort()[0] } });
log('Funding-Daten für ' + Object.keys(FUND).length + ' von ' + used.size + ' benutzten Coins');
const perpAt = (s, t) => FUND[s] && iso(t) >= FUND[s].first;

// ---------- Simulation ----------
const V2 = { tf: '1D', mode: 'strong', trail: 2, beAt: 2, noLearn: true, team: false, bear: false, maxOpen: 5, maxHeat: .06, maxSide: 3, slip: .0005, fixedRisk: .005, noPause: true, ddStop: .15 };
function simulate(uni, cfg, opt = {}) {
  const stat = { blockedNoPerp: 0, fundPaid: 0, delistClose: 0, breakPos: [], closedOutside: 0, openOutsideDays: 0, gl: 0, gs: 0 }, fundBy = new Map();
  const L = opt.don || 50;
  const sig = (M, R, B, i) => { let s = C0.trendSignal(R, B, i, L); if (!s) return null;
    if (s.dir < 0 && opt.longOnly) return null;
    if (s.dir < 0 && opt.funding && !perpAt(symOf(B), B[i].t)) { stat.blockedNoPerp++; return null }
    if (opt.filter && !opt.filter(s, R, B, i)) return null; return s };
  const C = { ...C0, detect: fastDetect, signal: sig };
  const st = { id: 'r', sym: 'MULTI', multi: true, syms: [], status: 'running', capital: 1e4, equity: 1e4, peak: 1e4, trades: [], subs: {}, bt: true, barMs: 864e5, ...cfg };
  const eq = [], gross = []; let invested = 0, haltDays = 0, act = [], mon = '', pkM = 1e4, haltUntil = 0;
  for (const t of DAYS) { const m = iso(t).slice(0, 7); if (m !== mon) { mon = m; act = UNIV[uni][m] || [] }
    const open = Object.entries(st.subs).filter(([, v]) => v && v.pos).map(([k]) => k);
    // Delisting: keine Kerze mehr → zum letzten Schlusskurs schliessen
    for (const s of open) { const B = DATA[s]; if (B[B.length - 1].t < t) { const v = st.subs[s], w = { ...st, sym: s, pos: v.pos, trades: st.trades }; let px = B[B.length - 1].c, why = 'Delisting';
      if (SEG[s]) { const g = SEG[s], adverse = (v.pos.side > 0 && g.post < g.pre) || (v.pos.side < 0 && g.post > g.pre); if (opt.conservative && adverse) { px = g.post; why = 'Strukturbruch konservativ' } else why = 'Strukturbruch';
        stat.breakPos.push({ sym: s, side: v.pos.side, entry: v.pos.e, pre: g.pre, post: g.post, closedAt: px, R: v.pos.risk ? C0.tradeEff(v.pos.side, v.pos.size, v.pos.e, px) / v.pos.risk : null }) }
      closePos(w, px, B[B.length - 1].t, why, C0); st.equity = w.equity; st.peak = Math.max(st.peak, st.equity); v.pos = null; stat.delistClose++ } }
    const syms = [...new Set([...act, ...open])].filter(s => IDX[s].get(t) != null); st.syms = syms; const data = {};
    for (const s of syms) { const j = IDX[s].get(t); if (j < 260 && !st.subs[s]?.pos) continue; const B = DATA[s]; data[s] = B.slice(Math.max(0, j - WIN + 1), j + 1).concat([B[j + 1] || B[j]]) }
    const nT0 = st.trades.length; stepMulti(st, data, C, LIVE, t + 864e5); if (st.halted) haltDays++;
    for (const tr of st.trades.slice(nT0)) if (!act.includes(tr.sym)) stat.closedOutside++;
    for (const [s, v] of Object.entries(st.subs)) if (v && v.pos && !act.includes(s)) stat.openOutsideDays++;
    // Funding für Shorts (Perpetual): Short erhält positive, zahlt negative Funding-Raten; ab dem Tag nach dem Einstieg
    if (opt.funding) for (const [s, v] of Object.entries(st.subs)) { if (!v || !v.pos || v.pos.side > 0 || v.pos.t >= t) continue; const f = FUND[s] && FUND[s].day[iso(t)]; if (!f) continue;
      const amt = v.pos.size * f; st.equity *= 1 + amt; stat.fundPaid -= amt; const k = s + '|' + v.pos.t; fundBy.set(k, (fundBy.get(k) || 0) + amt) }
    let o = 0, g = 0; for (const [s, v] of Object.entries(st.subs)) if (v && v.pos) { const j = IDX[s].get(t); if (j == null) continue; const c = DATA[s][j].c, p = v.pos; o += C0.tradeEff(p.side, p.size, p.e, c) - 2 * (cfg.slip || 0) * p.size; g += p.size; if (p.side > 0) stat.gl += p.size; else stat.gs += p.size }
    const ev = st.equity * (1 + o); eq.push([t, ev]); gross.push(g); if (g > 0) invested++;
    if (opt.mtmHalt) { if (st.halted && t >= haltUntil) { st.halted = false; pkM = ev } else if (!st.halted) { pkM = Math.max(pkM, ev); if (ev / pkM - 1 <= -.15) { st.halted = true; haltUntil = t + 30 * 864e5 } } } }
  for (const [s, v] of Object.entries(st.subs)) if (v && v.pos) { const B = DATA[s]; let j = B.length - 1; while (j > 0 && B[j].t > END) j--; const w = { ...st, sym: s, pos: v.pos, trades: st.trades }; closePos(w, B[j].c, B[j].t, 'Ende', C0); st.equity = w.equity; v.pos = null }
  for (const tr of st.trades) tr.fund = fundBy.get(tr.sym + '|' + tr.t0) || 0; // Funding-Ertrag (+) / -Kosten (−) in Anteilen des Kontos
  const m = metrics(eq, st.trades, gross, invested, cfg); m.haltDays = haltDays; Object.assign(m, stat); m.avgLong = stat.gl / eq.length; m.avgShort = stat.gs / eq.length; m.uw = underwater(eq); m.eqM = eq.filter((_, i) => i % 7 === 0 || i === eq.length - 1);
  return { m, trades: st.trades, eq } }
function underwater(eq) { let pk = eq[0][1], pkI = 0, best = 0, bF = 0, bT = 0; for (let i = 0; i < eq.length; i++) { if (eq[i][1] >= pk) { pk = eq[i][1]; pkI = i } else if (i - pkI > best) { best = i - pkI; bF = pkI; bT = i } }
  return { days: Math.round((eq[bT][0] - eq[bF][0]) / 864e5), from: iso(eq[bF][0]), to: iso(eq[bT][0]), recovered: bT < eq.length - 1 } }
const ci = a => { const n = a.length, mu = n ? a.reduce((x, y) => x + y, 0) / n : 0, sd = n > 1 ? Math.sqrt(a.reduce((x, y) => x + (y - mu) ** 2, 0) / (n - 1)) : 0; return { n, mean: mu, lo: mu - 1.96 * sd / Math.sqrt(Math.max(1, n)), hi: mu + 1.96 * sd / Math.sqrt(Math.max(1, n)), sum: mu * n } };
function sides(tr) { const o = {}; for (const d of [1, -1]) { const T = tr.filter(t => t.side === d), R = T.map(t => t.risk ? t.eff / t.risk : 0);
  o[d > 0 ? 'long' : 'short'] = { ...ci(R), effSum: T.reduce((a, t) => a + t.eff, 0), win: T.filter(t => t.eff > 0).length, fund: T.reduce((a, t) => a + (t.fund || 0), 0), fundR: ci(T.map(t => t.risk ? (t.fund || 0) / t.risk : 0)).mean,
    byYear: Object.fromEntries(Object.entries(byGroup(T, t => new Date(t.t1).getUTCFullYear())).map(([y, g]) => [y, { n: g.n, R: +g.R.toFixed(1) }])) } } return o }
const monthly = eq => { const o = {}; for (const [t, v] of eq) o[iso(t).slice(0, 7)] = v; const k = Object.keys(o).sort(), r = {}; for (let i = 1; i < k.length; i++) r[k[i]] = Math.log(o[k[i]] / o[k[i - 1]]); return r };
function bootDiff(eqA, eqB, N = 10000) { const a = monthly(eqA), b = monthly(eqB), ks = Object.keys(a).filter(k => b[k] != null), d = ks.map(k => a[k] - b[k]); let s = 7; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }; const res = [];
  for (let i = 0; i < N; i++) { let x = 0, n = 0; while (n < d.length) { const st = Math.floor(rnd() * (d.length - 2)); x += d[st] + d[st + 1] + d[st + 2]; n += 3 } res.push(x / n * 12) } res.sort((x, y) => x - y);
  return { meanPA: d.reduce((x, y) => x + y, 0) / d.length * 12, lo90: res[Math.floor(N * .05)], hi90: res[Math.floor(N * .95)], pGT0: res.filter(x => x > 0).length / N } }
const fmt = (k, r) => k.padEnd(22) + ' CAGR ' + (r.m.cagr * 100).toFixed(1).padStart(5) + ' % · DD ' + (r.m.dd * 100).toFixed(1).padStart(4) + ' % · Trades ' + String(r.m.trades).padStart(4) + ' · Ø ' + r.m.expR.toFixed(3) + ' R [' + r.m.ciR.map(x => x.toFixed(2)).join('; ') + '] · Not-Aus-Tage ' + r.m.haltDays + (r.m.blockedNoPerp ? ' · Shorts ohne Perp blockiert ' + r.m.blockedNoPerp : '') + (r.m.fundPaid ? ' · Funding netto ' + (-r.m.fundPaid * 100).toFixed(2) + ' %-Pkt.' : '');
const OUT = { meta: { mode: MODE, start: iso(DAYS[0]), end: iso(DAYS[DAYS.length - 1]), candidates: SYMS.length, withData: Object.keys(DATA).length, dead: DEAD.size, funding: Object.keys(FUND).length, univ: { PIT: UNIV.PIT, IND: UNIV.IND } }, runs: {} };
const keep = (k, r) => { OUT.runs[k] = { m: { ...r.m, byCoin: undefined }, sides: sides(r.trades) }; log(fmt(k, r)) };

if (MODE === 'diag') {
  const R = {};
  for (const u of ['U40', 'PIT', 'IND']) for (const f of [false, true]) { const k = 'v2-' + u + (f ? '-F' : ''); R[k] = simulate(u, V2, { funding: f }); keep(k, R[k]) }
  log('\nLong/Short-Beiträge (mit Funding):');
  for (const u of ['U40', 'PIT', 'IND']) { const s = OUT.runs['v2-' + u + '-F'].sides; for (const d of ['long', 'short']) { const x = s[d]; log('  ' + u.padEnd(4) + d.padEnd(6) + ' n ' + String(x.n).padStart(4) + ' · Treffer ' + (x.n ? (x.win / x.n * 100).toFixed(0) : '-') + ' % · Ø ' + x.mean.toFixed(3) + ' R [' + x.lo.toFixed(2) + '; ' + x.hi.toFixed(2) + '] · Summe ' + x.sum.toFixed(1) + ' R · Funding ' + (x.fund * 100).toFixed(2) + ' %-Pkt. (Ø ' + x.fundR.toFixed(3) + ' R/Trade)') } }
  log('\nJahre (Summe R, mit Funding) Long | Short:'); for (const u of ['U40', 'PIT', 'IND']) { const s = OUT.runs['v2-' + u + '-F'].sides; log('  ' + u.padEnd(4) + ' ' + Object.keys({ ...s.long.byYear, ...s.short.byYear }).sort().map(y => y + ' ' + ((s.long.byYear[y] || {}).R || 0) + '|' + ((s.short.byYear[y] || {}).R || 0)).join(' · ')) }
  for (const k of ['v2-IND-F', 'v2-PIT-F', 'v2-U40-F']) { const T = R[k].trades.slice().sort((a, b) => b.eff - a.eff);
    log('\nBeste 8 Trades ' + k + ': ' + T.slice(0, 8).map(t => t.sym.replace('USDT', '') + (t.side > 0 ? ' L ' : ' S ') + iso(t.t0) + ' ' + (t.risk ? (t.eff / t.risk).toFixed(1) : '?') + ' R').join(' · '));
    log('Schlechteste 5: ' + T.slice(-5).map(t => t.sym.replace('USDT', '') + (t.side > 0 ? ' L ' : ' S ') + iso(t.t0) + ' ' + (t.risk ? (t.eff / t.risk).toFixed(1) : '?') + ' R ' + t.why).join(' · '));
    const R2 = T.map(t => t.risk ? t.eff / t.risk : 0), tot = R2.reduce((a, b) => a + b, 0); log('Summe ' + tot.toFixed(1) + ' R · ohne beste 10: ' + R2.slice(10).reduce((a, b) => a + b, 0).toFixed(1) + ' R · ohne beste 20: ' + R2.slice(20).reduce((a, b) => a + b, 0).toFixed(1) + ' R');
    fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/trades_diag_' + k + '.csv', ['coin,richtung,signal,ausstieg,einstieg,ausstieg_kurs,positionswert,risiko,ergebnis,R,funding,grund'].concat(R[k].trades.map(t => [t.sym, t.side, iso(t.t0), iso(t.t1), t.e, t.x, t.size, t.risk, t.eff, t.risk ? (t.eff / t.risk).toFixed(3) : '', (t.fund || 0).toFixed(5), '"' + t.why + '"'].join(','))).join('\n')) }
  { let jumps = []; for (const s of new Set(MONTHS.flatMap(m => UNIV.IND[m]))) { const B = DATA[s]; for (let i = 1; i < B.length; i++) { const r = Math.log(B[i].c / B[i - 1].c); if (Math.abs(r) > 1.1) jumps.push(s.replace('USDT', '') + ' ' + iso(B[i].t) + ' ' + (Math.exp(r)).toFixed(2) + 'x') } }
    log('\nTagessprünge > ×3 oder < ÷3 in IND-Coins: ' + jumps.length + (jumps.length ? ' – ' + jumps.slice(0, 25).join(', ') : '')) }
  { const fr = []; for (const s in FUND) for (const [d, v] of Object.entries(FUND[s].day)) if (d >= '2019-01-01') fr.push(v); fr.sort((a, b) => a - b); OUT.fundStats = { n: fr.length, mean: fr.reduce((a, b) => a + b, 0) / fr.length, median: fr[fr.length >> 1], p05: fr[Math.floor(fr.length * .05)], p95: fr[Math.floor(fr.length * .95)] };
    log('\nFunding je Tag über alle Coins: Ø ' + (OUT.fundStats.mean * 100).toFixed(4) + ' % (≈ ' + (OUT.fundStats.mean * 365 * 100).toFixed(1) + ' %/Jahr, Longs zahlen Shorts) · Median ' + (OUT.fundStats.median * 100).toFixed(4) + ' % · 5 %/95 %: ' + (OUT.fundStats.p05 * 100).toFixed(3) + ' / ' + (OUT.fundStats.p95 * 100).toFixed(3) + ' %') }
}
if (MODE === 'test') {
  const P = JSON.parse(fs.readFileSync(new URL('./research-prereg.json', import.meta.url))); OUT.prereg = P; log('Vorregistrierung: ' + P.registered + ' · ' + P.changes.map(c => c.id + ' ' + c.name).join(' | '));
  const FILTERS = { // nur Funktionen, die in der Vorregistrierung beschrieben sind
    btcRegime: (s, R, B, i) => { const Bb = DATA.BTCUSDT, j = lastIdx('BTCUSDT', B[i].t + 1); if (j < 199) return true; const up = Bb[j].c > ma(Bb, j, 200); return s.dir > 0 ? up : !up } };
  const mk = c => ({ cfg: { ...V2, ...(c.cfg || {}) }, opt: { funding: true, longOnly: !!c.longOnly, mtmHalt: !!c.mtmHalt, don: c.don, filter: c.filter ? FILTERS[c.filter] : null } });
  const variants = [{ id: 'B', name: 'Basis v2' }].concat(P.changes);
  const R = {};
  for (const u of ['IND', 'PIT', 'U40']) for (const c of variants) for (const cost of [0, .001, .0025]) { const x = mk(c); const k = c.id + '-' + u + (cost ? '-k' + ((FEE + (x.cfg.slip || 0) + cost) * 100).toFixed(2) : ''); R[k] = simulate(u, { ...x.cfg, slip: (x.cfg.slip || 0) + cost }, x.opt); keep(k, R[k]) }
  OUT.decision = {}; log('\nEntscheidung nach vorab festgelegter Regel (Hauptmass: IND, Kosten 0.15 %, mit Funding):');
  for (const c of P.changes) { const f = c.ref || 'B', d = bootDiff(R[c.id + '-IND'].eq, R[f + '-IND'].eq), dS = bootDiff(R[c.id + '-IND-k0.25'].eq, R[f + '-IND-k0.25'].eq), m = R[c.id + '-IND'].m, b = R[f + '-IND'].m;
    const pass = d.pGT0 >= P.rule.pMin && (m.dd - b.dd) <= P.rule.maxDDWorse && dS.meanPA > 0 && R[c.id + '-PIT'].m.cagr >= R[f + '-PIT'].m.cagr - P.rule.pitTolerance;
    OUT.decision[c.id] = { ref: f, d, dStress: dS, ddDiff: m.dd - b.dd, pass };
    log('  ' + c.id + ' gegen ' + f + ' – ' + c.name + ': IND ' + (m.cagr * 100).toFixed(1) + ' % vs. ' + (b.cagr * 100).toFixed(1) + ' % · Differenz ' + (d.meanPA * 100).toFixed(1) + ' %/J [90 %: ' + (d.lo90 * 100).toFixed(1) + '; ' + (d.hi90 * 100).toFixed(1) + '] · P(>0) ' + (d.pGT0 * 100).toFixed(0) + ' % · DD ' + ((m.dd - b.dd) * 100).toFixed(1) + ' Pkt. · bei 0.25 %: ' + (dS.meanPA * 100).toFixed(1) + ' %/J → ' + (pass ? 'ERFÜLLT' : 'nicht erfüllt')) }
  { const D = OUT.decision; let ch = 'B'; if (D.C1 && D.C1.pass) { ch = 'C1'; const nx = ['C2', 'C3'].filter(k => D[k] && D[k].pass).sort((a, b) => R[b + '-IND'].m.cagr - R[a + '-IND'].m.cagr); if (nx.length) ch = nx[0] }
    OUT.choice = ch; log('Gewählt nach Regel: ' + ch) }
  { const csv = ['variante,universum,kosten_je_seite,cagr,max_dd,trades,long_n,long_R,short_n,short_R,funding_pctpkt,not_aus_tage,expR,R_lo,R_hi'];
    for (const [k, r] of Object.entries(OUT.runs)) { const s = r.sides; csv.push([k.split('-')[0], k.split('-')[1], (r.m.costSide = k.includes('-k') ? k.split('-k')[1] : '0.15'), r.m.cagr.toFixed(4), r.m.dd.toFixed(4), r.m.trades, s.long.n, s.long.sum.toFixed(1), s.short.n, s.short.sum.toFixed(1), (-(r.m.fundPaid || 0) * 100).toFixed(2), r.m.haltDays, r.m.expR.toFixed(3), r.m.ciR[0].toFixed(3), r.m.ciR[1].toFixed(3)].join(',')) }
    fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/research_test.csv', csv.join('\n')) }
}
if (MODE === 'abc') {
  // Diagnose, keine Optimierung: drei Not-Aus-Varianten bei identischer Coin-Auswahl, Ausführung und Kosten (0.1 % + 0.05 % je Seite, Funding, Shorts nur mit Perpetual)
  // IND ist ab jetzt als bereits zur Auswahl verwendet gekennzeichnet (Entscheidung r1-0 vom 6.12.2026).
  OUT.labels = { IND: 'IND – bereits zur Auswahl von r1-0 verwendet', PIT: 'PIT – historisch korrekte Auswahl (live-Regel von r1-0)', U40: 'U40 – Entwicklungs-Coins', PITLIVE: 'PIT live-nah – Vorauswahl Top 150 nach Vortagsvolumen wie im Paper-Bot' };
  OUT.breaks = BRK; log('Strukturbrüche: ' + BRK.map(b => b.sym.replace('USDT', '') + ' ' + b.date + ' ×' + b.ratio.toPrecision(3) + ' (vor ' + b.pre + ', nach ' + b.post + ', +3 Tage ' + b.post3 + ', Segment ' + (b.kept ? b.bars + ' Tage behalten' : 'verworfen, ' + b.bars + ' Tage') + ')').join(' · '));
  const V = { A: [V2, {}], B: [{ ...V2, ddStop: 0 }, { mtmHalt: true }], C: [{ ...V2, ddStop: 0 }, {}] };
  for (const u of ['IND', 'PIT', 'U40', 'PITLIVE']) for (const [k, [cfg, o]] of Object.entries(V)) { const key = k + '-' + u; const r = simulate(u, cfg, { funding: true, ...o }); keep(key, r);
    log('   Verlustphase ' + r.m.uw.days + ' T. (' + r.m.uw.from + '–' + r.m.uw.to + (r.m.uw.recovered ? '' : ', nicht erholt') + ') · investiert ' + (r.m.invested * 100).toFixed(0) + ' % der Tage · Ø Long ' + (r.m.avgLong * 100).toFixed(0) + ' % / Short ' + (r.m.avgShort * 100).toFixed(0) + ' % des Kontos · Delisting-Schliessungen ' + r.m.delistClose + ' · Schliessungen ausserhalb der Auswahl ' + r.m.closedOutside + ' · Positions-Tage ausserhalb ' + r.m.openOutsideDays + (r.m.breakPos.length ? ' · Positionen an Brüchen: ' + JSON.stringify(r.m.breakPos) : '')) }
  log('\nKonservative Gegenprüfung: Positionen über einen Strukturbruch werden zum ungünstigen Kurs danach geschlossen');
  for (const u of ['IND', 'PIT']) for (const [k, [cfg, o]] of Object.entries(V)) { const key = k + '-' + u + '-kons'; const r = simulate(u, cfg, { funding: true, conservative: true, ...o }); keep(key, r); if (r.m.breakPos.length) log('   ' + JSON.stringify(r.m.breakPos)) }
}
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/research_' + MODE + '.json', JSON.stringify(OUT));
log('\nLaufzeit ' + Math.round((Date.now() - T0) / 1000) + ' s'); fs.writeFileSync('out/research_' + MODE + '.txt', LOG.join('\n'));
