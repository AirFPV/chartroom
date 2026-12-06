// Labor-Kandidat k1-0 (Paper-Trading, Spielgeld 10'000 = 2 × 5'000). Gewählt nach bot/lab/REGISTER.md (R2, H5).
// Teil T (Trend): v2-Regeln (Schluss über 50-Tage-Hoch und MA200 → Long, gespiegelt Short mit Perpetual), Stopp 1.5 ATR,
//   Einstand ab +2 ATR, Nachziehen 3 ATR, max. 60 Tage, 0.5 % Risiko je Trade, max. 5 Positionen, 3 je Richtung, Gesamtrisiko 6 %.
// Teil RS (Relative Stärke): alle 7 Tage die 5 Coins mit der höchsten 30-Tage-Rendite (nur > 0), nur Long, nur wenn BTC über MA200;
//   Stopp 3 ATR, Ausstieg wenn nicht mehr unter den besten 10 oder BTC unter MA200; 0.5 % Risiko je Position.
// Coins: jeden Monat die 40 USDT-Paare mit dem höchsten Ø-Volumen der letzten 90 Tage (Vorauswahl Top 150 nach 24-h-Volumen).
// Korrekt ohne Fehler F1: Signale nur aus der jeweils letzten abgeschlossenen Tageskerze, kein Nachholen alter Kerzen.
// Kosten: 0.1 % Gebühr + 0.05 % Slippage je Seite; Funding für Shorts wird nachgebucht, sobald das Monatsarchiv vorliegt.
// Teil der eingefrorenen Version (MANIFEST.sha256). Änderungen nur als neue Version.
import fs from 'fs';
import crypto from 'crypto';
import { execSync } from 'child_process';
export async function runK1(DIR, OUT, now = Date.now()) {
  const sha = b => crypto.createHash('sha256').update(b).digest('hex'), iso = t => new Date(t).toISOString(), day = t => iso(t).slice(0, 10), D = 864e5;
  const CFG = JSON.parse(fs.readFileSync(new URL('config.json', DIR))), FEE = CFG.fee, SLIP = CFG.slip;
  await import(new URL('core.js', DIR)); const C = globalThis.CR_CORE; delete globalThis.CR_CORE;
  fs.mkdirSync(OUT, { recursive: true });
  const logf = OUT + '/log.jsonl'; let prev = '0'; try { const L = fs.readFileSync(logf, 'utf8').trim().split('\n').filter(Boolean); if (L.length) prev = sha(L[L.length - 1]) } catch (e) {}
  const lines = [], log = o => { const line = JSON.stringify({ t: iso(now), ver: 'k1-0', ...o, prev }); prev = sha(line); lines.push(line) };
  const get = async p => { for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + p); if (r.ok) return await r.json() } catch (e) {} } return null };
  const kl = async (s, n = 400) => { const j = await get('/api/v3/klines?symbol=' + s + '&interval=1d&limit=' + n); return Array.isArray(j) ? j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] })) : null };
  const s3 = async prefix => { const out = []; let marker = ''; for (let k = 0; k < 20; k++) { const r = await fetch('https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=' + encodeURIComponent(prefix) + (marker ? '&marker=' + encodeURIComponent(marker) : '')); if (!r.ok) break; const x = await r.text();
    for (const m of x.matchAll(/<(Prefix|Key)>([^<]+)<\/(Prefix|Key)>/g)) if (m[2] !== prefix) out.push(m[2]); if (!/<IsTruncated>true/.test(x)) break; const nm = x.match(/<NextMarker>([^<]+)<\/NextMarker>/); marker = nm ? nm[1] : out[out.length - 1] } return out };
  let st = null; try { st = JSON.parse(fs.readFileSync(OUT + '/state.json')) } catch (e) {}
  if (!st) { st = { start: now, univ: null, lastBar: 0, lastReb: 0, perpOf: {}, fundBooked: {}, sleeves: { T: { eq: 5000, pos: {}, trades: [] }, RS: { eq: 5000, pos: {}, trades: [] } } }; log({ type: 'start', kapital: 10000, aufteilung: { T: 5000, RS: 5000 }, config: CFG }) }
  // 1) Monatliche Coin-Auswahl
  const month = day(now).slice(0, 7);
  if (!st.univ || st.univ.month !== month) { const BAD = new RegExp(CFG.badBase), tick = await get('/api/v3/ticker/24hr');
    const cand = Array.isArray(tick) ? tick.filter(x => /^[A-Z0-9]{2,15}USDT$/.test(x.symbol) && !BAD.test(x.symbol.slice(0, -4))).sort((a, b) => +b.quoteVolume - +a.quoteVolume).slice(0, 150).map(x => x.symbol) : [];
    const m0 = Date.parse(month + '-01T00:00:00Z'), rank = [];
    for (const s of cand) { const B = await kl(s, 400); if (!B) continue; const done = B.filter(b => b.t < m0); if (done.length < 260 || m0 - done[done.length - 1].t > 3 * D) continue; rank.push([s, done.slice(-90).reduce((a, b) => a + (b.q || 0), 0) / 90]) }
    rank.sort((a, b) => b[1] - a[1]); const perps = new Set((await s3('data/futures/um/monthly/fundingRate/')).map(p => p.split('/')[5]).filter(Boolean)), top = rank.slice(0, 40).map(x => x[0]);
    st.univ = { month, syms: top, perp: Object.fromEntries(top.map(s => [s, [s, '1000' + s.slice(0, -4) + 'USDT', '1000000' + s.slice(0, -4) + 'USDT'].find(p => perps.has(p)) || null])) };
    log({ type: 'auswahl', monat: month, coins: top, ohnePerp: top.filter(s => !st.univ.perp[s]) }) }
  // 2) Kursdaten
  const open = [...new Set([...Object.keys(st.sleeves.T.pos), ...Object.keys(st.sleeves.RS.pos)])], syms = [...new Set([...st.univ.syms, ...open, 'BTCUSDT'])], data = {}, stale = [];
  for (const s of syms) { const B = await kl(s); if (!B || now - B[B.length - 1].t > 2 * D) { stale.push(s); continue } data[s] = { all: B, bars: B.slice(0, -1), R: C.detect(B.slice(0, -1)) } }
  if (stale.length) log({ type: 'daten', why: 'ausgelassen', coins: stale });
  const px = s => data[s] ? data[s].all[data[s].all.length - 1].c : null;
  const closeP = (sl, s, p, x, t, why) => { let eff = p.side * (x - p.e) / p.e * p.size - 2 * (FEE + SLIP) * p.size; sl.eq *= 1 + eff; sl.trades.push({ sym: s, side: p.side, e: p.e, x, t0: p.t, t1: t, size: p.size, risk: p.risk, eff, why }); delete sl.pos[s];
    log({ type: 'ausstieg', teil: sl === st.sleeves.T ? 'T' : 'RS', sym: s, side: p.side, einstieg: p.e, ausstieg: x, positionswert: p.size, risiko: p.risk, ergebnis: +eff.toFixed(6), R: +(eff / p.risk).toFixed(3), grund: why }) };
  // 3) Bestehende Positionen mit allen seit dem letzten Lauf abgeschlossenen Kerzen führen (Stopp, Lücke, Zeit, Einstand, Nachziehen)
  for (const [name, sl] of Object.entries(st.sleeves)) for (const [s, p] of Object.entries(sl.pos)) {
    if (!data[s]) { p.miss = p.miss || now; if (now - p.miss > 7 * D) closeP(sl, s, p, p.last || p.e, now, 'Keine Kursdaten/Delisting (7 Tage)'); continue } delete p.miss;
    for (const b of data[s].bars) { if (b.t <= Math.max(p.t, p.done || 0)) continue; p.done = b.t; p.last = b.c; p.held = (p.held || 0) + 1;
      const hit = p.side > 0 ? b.l <= p.sl : b.h >= p.sl; if (hit) { closeP(sl, s, p, (p.side > 0 ? b.o < p.sl : b.o > p.sl) ? b.o : p.sl, b.t, p.tr ? 'Nachgezogener Stopp' : p.be ? 'Stopp (Einstand)' : 'Stopp'); break }
      if (name === 'T') { if (p.held >= CFG.T.maxh) { closeP(sl, s, p, b.c, b.t, 'Zeit'); break }
        if (!p.be && (p.side > 0 ? b.h - p.e : p.e - b.l) >= p.atr * CFG.T.beAt) { p.sl = p.e * (1 + p.side * 2 * FEE); p.be = true }
        if (p.be) { const ns = p.side > 0 ? b.h - CFG.T.trail * p.atr : b.l + CFG.T.trail * p.atr; if (p.side > 0 ? ns > p.sl : ns < p.sl) { p.sl = ns; p.tr = true } } } } }
  // laufende Kerze gegen Stopp (Füllung zum Stoppkurs)
  for (const [name, sl] of Object.entries(st.sleeves)) for (const [s, p] of Object.entries(sl.pos)) { const c = px(s); if (c != null && (p.side > 0 ? c <= p.sl : c >= p.sl)) closeP(sl, s, p, p.sl, now, 'Stopp (laufende Kerze)') }
  const lastClosed = data.BTCUSDT ? data.BTCUSDT.bars[data.BTCUSDT.bars.length - 1].t : 0, newBar = lastClosed > st.lastBar;
  const btcUp = (() => { const B = data.BTCUSDT && data.BTCUSDT.bars; if (!B || B.length < 200) return null; let m = 0; for (let k = B.length - 200; k < B.length; k++) m += B[k].c; return B[B.length - 1].c > m / 200 })();
  const sigs = [];
  if (newBar) {
    // 4) Teil T: Signale nur aus der letzten abgeschlossenen Kerze
    const T = st.sleeves.T, cands = [];
    for (const s of st.univ.syms) { const d = data[s]; if (!d || T.pos[s] || d.bars.length < 261) continue; const B = d.bars, i = B.length - 1; if (B[i].t !== lastClosed) continue;
      const g = C.trendSignal(d.R, B, i, 50); if (!g) continue; const sg = { sym: s, dir: g.dir, atr: g.atr, bar: day(B[i].t) }; sigs.push(sg); cands.push(sg) }
    cands.sort((a, b) => (a.dir < 0 ? 0 : 1) - (b.dir < 0 ? 0 : 1)); // wie Engine/Labor: Shorts zuerst, dann nach Volumen-Rang
    for (const c of cands) { const P = Object.values(T.pos), side = P.filter(p => p.side === c.dir).length, heat = P.reduce((a, p) => a + p.risk, 0), gross = P.reduce((a, p) => a + p.size, 0); let why = null;
      if (c.dir < 0 && !st.univ.perp[c.sym]) why = 'Short ohne Perpetual'; else if (P.length >= CFG.T.maxOpen) why = 'Positionen'; else if (side >= CFG.T.maxSide) why = 'Richtung';
      const e = px(c.sym), sd = CFG.T.SL * c.atr / e + 2 * FEE; let size = CFG.T.risk / sd, risk = CFG.T.risk; const lim = Math.min(CFG.T.maxPos, Math.max(0, 1 - gross)); if (size > lim) { size = lim; risk = lim * sd }
      if (!why && size < .02) why = 'Investition'; if (!why && risk > CFG.T.maxHeat - heat + 1e-9) why = 'Gesamtrisiko';
      c.teil = 'T'; c.ausgefuehrt = !why; c.grund = why;
      if (!why) { T.pos[c.sym] = { side: c.dir, e, t: lastClosed, sl: e - c.dir * CFG.T.SL * c.atr, atr: c.atr, size, risk, be: false, held: 0, done: lastClosed }; if (c.dir < 0) st.perpOf[c.sym + '|' + lastClosed] = st.univ.perp[c.sym];
        log({ type: 'einstieg', teil: 'T', sym: c.sym, side: c.dir, kurs: e, stopp: T.pos[c.sym].sl, positionswert: +size.toFixed(4), risiko: +risk.toFixed(4) }) } }
    // 5) Teil RS: alle 7 Tage umschichten
    const RS = st.sleeves.RS;
    if (lastClosed - st.lastReb >= 7 * D - 1) { st.lastReb = lastClosed; const sc = [];
      for (const s of st.univ.syms) { const d = data[s]; if (!d || d.bars.length < 261) continue; const B = d.bars, i = B.length - 1; if (B[i].t !== lastClosed) continue; const r = B[i].c / B[i - CFG.RS.lb].c - 1; if (r > 0 && d.R.atr[i]) sc.push([s, r, d.R.atr[i]]) }
      sc.sort((a, b) => b[1] - a[1]); const keep = new Set(sc.slice(0, CFG.RS.K * 2).map(x => x[0])), target = btcUp === false ? [] : sc.slice(0, CFG.RS.K);
      log({ type: 'rangliste', btcUeberMA200: btcUp, top10: sc.slice(0, 10).map(x => [x[0], +x[1].toFixed(4)]), ziel: target.map(x => x[0]) });
      for (const [s, p] of Object.entries(RS.pos)) if (!keep.has(s) || btcUp === false) closeP(RS, s, p, px(s) || p.last || p.e, now, btcUp === false ? 'BTC unter MA200' : 'Umschichtung');
      for (const [s, , atr] of target) { if (RS.pos[s]) continue; const P = Object.values(RS.pos), gross = P.reduce((a, p) => a + p.size, 0), heat = P.reduce((a, p) => a + p.risk, 0), e = px(s), sd = CFG.RS.SL * atr / e + 2 * FEE;
        let size = CFG.RS.risk / sd, risk = CFG.RS.risk; const lim = Math.min(CFG.RS.maxPos, Math.max(0, 1 - gross)); if (size > lim) { size = lim; risk = lim * sd } const ok = P.length < CFG.RS.K && size >= .02 && risk <= CFG.RS.maxHeat - heat + 1e-9;
        sigs.push({ teil: 'RS', sym: s, dir: 1, ausgefuehrt: ok, grund: ok ? null : 'Grenze' });
        if (ok) { RS.pos[s] = { side: 1, e, t: lastClosed, sl: e - CFG.RS.SL * atr, atr, size, risk, held: 0, done: lastClosed }; log({ type: 'einstieg', teil: 'RS', sym: s, side: 1, kurs: e, stopp: RS.pos[s].sl, positionswert: +size.toFixed(4), risiko: +risk.toFixed(4) }) } } }
    st.lastBar = lastClosed }
  for (const g of sigs) log({ type: 'signal', ...g });
  // 6) Funding nachbuchen (Shorts im Teil T)
  const T = st.sleeves.T, curM = day(now).slice(0, 7);
  for (const t of T.trades.concat(Object.entries(T.pos).map(([s, p]) => ({ sym: s, side: p.side, size: p.size, t0: p.t, t1: now, open: true })))) { if (t.side > 0) continue; const perp = st.perpOf[t.sym + '|' + t.t0]; if (!perp) continue;
    for (let m = day(t.t0 + D).slice(0, 7); m <= day(t.t1).slice(0, 7) && m < curM; m = day(Date.parse(m + '-01T00:00:00Z') + 32 * D).slice(0, 7)) { const key = t.sym + '|' + t.t0 + '|' + m; if (st.fundBooked[key] != null) continue;
      try { const r = await fetch('https://data.binance.vision/data/futures/um/monthly/fundingRate/' + perp + '/' + perp + '-fundingRate-' + m + '.zip'); if (!r.ok) continue; const f = '/tmp/k1_' + Math.random().toString(36).slice(2) + '.zip'; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); const csv = execSync('unzip -p ' + f).toString(); fs.unlinkSync(f);
        let sum = 0; for (const line of csv.split('\n')) { const a = line.split(','), x = +a[0]; if (!x || x <= t.t0 + D || x >= t.t1) continue; const v = +a[a.length - 1]; if (isFinite(v)) sum += v }
        const amt = t.size * sum; T.eq *= 1 + amt; st.fundBooked[key] = amt; log({ type: 'funding', sym: t.sym, perp, monat: m, anteil: +amt.toFixed(6), offen: !!t.open }) } catch (e) {} } }
  // 7) Tageswert inkl. offener Positionen, je Teil und gesamt
  const val = sl => { let o = 0, g = 0; for (const [s, p] of Object.entries(sl.pos)) { const c = px(s) || p.last || p.e; o += p.side * (c - p.e) / p.e * p.size - 2 * (FEE + SLIP) * p.size; g += p.size } return { v: sl.eq * (1 + o), g } };
  const vT = val(st.sleeves.T), vR = val(st.sleeves.RS), total = vT.v + vR.v;
  if (st.lastDay !== day(now)) { st.lastDay = day(now); log({ type: 'tagesstand', konto: +total.toFixed(2), T: +vT.v.toFixed(2), RS: +vR.v.toFixed(2), offen: Object.keys(st.sleeves.T.pos).length + Object.keys(st.sleeves.RS.pos).length, investiert: +((vT.g * vT.v + vR.g * vR.v) / total).toFixed(3) }) }
  fs.writeFileSync(OUT + '/state.json', JSON.stringify(st)); if (lines.length) fs.appendFileSync(logf, lines.join('\n') + '\n');
  const tr = st.sleeves.T.trades.concat(st.sleeves.RS.trades);
  return { changed: lines.length > 0, summary: { name: CFG.name, start: iso(st.start), konto: +total.toFixed(2), rendite: +(total / 1e4 - 1).toFixed(4), trades: tr.length, offen: [...Object.entries(st.sleeves.T.pos).map(([s, p]) => ({ teil: 'T', sym: s, side: p.side, e: p.e, sl: p.sl })), ...Object.entries(st.sleeves.RS.pos).map(([s, p]) => ({ teil: 'RS', sym: s, side: 1, e: p.e, sl: p.sl }))], T: +vT.v.toFixed(2), RS: +vR.v.toFixed(2), notAus: false } } }
