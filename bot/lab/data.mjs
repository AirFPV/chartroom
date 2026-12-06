// Forschungslabor: gemeinsame Daten (historisch korrekte Coin-Auswahl, Delistings, Strukturbrüche, Funding).
// Inhalt aus bot/research.mjs übernommen; zusätzlich Zwischenspeicher (LAB_CACHE), damit Runden nicht jedes Mal alles neu laden.
import fs from 'fs';
import { execSync } from 'child_process';
globalThis.window = globalThis;
await import('../../core.js');
export const C0 = globalThis.CR_CORE;
const { detect } = C0;
const SMOKE = !!process.env.SMOKE;
export const LOG = []; export const log = m => { LOG.push(m); console.log(m) };
export const T0 = Date.now(), START = Date.UTC(2019, 0, 1), END = Date.UTC(2026, 11, 5), FEE = .001;
export const iso = t => new Date(t).toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const U40 = ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];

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
const CACHE = process.env.LAB_CACHE || '/tmp/labcache/data.json'; let CACHED = null; try { CACHED = JSON.parse(fs.readFileSync(CACHE)) } catch (e) {}
let SYMS = CACHED ? CACHED.SYMS : (await s3list('data/spot/monthly/klines/')).dirs.map(d => d.split('/')[4]).filter(Boolean).filter(okSym);
if (SMOKE) SYMS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'LUNAUSDT', 'FTTUSDT', 'QNTUSDT', 'CHZUSDT'];
log('Kandidaten (USDT-Spot, je im Archiv, ohne Stablecoins/Hebel-Token): ' + SYMS.length);
async function api(sym) { let out = [], end = null; for (let p = 0; p < 4; p++) { let rows = null;
  for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + '/api/v3/klines?symbol=' + sym + '&interval=1d&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) continue; rows = await r.json(); break } catch (e) {} }
  if (!rows || !rows.length) break; out = rows.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] })).concat(out); end = +rows[0][0] - 1; if (rows.length < 1000) break; await sleep(30) } return out }
async function archive(sym) { const L = await s3list('data/spot/monthly/klines/' + sym + '/1d/'); const files = L.keys.filter(k => k.endsWith('.zip'));
  const rows = []; await pool(files, 8, async k => { const csv = await zipCsv('https://data.binance.vision/' + k); if (!csv) return; for (const line of csv.split('\n')) { const a = line.split(','); let t = +a[0]; if (!t) continue; if (t > 1e14) t = Math.round(t / 1000); rows.push({ t, o: +a[1], h: +a[2], l: +a[3], c: +a[4], q: +a[7] }) } });
  const m = new Map(); for (const r of rows) m.set(r.t, r); return [...m.values()].sort((a, b) => a.t - b.t) }
export const DATA = CACHED ? CACHED.DATA : {}; let nApi = 0, nArc = 0;
if (!CACHED) await pool(SYMS, 8, async s => { let B = await api(s), src = 'api'; if (!B.length || Date.now() - B[B.length - 1].t > 20 * 864e5 || B.length < 30) { const A = await archive(s); if (A.length > B.length) { B = A; src = 'arc' } }
  B = B.filter(b => b.t <= END + 864e5 && b.c > 0); if (B.length >= 300) { DATA[s] = B; src === 'api' ? nApi++ : nArc++ } });
log('Mit ≥ 300 Tageskerzen: ' + Object.keys(DATA).length + ' (API ' + nApi + ', Archiv ' + nArc + ')');
// Strukturbrüche (Neu-Stückelung, Neustart unter gleichem Kürzel, z. B. COCOS 2021, LUNA 2022): Tagesänderung über ×50 oder unter ÷50
// → die Reihe wird dort getrennt; der Teil davor endet wie ein Delisting (offene Positionen zum letzten Schlusskurs), der Teil danach ist ein neuer Coin.
const BREAKS = [], SEG = {}, BRK = [];
export { SEG, BRK };
if (CACHED) { Object.assign(SEG, CACHED.SEG); BRK.push(...CACHED.BRK) }
for (const s of (CACHED ? [] : Object.keys(DATA))) { const B = DATA[s]; const cuts = []; for (let i = 1; i < B.length; i++) if (Math.abs(Math.log(B[i].c / B[i - 1].c)) > Math.log(50)) cuts.push(i);
  if (!cuts.length) continue; let a = 0; cuts.concat([B.length]).forEach((c, k) => { const seg = B.slice(a, c); const name = c === B.length ? s : s.slice(0, -4) + '_' + (k + 1) + 'USDT'; if (seg.length >= 300 || c === B.length) DATA[name] = seg;
    if (c < B.length) { SEG[name] = { orig: s, breakT: B[c].t, pre: B[c - 1].c, post: B[c].c, post3: (B[c + 3] || B[c]).c }; BRK.push({ sym: s, segment: name, kept: seg.length >= 300, bars: seg.length, date: iso(B[c].t), pre: B[c - 1].c, post: B[c].c, ratio: B[c].c / B[c - 1].c, post3: (B[c + 3] || B[c]).c }) } a = c });
  if (DATA[s].length < 300) delete DATA[s]; BREAKS.push(s.replace('USDT', '') + ' ' + cuts.map(i => iso(B[i].t)).join('/')) }
log('Strukturbrüche getrennt: ' + (BREAKS.join(', ') || 'keine'));
export const DEAD = new Set(Object.keys(DATA).filter(s => DATA[s][DATA[s].length - 1].t < END - 30 * 864e5));
log('Davon vor dem 5.11.2026 delistet/eingestellt: ' + DEAD.size);

// ---------- Indikatoren ----------
export const RF = {}, POS = new Map(), IDX = {};
for (const s in DATA) { const B = DATA[s]; RF[s] = detect(B); IDX[s] = new Map(B.map((b, i) => [b.t, i])); B.forEach((b, i) => POS.set(b, { s, i })) }
export const ma = (B, i, n) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += B[k].c; return s / n };
export const DAYS = DATA.BTCUSDT.map(b => b.t).filter(t => t >= START && t <= END);

// ---------- historisch korrekte Coin-Auswahl ----------
export function lastIdx(s, t) { const B = DATA[s]; let lo = 0, hi = B.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (B[m].t < t) { r = m; lo = m + 1 } else hi = m - 1 } return r } // letzte Kerze VOR t
export function rankAt(t, N, excl) { const c = []; for (const s in DATA) { if (excl && excl.has(s)) continue; const j = lastIdx(s, t); if (j < 260 || t - DATA[s][j].t > 3 * 864e5) continue; let q = 0; for (let k = j - 89; k <= j; k++) q += DATA[s][k].q || 0; c.push([s, q / 90]) }
  return c.sort((a, b) => b[1] - a[1]).slice(0, N).map(x => x[0]) }
export const MONTHS = [...new Set(DAYS.map(t => iso(t).slice(0, 7)))];
// live-nah: wie der Paper-Bot zuerst die 150 Paare mit dem höchsten Volumen des Vortags, daraus Top 40 nach 90-Tage-Ø
function rankAtLive(t, N) { const c = []; for (const s in DATA) { const j = lastIdx(s, t); if (j < 0 || t - DATA[s][j].t > 3 * 864e5) continue; c.push([s, DATA[s][j].q || 0]) } const pre = new Set(c.sort((a, b) => b[1] - a[1]).slice(0, 150).map(x => x[0]));
  return rankAt(t, N, new Set(Object.keys(DATA).filter(s => !pre.has(s)))) }
export const UNIV = { U40: {}, PIT: {}, IND: {}, PITLIVE: {} }; const exU = new Set(U40);
for (const m of MONTHS) { const t = Date.parse(m + '-01T00:00:00Z'); UNIV.U40[m] = U40.filter(s => DATA[s]); UNIV.PIT[m] = rankAt(t, 40); UNIV.IND[m] = rankAt(t, 40, exU) }
{ const ov = {}; for (const m of MONTHS) { const y = m.slice(0, 4); (ov[y] = ov[y] || []).push(UNIV.PIT[m].filter(s => exU.has(s)).length) }
  log('PIT-Auswahl: Anteil U40-Coins je Jahr (Ø von 40): ' + Object.entries(ov).map(([y, a]) => y + ' ' + (a.reduce((x, z) => x + z, 0) / a.length).toFixed(1)).join(' · '));
  for (const u of ['PIT', 'IND']) { const all = new Set(MONTHS.flatMap(m => UNIV[u][m])); log(u + ': ' + all.size + ' verschiedene Coins, davon später delistet ' + [...all].filter(s => DEAD.has(s)).length) } }

// ---------- Funding (Short-Kosten über USDT-Perpetuals) ----------
const used = new Set(MONTHS.flatMap(m => [...UNIV.PIT[m], ...UNIV.IND[m], ...UNIV.U40[m], ...(UNIV.PITLIVE[m] || [])]));
const PERPS = CACHED ? null : new Set((await s3list('data/futures/um/monthly/fundingRate/')).dirs.map(d => d.split('/')[5]).filter(Boolean));
export const FUND = CACHED ? CACHED.FUND : {}; // FUND[sym][yyyy-mm-dd] = Summe der Funding-Raten des Tages (positiv: Long zahlt Short)
if (!CACHED) await pool([...used], 6, async s => { const base = s.slice(0, -4), p = [s, '1000' + base + 'USDT', '1000000' + base + 'USDT', '1M' + base + 'USDT'].find(x => PERPS.has(x)); if (!p) return;
  const L = await s3list('data/futures/um/monthly/fundingRate/' + p + '/'); const day = {};
  await pool(L.keys.filter(k => k.endsWith('.zip')), 6, async k => { const csv = await zipCsv('https://data.binance.vision/' + k); if (!csv) return; for (const line of csv.split('\n')) { const a = line.split(','); const t = +a[0]; if (!t) continue; const v = +a[a.length - 1]; if (!isFinite(v)) continue; const d = iso(t); day[d] = (day[d] || 0) + v } });
  if (Object.keys(day).length) FUND[s] = { perp: p, day, first: Object.keys(day).sort()[0] } });
log('Funding-Daten für ' + Object.keys(FUND).length + ' von ' + used.size + ' benutzten Coins');
export const perpAt = (s, t) => FUND[s] && iso(t) >= FUND[s].first;
if (!CACHED) { try { fs.mkdirSync(CACHE.replace(/\/[^/]+$/, ''), { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify({ SYMS, DATA, FUND, SEG, BRK })) } catch (e) { log('Zwischenspeicher nicht geschrieben: ' + e.message) } }
export const btcUp = t => { const j = lastIdx('BTCUSDT', t + 1); return j >= 199 ? DATA.BTCUSDT[j].c > ma(DATA.BTCUSDT, j, 200) : null };
