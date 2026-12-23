// V24 (Paper-Trading, Spielgeld 10'000 USD je Broker-Variante). Regeln: REGELN.md. Teil der eingefrorenen Version, Änderungen nur als neue Version.
// Entscheid nach US-Schluss und Bitcoin-Tagesschluss (00:00 UTC). Ausgeführt wird nur zu einer US-Eröffnung NACH dem Entscheid, nie rückwirkend.
import fs from 'fs';
import crypto from 'crypto';
import { session, lastClosed } from '../v20-h1/run.mjs';
import { load as loadUS } from '../v23/run.mjs';
const D = 864e5, sha = b => crypto.createHash('sha256').update(b).digest('hex'), KEYS = ['N', 'G', 'C'], r4 = x => +x.toFixed(4), cache = new Map();
const next = d => { do d = new Date(Date.parse(d + 'T12:00:00Z') + D).toISOString().slice(0, 10); while (!session(d)); return d };
async function get(sym, last) { const k = sym + last; if (!cache.has(k)) cache.set(k, sym === 'BTC-USD' ? loadBTC(last) : loadUS(sym, last)); return cache.get(k) }
async function loadBTC(last) { for (let k = 0; k < 4; k++) { try { const r = await fetch(`https://query${1 + k % 2}.finance.yahoo.com/v8/finance/chart/BTC-USD?range=2y&interval=1d`, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (r.ok) { const j = (await r.json()).chart.result[0], q = j.indicators.quote[0], M = new Map();
  j.timestamp.forEach((t, i) => { const d = new Date(t * 1000).toISOString().slice(0, 10); if (d <= last && session(d) && q.close[i]) M.set(d, { d, c: q.close[i], a: q.close[i] }) }); return { bars: [...M.values()], div: {}, split: {} } } } catch (e) {} await new Promise(r => setTimeout(r, 1500 * (k + 1))) } return null }
// ---------- Signale ----------
const mean = A => A.reduce((x, y) => x + y, 0) / A.length, sma = (A, i, n) => i + 1 < n ? NaN : mean(A.slice(i - n + 1, i + 1)), sd = A => { const m = mean(A); return Math.sqrt(mean(A.map(x => (x - m) ** 2))) };
function rsiAll(A) { const o = [NaN]; let u = null, d = null; for (let i = 1; i < A.length; i++) { const x = A[i] - A[i - 1], g = Math.max(x, 0), l = Math.max(-x, 0); u = u === null ? g : (u + g) / 2; d = d === null ? l : (d + l) / 2; o.push(u + d > 0 ? 100 * u / (u + d) : 50) } return o }
export function step(s, k, B, i, R, CFG) { // aktualisiert den Zustand s eines Bausteins mit der Kerze i und gibt das Engagement (ohne Risikostufe) zurück
  const A = B.map(b => b.a), c = A[i], V = CFG.vola; let e;
  if (k === 'N') { const Q = CFG.ruecksetzer, b = B[i], up = c > sma(A, i, Q.sma), lage = b.h > b.l ? (b.c - b.l) / (b.h - b.l) : .5; let dn = 0; for (let j = i; j > 0 && A[j] < A[j - 1]; j--) dn++;
    const ent = [lage < Q.spanne, R[i] < Q.rsi, dn >= Q.verlusttage, c < sma(A, i, 20) - Q.abweichung * sd(A.slice(i - 19, i + 1))]; s.on = s.on || [0, 0, 0, 0];   // 0 = aus, sonst 1 + gehaltene Tage
    s.on = s.on.map((x, j) => x ? (R[i] > Q.rsiAus || x >= Q.maxTage ? 0 : x + 1) : ent[j] && up ? 1 : 0); e = s.on.filter(x => x).length / 4 }
  else e = CFG.trend.filter(n => c > sma(A, i, n)).length / CFG.trend.length;
  const L = []; for (let j = i - V.tage + 1; j <= i; j++) L.push(Math.log(A[j] / A[j - 1])); const v = sd(L) * Math.sqrt(252), t = e * Math.min(V.deckel[k], V.ziel[k] / Math.max(v, 1e-9)), o = s.c || 0;
  if (t === 0 || o === 0 || Math.abs(t - o) > V.schwelle * o) s.c = t; return s.c }
// ---------- Lauf ----------
export async function run(DIR, OUT, now = Date.now(), which = 'ibkr', src = get) {
  const CFG = JSON.parse(fs.readFileSync(new URL('config.json', DIR))), BR = CFG.broker[which], cfd = which === 'cfd', ver = 'v24-' + which, iso = t => new Date(t).toISOString(); fs.mkdirSync(OUT, { recursive: true });
  const logf = OUT + '/log.jsonl'; let prev = '0'; try { const L = fs.readFileSync(logf, 'utf8').trim().split('\n').filter(Boolean); if (L.length) prev = sha(L[L.length - 1]) } catch (e) {}
  const lines = [], log = o => { const l = JSON.stringify({ t: iso(now), ver, ...o, prev }); prev = sha(l); lines.push(l) };
  let st = null; try { st = JSON.parse(fs.readFileSync(OUT + '/state.json')) } catch (e) {}
  let last = lastClosed(now); if (now < Date.parse(last + 'T00:00:00Z') + D + 5 * 6e4) do last = new Date(Date.parse(last + 'T12:00:00Z') - D).toISOString().slice(0, 10); while (!session(last)); // Bitcoin-Tag muss abgeschlossen sein
  const zero = () => ({ N: 0, G: 0, C: 0 });
  if (!st) { st = { start: now, cash: CFG.kapital, q: zero(), ein: zero(), cur: zero(), sig: null, plan: null, lastBar: null, konto: CFG.kapital, peak: CFG.kapital, dd: 0, trades: 0, plus: 0, kosten: 0, zins: 0, pos: {} }; log({ type: 'start', capital: CFG.kapital, broker: which, config: CFG }) }
  if (st.lastBar === null || st.lastBar < last) {
    const S = {}, X = {}; for (const k of KEYS) { S[k] = await src(CFG.signale[k], last); X[k] = await src(BR.produkte[k], last) } const irx = cfd ? await src('^IRX', last) : null, end = Y => Y && Y.bars.length ? Y.bars[Y.bars.length - 1].d : null;
    const miss = KEYS.filter(k => end(S[k]) !== last || end(X[k]) !== last || S[k].bars.length < 230);
    if (miss.length) { if (st.warn !== last) { st.warn = last; log({ type: 'daten', why: 'Kurs fehlt noch, neuer Versuch beim nächsten Lauf', tag: last, fehlt: miss.map(k => [CFG.signale[k], end(S[k]), BR.produkte[k], end(X[k])]) }) } }
    else { const first = st.lastBar === null, R = {}; for (const k of KEYS) R[k] = rsiAll(S[k].bars.map(b => b.a));
      if (first) { st.sig = { N: {}, G: {}, C: {} }; for (const k of KEYS) for (let i = 220; i < S[k].bars.length - 1; i++) step(st.sig[k], k, S[k].bars, i, R[k], CFG) } // Vorlauf für die Zustände
      else for (const k of KEYS) for (const [d, f] of Object.entries(X[k].split)) if (d > st.lastBar && d <= last && st.q[k]) { st.q[k] *= f; st.ein[k] /= f; if (st.pos[k]) st.pos[k].e /= f; log({ type: 'split', sym: BR.produkte[k], tag: d, faktor: f }) }
      const days = first ? [last] : X.N.bars.map(b => b.d).filter(d => d > st.lastBar), at = (Y, d) => Y.bars.find(b => b.d === d);
      for (const d of days) { const b = {}; for (const k of KEYS) b[k] = at(X[k], d); if (KEYS.some(k => !b[k] || !at(S[k], d))) continue;
        const val = f => cfd ? st.cash + KEYS.reduce((a, k) => a + st.q[k] * (b[k][f] - st.ein[k]), 0) : st.cash + KEYS.reduce((a, k) => a + st.q[k] * b[k][f], 0);
        if (!first) { if (!cfd) for (const k of KEYS) { const v = X[k].div[d]; if (v && st.q[k]) { st.cash += v * st.q[k]; if (st.pos[k]) st.pos[k].flow += v * st.q[k]; log({ type: 'dividende', sym: BR.produkte[k], tag: d, betrag: +(v * st.q[k]).toFixed(2) }) } }
          if (st.plan && st.plan.at < b.N.t) { const t = zero(); for (const k of KEYS) t[k] = st.plan.e[k] * BR.stufe / (cfd ? 1 : BR.hebel[k]);
            const w = KEYS.reduce((a, k) => a + t[k] * (cfd ? BR.margin[k] : 1), 0), lim = cfd ? BR.maxMargin : BR.maxSumme; if (w > lim) for (const k of KEYS) t[k] *= lim / w;
            if (KEYS.some(k => Math.abs(t[k] - st.cur[k]) > 1e-12)) { const V = val('o');
              for (const k of KEYS.slice().sort((x, y) => (t[x] * V - st.q[x] * b[x].o) - (t[y] * V - st.q[y] * b[y].o))) { if (Math.abs(t[k] - st.cur[k]) <= 1e-12) continue; const o = b[k].o, was = st.q[k]; let x = t[k] * V - was * o; if (t[k] > 0 && was > 0 && Math.abs(x) < .02 * V) continue; let fee;
                if (cfd) { fee = BR.spread[k] * Math.abs(x); const g = was * (o - st.ein[k]) - fee; st.cash += g; if (st.pos[k]) st.pos[k].flow += g; st.q[k] = t[k] * V / o; st.ein[k] = o; if (!was) st.pos[k] = { d, e: o, flow: -fee } }
                else { fee = Math.min(BR.fix, .01 * Math.abs(x)) + BR.prozent * Math.abs(x); if (x > 0) x = Math.min(x, st.cash - fee); if (t[k] === 0) x = -was * o; st.q[k] = t[k] === 0 ? 0 : was + x / o; st.cash -= x + fee; if (!was) st.pos[k] = { d, e: o, flow: 0 }; st.pos[k].flow -= x + fee }
                st.kosten += fee; if (t[k] === 0) { const g = st.pos[k].flow; st.trades++; if (g > 0) st.plus++; log({ type: 'ausstieg', sym: BR.produkte[k], side: 1, einstieg: st.pos[k].e, ausstieg: o, tag: d, ergebnisUSD: +g.toFixed(2), kosten: +fee.toFixed(2) }); delete st.pos[k]; st.ein[k] = 0 }
                else log({ type: was ? 'anpassung' : 'einstieg', sym: BR.produkte[k], side: 1, kurs: o, tag: d, betrag: +x.toFixed(2), zielgewicht: r4(t[k]), kosten: +fee.toFixed(2) }) } } st.cur = t } }
        if (cfd && !first) { const rf = irx && irx.bars.length ? Math.max(irx.bars.filter(z => z.d <= d).pop()?.c || 0, 0) / 100 : .05, n = Math.round((Date.parse(next(d)) - Date.parse(d)) / D); let f = 0; for (const k of ['N', 'G']) { const z = st.q[k] * b[k].c * (rf + BR.finanzierung) / 360 * n; f += z; if (st.pos[k]) st.pos[k].flow -= z } st.cash -= f; st.zins += f }
        const e = {}; for (const k of KEYS) e[k] = step(st.sig[k], k, S[k].bars, S[k].bars.findIndex(z => z.d === d), R[k], CFG);
        st.plan = { at: now, tag: d, e }; const V = val('c'); st.konto = V; st.peak = Math.max(st.peak, V); st.dd = Math.max(st.dd, 1 - V / st.peak); st.lastBar = d;
        st.lage = Object.fromEntries(KEYS.map(k => [k, r4(st.q[k] * b[k].c / V * (cfd ? 1 : BR.hebel[k]))])); st.ziel = Object.fromEntries(KEYS.map(k => [k, r4(e[k] * BR.stufe)])); st.last = Object.fromEntries(KEYS.map(k => [k, b[k].c]));
        log({ type: 'tagesstand', tag: d, konto: +V.toFixed(2), offen: KEYS.filter(k => st.q[k]).length, investiert: r4(KEYS.reduce((a, k) => a + st.q[k] * b[k].c, 0) / V), engagement: st.lage, zielMorgen: st.ziel }) } delete st.warn } }
  if (lines.length) { fs.appendFileSync(logf, lines.join('\n') + '\n'); fs.writeFileSync(OUT + '/state.json', JSON.stringify(st, null, 1)) }
  return { changed: lines.length > 0, summary: { name: BR.name, start: iso(st.start), konto: +st.konto.toFixed(2), rendite: st.konto / CFG.kapital - 1, rueckgang: r4(st.dd), trades: st.trades, trefferquote: st.trades ? r4(st.plus / st.trades) : null, offen: KEYS.filter(k => st.q[k]).map(k => ({ sym: BR.produkte[k], side: 1, e: st.pos[k].e, engagement: st.lage[k] })), letzterTag: st.lastBar, zielEngagement: st.ziel || null, kosten: +(st.kosten + st.zins).toFixed(2) } } }
