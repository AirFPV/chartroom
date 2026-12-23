// V20-H1 (Paper-Trading, Spielgeld 10'000 USD). Regeln: REGELN.md. Teil der eingefrorenen Version, Änderungen nur als neue Version.
// - Entscheidung nach jedem abgeschlossenen US-Handelstag aus unbereinigten Schlusskursen, Ausführung zur nächsten Eröffnung.
// - Kein rückwirkender Handel: Ausgeführt wird nur zu einer Eröffnung, die NACH dem Entscheid lag. War der Bot zu spät, gilt die nächste.
// - Dividenden werden am Ex-Tag voll gutgeschrieben (ohne Quellensteuer), Bargeld bringt keinen Zins.
import fs from 'fs';
import crypto from 'crypto';
const D = 864e5, sha = b => crypto.createHash('sha256').update(b).digest('hex');
const ny = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return { d: p.year + '-' + p.month + '-' + p.day, m: +p.hour * 60 + +p.minute } };
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * D).toISOString().slice(0, 10), dow = d => new Date(d + 'T12:00:00Z').getUTCDay();
export function holiday(d) { // Feiertage der NYSE (ohne ausserordentliche Schliessungen)
  const y = +d.slice(0, 4), nth = (m, w, n) => { let x = `${y}-${String(m).padStart(2, '0')}-01`; while (dow(x) !== w) x = add(x, 1); return add(x, 7 * (n - 1)) };
  const obs = (md, sat = true) => { const x = y + '-' + md; return dow(x) === 0 ? add(x, 1) : dow(x) === 6 ? (sat ? add(x, -1) : null) : x };
  const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b / 4 | 0) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c / 4 | 0) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, z = h + l - 7 * m + 114;
  const easter = `${y}-${String(z / 31 | 0).padStart(2, '0')}-${String(z % 31 + 1).padStart(2, '0')}`; let mem = `${y}-05-31`; while (dow(mem) !== 1) mem = add(mem, -1);
  return [obs('01-01', false), nth(1, 1, 3), nth(2, 1, 3), add(easter, -2), mem, y >= 2022 ? obs('06-19') : null, obs('07-04'), nth(9, 1, 1), nth(11, 4, 4), obs('12-25')].includes(d) }
export const session = d => dow(d) > 0 && dow(d) < 6 && !holiday(d);
export const weekEnd = d => { let x = add(d, 1); while (!session(x)) { if (dow(x) === 1) return true; x = add(x, 1) } return dow(x) <= dow(d) || Date.parse(x) - Date.parse(d) >= 7 * D };
export const lastClosed = now => { const t = ny(now); let d = t.d; if (!session(d) || t.m < 16 * 60 + 20) do d = add(d, -1); while (!session(d)); return d };
export function decide(C, d, cur, CFG) { // C: Schlusskurse bis und mit Tag d
  const n = CFG.sma; if (C.length < n + 1) return null; const c = C[C.length - 1], sma = C.slice(-n).reduce((a, b) => a + b, 0) / n;
  const r = []; for (let i = C.length - CFG.volTage; i < C.length; i++) r.push(Math.log(C[i] / C[i - 1])); const mu = r.reduce((a, b) => a + b, 0) / r.length, vol = Math.sqrt(r.reduce((a, b) => a + (b - mu) ** 2, 0) / r.length) * Math.sqrt(252);
  const w = Math.min(1, CFG.volZiel / Math.max(vol, 1e-9)); let t; if (c <= sma) t = 0; else if (cur === 0) t = w; else t = weekEnd(d) && Math.abs(w - cur) > CFG.schwelle ? w : cur;
  return { ziel: t, schluss: c, sma, vol, w } }
async function yahoo(sym, q) { for (let k = 0; k < 4; k++) { try { const r = await fetch(`https://query${1 + k % 2}.finance.yahoo.com/v8/finance/chart/${sym}?${q}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (r.ok) return (await r.json()).chart.result[0] } catch (e) {} await new Promise(r => setTimeout(r, 1500 * (k + 1))) } return null }
export async function load(sym, last) { // abgeschlossene Tageskerzen {d,t,o,c} bis `last` + Dividenden
  const j = await yahoo(sym, 'range=2y&interval=1d&events=div'); if (!j) return null; const q = j.indicators.quote[0], M = new Map();
  j.timestamp.forEach((t, i) => { const d = ny(t * 1000).d; if (d <= last && q.close[i] && q.open[i]) M.set(d, { d, t: t * 1000, o: q.open[i], c: q.close[i] }) });
  const div = {}; for (const x of Object.values((j.events && j.events.dividends) || {})) div[ny(x.date * 1000).d] = x.amount;
  // Yahoo lässt den letzten Tag zeitweise leer: dann aus 30-Minuten-Kerzen (nur reguläre Sitzung) ergänzen
  const recent = []; for (let d = last; recent.length < 3; d = add(d, -1)) if (session(d)) recent.push(d);
  if (recent.some(d => !M.has(d))) { const h = await yahoo(sym, 'range=5d&interval=30m&includePrePost=false'); if (h) { const g = h.indicators.quote[0], P = {};
    h.timestamp.forEach((t, i) => { const x = ny(t * 1000); if (g.close[i] && g.open[i] && x.m >= 570 && x.m < 960) (P[x.d] = P[x.d] || []).push({ t: t * 1000, o: g.open[i], c: g.close[i] }) });
    for (const d of recent) if (!M.has(d) && P[d] && ny(P[d][0].t).m === 570) { const e = P[d][P[d].length - 1], mt = ny(h.meta.regularMarketTime * 1000); M.set(d, { d, t: P[d][0].t, o: P[d][0].o, c: mt.d === d && mt.m >= 780 ? h.meta.regularMarketPrice : e.c, ersatz: true }) } } }
  return { bars: [...M.values()].sort((a, b) => a.d < b.d ? -1 : 1), div } }
export async function run(DIR, OUT, now = Date.now(), src = load) {
  const CFG = JSON.parse(fs.readFileSync(new URL('config.json', DIR))), iso = t => new Date(t).toISOString(); fs.mkdirSync(OUT, { recursive: true });
  const logf = OUT + '/log.jsonl'; let prev = '0'; try { const L = fs.readFileSync(logf, 'utf8').trim().split('\n').filter(Boolean); if (L.length) prev = sha(L[L.length - 1]) } catch (e) {}
  const lines = [], log = o => { const l = JSON.stringify({ t: iso(now), ver: CFG.version, ...o, prev }); prev = sha(l); lines.push(l) };
  let st = null; try { st = JSON.parse(fs.readFileSync(OUT + '/state.json')) } catch (e) {}
  const last = lastClosed(now); let changed = false;
  if (!st) { st = { start: now, cash: CFG.kapital, q: 0, cur: 0, pend: null, lastBar: null, op: null, trades: [], konto: CFG.kapital, peak: CFG.kapital, dd: 0, kurs: null }; log({ type: 'start', capital: CFG.kapital, config: CFG }) }
  if (st.lastBar === null || st.lastBar < last) { const X = await src(CFG.sym, last), B = X && X.bars;
    if (!B || B.length < CFG.sma + 1 || B[B.length - 1].d !== last) { if (st.warn !== last) { st.warn = last; log({ type: 'daten', why: 'Kurs fehlt noch, neuer Versuch beim nächsten Lauf', tag: last, letzte: B && B.length ? B[B.length - 1].d : null }) } }
    else { const from = st.lastBar === null ? B.length - 1 : B.findIndex(b => b.d > st.lastBar);
      for (let i = from; i < B.length; i++) { const b = B[i], first = st.lastBar === null;
        if (!first) { const dv = X.div[b.d]; if (dv && st.q > 0) { st.cash += dv * st.q; log({ type: 'dividende', tag: b.d, proAnteil: dv, betrag: +(dv * st.q).toFixed(2) }) }
          if (st.pend && st.pend.at < b.t) { const V = st.cash + st.q * b.o, w = st.pend.ziel, k = CFG.kosten; let x = w * V - st.q * b.o; const all = w === 0 && st.q > 0;
            if (all || Math.abs(x) >= .005 * V) { if (x > 0) x = Math.min(x, (st.cash - k.fix) / (1 + k.prozent)); const fee = k.fix + k.prozent * Math.abs(x), was = st.q; st.q = all ? 0 : st.q + x / b.o; st.cash -= x + fee;
              if (!was) st.op = { d: b.d, e: b.o, wert: x, risk: 0, fee, flow: -x - fee }; else st.op.flow += -x - fee;
              if (all) { const T = { sym: CFG.sym, side: 1, e: st.op.e, x: b.o, t0: st.op.d, t1: b.d, ergebnis: +st.op.flow.toFixed(2) }; st.trades.push(T); st.op = null; log({ type: 'ausstieg', sym: CFG.sym, side: 1, einstieg: T.e, ausstieg: b.o, tag: b.d, ergebnisUSD: T.ergebnis, kosten: +fee.toFixed(2), grund: 'Schluss unter SMA200' }) }
              else log({ type: was ? 'anpassung' : 'einstieg', sym: CFG.sym, side: 1, kurs: b.o, tag: b.d, betrag: +x.toFixed(2), zielgewicht: +w.toFixed(4), kosten: +fee.toFixed(2) }) }
            st.pend = null } }
        st.konto = st.cash + st.q * b.c; st.kurs = b.c; st.peak = Math.max(st.peak, st.konto); st.dd = Math.max(st.dd, 1 - st.konto / st.peak);
        const g = decide(B.slice(0, i + 1).map(z => z.c), b.d, st.cur, CFG);
        if (g.ziel !== st.cur) { st.pend = { ziel: g.ziel, at: now, tag: b.d }; st.cur = g.ziel; log({ type: 'signal', tag: b.d, zielgewicht: +g.ziel.toFixed(4), schluss: b.c, sma200: +g.sma.toFixed(3), vola: +g.vol.toFixed(4), ausfuehrung: 'nächste Eröffnung' }) }
        st.regime = { schluss: b.c, sma200: +g.sma.toFixed(3), vola: +g.vol.toFixed(4), ziel: +g.ziel.toFixed(4) }; st.lastBar = b.d;
        log({ type: 'tagesstand', tag: b.d, konto: +st.konto.toFixed(2), offen: st.q > 0 ? 1 : 0, investiert: +(st.q * b.c / st.konto).toFixed(4), kurs: b.c, ...(b.ersatz ? { quelle: '30-Minuten-Kerzen' } : {}) }) } delete st.warn } }
  if (lines.length) { fs.appendFileSync(logf, lines.join('\n') + '\n'); fs.writeFileSync(OUT + '/state.json', JSON.stringify(st, null, 1)); changed = true }
  return { changed, summary: { name: CFG.name, start: iso(st.start), konto: +st.konto.toFixed(2), rendite: st.konto / CFG.kapital - 1, rueckgang: +st.dd.toFixed(4), trades: st.trades.length, offen: st.q > 0 ? [{ sym: CFG.sym, side: 1, e: st.op.e, sl: st.regime.sma200, gewicht: +(st.q * st.kurs / st.konto).toFixed(4) }] : [], letzterTag: st.lastBar, geplant: st.pend ? st.pend.ziel : null, regime: st.regime || null } } }
