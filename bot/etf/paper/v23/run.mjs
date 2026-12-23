// V23 (Paper-Trading, Spielgeld 10'000 USD). Regeln: REGELN.md. Teil der eingefrorenen Version, Änderungen nur als neue Version.
// Entscheidung nach US-Börsenschluss, Ausführung nur zu einer Eröffnung NACH dem Entscheid. Das Gewinnziel liegt ab Einstieg als Limit im Markt.
import fs from 'fs';
import crypto from 'crypto';
import { session, lastClosed } from '../v20-h1/run.mjs';   // Börsenkalender (Prüfsumme im MANIFEST)
const D = 864e5, sha = b => crypto.createHash('sha256').update(b).digest('hex');
const ny = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return { d: p.year + '-' + p.month + '-' + p.day, m: +p.hour * 60 + +p.minute } };
const prevDay = d => new Date(Date.parse(d + 'T12:00:00Z') - D).toISOString().slice(0, 10);
export function rsi2(A) { let u = null, d = null, r = null; for (let i = 1; i < A.length; i++) { const x = A[i] - A[i - 1], g = Math.max(x, 0), l = Math.max(-x, 0); u = u === null ? g : (u + g) / 2; d = d === null ? l : (d + l) / 2; r = u + d > 0 ? 100 * u / (u + d) : 50 } return r }
export function decide(B, CFG) { // B: abgeschlossene QQQ-Kerzen {h,l,c,a} bis heute
  const b = B[B.length - 1], A = B.map(x => x.a), sma = A.slice(-CFG.sma).reduce((x, y) => x + y, 0) / CFG.sma, lage = b.h > b.l ? (b.c - b.l) / (b.h - b.l) : .5, rsi = rsi2(A);
  return { ein: lage < CFG.spanne && b.a > sma, aus: rsi > CFG.rsiAus, lage, rsi, sma, schluss: b.a } }
async function yahoo(sym, q) { for (let k = 0; k < 4; k++) { try { const r = await fetch(`https://query${1 + k % 2}.finance.yahoo.com/v8/finance/chart/${sym}?${q}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (r.ok) return (await r.json()).chart.result[0] } catch (e) {} await new Promise(r => setTimeout(r, 1500 * (k + 1))) } return null }
export async function load(sym, last) {
  const j = await yahoo(sym, 'range=2y&interval=1d&events=div%2Csplit'); if (!j) return null; const q = j.indicators.quote[0], ad = ((j.indicators.adjclose || [])[0] || {}).adjclose || q.close, M = new Map();
  j.timestamp.forEach((t, i) => { const d = ny(t * 1000).d; if (d <= last && q.close[i] && q.open[i] && q.high[i] && q.low[i]) M.set(d, { d, t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], a: ad[i] || q.close[i] }) });
  const div = {}, split = {}, ev = j.events || {}; for (const x of Object.values(ev.dividends || {})) div[ny(x.date * 1000).d] = x.amount; for (const x of Object.values(ev.splits || {})) split[ny(x.date * 1000).d] = x.numerator / x.denominator;
  const rec = []; for (let d = last; rec.length < 3; d = prevDay(d)) if (session(d)) rec.push(d);
  if (rec.some(d => !M.has(d))) { const h = await yahoo(sym, 'range=5d&interval=30m&includePrePost=false'); if (h) { const g = h.indicators.quote[0], P = {}; // letzter Tag fehlt bei Yahoo zeitweise
    h.timestamp.forEach((t, i) => { const x = ny(t * 1000); if (g.close[i] && g.open[i] && x.m >= 570 && x.m < 960) (P[x.d] = P[x.d] || []).push({ t: t * 1000, o: g.open[i], h: g.high[i], l: g.low[i], c: g.close[i] }) });
    for (const d of rec) if (!M.has(d) && P[d] && ny(P[d][0].t).m === 570) { const e = P[d], mt = ny(h.meta.regularMarketTime * 1000), c = mt.d === d && mt.m >= 780 ? h.meta.regularMarketPrice : e[e.length - 1].c; M.set(d, { d, t: e[0].t, o: e[0].o, h: Math.max(c, ...e.map(x => x.h)), l: Math.min(c, ...e.map(x => x.l)), c, a: c, ersatz: true }) } } }
  return { bars: [...M.values()].sort((a, b) => a.d < b.d ? -1 : 1), div, split } }
export async function run(DIR, OUT, now = Date.now(), src = load) {
  const CFG = JSON.parse(fs.readFileSync(new URL('config.json', DIR))), iso = t => new Date(t).toISOString(), r4 = x => +x.toFixed(4); fs.mkdirSync(OUT, { recursive: true });
  const logf = OUT + '/log.jsonl'; let prev = '0'; try { const L = fs.readFileSync(logf, 'utf8').trim().split('\n').filter(Boolean); if (L.length) prev = sha(L[L.length - 1]) } catch (e) {}
  const lines = [], log = o => { const l = JSON.stringify({ t: iso(now), ver: CFG.version, ...o, prev }); prev = sha(l); lines.push(l) };
  let st = null; try { st = JSON.parse(fs.readFileSync(OUT + '/state.json')) } catch (e) {}
  const last = lastClosed(now), K = CFG.kosten;
  if (!st) { st = { start: now, cash: CFG.kapital, q: 0, pos: null, ein: null, aus: null, lastBar: null, trades: [], konto: CFG.kapital, peak: CFG.kapital, dd: 0 }; log({ type: 'start', capital: CFG.kapital, config: CFG }) }
  const sell = (x, b, why) => { const v = st.q * x, fee = K.fix + K.prozent * v, erg = st.pos.div + v - fee - st.pos.einsatz; st.cash += v - fee; st.trades.push({ sym: CFG.sym, side: 1, e: st.pos.e, x, t0: st.pos.d, t1: b.d, ergebnis: +erg.toFixed(2), rendite: +(erg / st.pos.einsatz).toFixed(5) });
    log({ type: 'ausstieg', sym: CFG.sym, side: 1, einstieg: st.pos.e, ausstieg: x, tag: b.d, ergebnisUSD: +erg.toFixed(2), rendite: r4(erg / st.pos.einsatz), kosten: +fee.toFixed(2), grund: why }); st.q = 0; st.pos = null; st.aus = null };
  if (st.lastBar === null || st.lastBar < last) { const S = await src(CFG.signal, last), X = await src(CFG.sym, last), end = Y => Y && Y.bars.length ? Y.bars[Y.bars.length - 1].d : null;
    if (end(S) !== last || end(X) !== last || S.bars.length < CFG.sma + 21) { if (st.warn !== last) { st.warn = last; log({ type: 'daten', why: 'Kurs fehlt noch, neuer Versuch beim nächsten Lauf', tag: last, letzte: [end(S), end(X)] }) } }
    else { const first = st.lastBar === null, B = first ? [X.bars[X.bars.length - 1]] : X.bars.filter(b => b.d > st.lastBar);
      if (!first && st.pos) for (const [d, f] of Object.entries(X.split)) if (d > st.lastBar && d <= last) { st.q *= f; st.pos.e /= f; log({ type: 'split', tag: d, faktor: f }) } // Yahoo-Kurse sind bereits rückwirkend angepasst
      for (const b of B) { const n = S.bars.findIndex(z => z.d === b.d); if (n < 0) continue;
        if (!first) { const dv = X.div[b.d]; if (dv && st.q > 0) { st.cash += dv * st.q; st.pos.div += dv * st.q; log({ type: 'dividende', tag: b.d, betrag: +(dv * st.q).toFixed(2) }) }
          if (st.pos && st.aus && st.aus.at < b.t) sell(b.o, b, st.aus.why);
          else if (!st.pos && st.ein && st.ein.at < b.t) { const x = (st.cash - K.fix) / (1 + K.prozent), fee = st.cash - x; st.pos = { d: b.d, e: b.o, einsatz: st.cash, div: 0, tage: 0 }; st.q = x / b.o; st.cash = 0; log({ type: 'einstieg', sym: CFG.sym, side: 1, kurs: b.o, tag: b.d, betrag: +x.toFixed(2), ziel: r4(b.o * (1 + CFG.ziel)), kosten: +fee.toFixed(2) }) }
          if (st.pos && b.h >= st.pos.e * (1 + CFG.ziel)) sell(Math.max(b.o, st.pos.e * (1 + CFG.ziel)), b, 'Gewinnziel') }
        const g = decide(S.bars.slice(0, n + 1), CFG); if (st.pos) { st.pos.tage++; st.ein = null; if (!st.aus && (g.aus || st.pos.tage >= CFG.maxTage)) { st.aus = { at: now, why: g.aus ? 'RSI(2) über 70' : 'Zeitlimit' }; log({ type: 'signal', tag: b.d, aktion: 'verkaufen', grund: st.aus.why }) } }
        else { st.ein = g.ein ? { at: now } : null; if (g.ein) log({ type: 'signal', tag: b.d, aktion: 'kaufen', lage: r4(g.lage) }) }
        st.konto = st.cash + st.q * b.c; st.kurs = b.c; st.peak = Math.max(st.peak, st.konto); st.dd = Math.max(st.dd, 1 - st.konto / st.peak); st.regime = { qqq: r4(g.schluss), sma200: r4(g.sma), lage: r4(g.lage), rsi2: +g.rsi.toFixed(1) }; st.lastBar = b.d;
        log({ type: 'tagesstand', tag: b.d, konto: +st.konto.toFixed(2), offen: st.pos ? 1 : 0, investiert: st.pos ? 1 : 0, kurs: b.c, ...st.regime, ...(b.ersatz ? { quelle: '30-Minuten-Kerzen' } : {}) }) } delete st.warn } }
  if (lines.length) { fs.appendFileSync(logf, lines.join('\n') + '\n'); fs.writeFileSync(OUT + '/state.json', JSON.stringify(st, null, 1)) }
  const w = st.trades.filter(t => t.ergebnis > 0).length;
  return { changed: lines.length > 0, summary: { name: CFG.name, start: iso(st.start), konto: +st.konto.toFixed(2), rendite: st.konto / CFG.kapital - 1, rueckgang: r4(st.dd), trades: st.trades.length, trefferquote: st.trades.length ? r4(w / st.trades.length) : null, offen: st.pos ? [{ sym: CFG.sym, side: 1, e: st.pos.e, tp: r4(st.pos.e * (1 + CFG.ziel)) }] : [], letzterTag: st.lastBar, geplant: st.aus ? 'verkaufen' : st.ein ? 'kaufen' : null, regime: st.regime || null } } }
