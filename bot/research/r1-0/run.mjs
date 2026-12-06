// Forschungsversion r1-0 (Paper-Trading, Spielgeld). Gewählt nach der Vorregistrierung bot/research-prereg.json (Änderung C1).
// Regeln = v2 (gleicher Engine-Code wie bot/frozen/v2-1.0) mit drei Unterschieden, die alle im Test so gerechnet wurden:
//  1. Not-Aus misst den Tageswert inkl. offener Positionen (≥ 15 % unter Höchststand) → 30 Tage keine neuen Einstiege, danach Neustart.
//  2. Coin-Auswahl wie im Test „PIT“: jeden Monat die 40 USDT-Paare mit dem höchsten Ø-Handelsvolumen der letzten 90 Tage (≥ 260 Tageskerzen).
//  3. Shorts nur, wenn es ein USDT-Perpetual gibt; Funding wird nachträglich gebucht, sobald das Monatsarchiv vorliegt.
// Diese Datei gehört zur eingefrorenen Version (MANIFEST.sha256). Änderungen nur als neue Version (z. B. r1-1).
import fs from 'fs';
import crypto from 'crypto';
import { execSync } from 'child_process';
export async function runResearch(DIR, OUT, now = Date.now()) {
  const sha = b => crypto.createHash('sha256').update(b).digest('hex'), iso = t => new Date(t).toISOString(), day = t => iso(t).slice(0, 10);
  fs.mkdirSync(OUT, { recursive: true });
  const logf = OUT + '/log.jsonl'; let prev = '0'; try { const L = fs.readFileSync(logf, 'utf8').trim().split('\n').filter(Boolean); if (L.length) prev = sha(L[L.length - 1]) } catch (e) {}
  const lines = []; const log = o => { const line = JSON.stringify({ t: iso(now), ver: 'r1-0', ...o, prev }); prev = sha(line); lines.push(line) };
  const flush = () => { if (lines.length) fs.appendFileSync(logf, lines.join('\n') + '\n'); return lines.length > 0 };
  await import(new URL('core.js', DIR)); const C = globalThis.CR_CORE; delete globalThis.CR_CORE;
  const ENG = await import(new URL('engine.mjs', DIR)); const MODEL = JSON.parse(fs.readFileSync(new URL('model.json', DIR))); const CFG = JSON.parse(fs.readFileSync(new URL('config.json', DIR)));
  const get = async (path) => { for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + path); if (r.ok) return await r.json() } catch (e) {} } return null };
  const kl = async (s, n = 500) => { const j = await get('/api/v3/klines?symbol=' + s + '&interval=1d&limit=' + n); return Array.isArray(j) ? j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] })) : null };
  const s3 = async prefix => { const out = []; let marker = ''; for (let k = 0; k < 20; k++) { const r = await fetch('https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=' + encodeURIComponent(prefix) + (marker ? '&marker=' + encodeURIComponent(marker) : '')); if (!r.ok) break; const x = await r.text();
    for (const m of x.matchAll(/<(Prefix|Key)>([^<]+)<\/(Prefix|Key)>/g)) if (m[2] !== prefix) out.push(m[2]); if (!/<IsTruncated>true/.test(x)) break; const nm = x.match(/<NextMarker>([^<]+)<\/NextMarker>/); marker = nm ? nm[1] : out[out.length - 1] } return out };
  // Zustand
  let st = null; try { st = JSON.parse(fs.readFileSync(OUT + '/state.json')) } catch (e) {}
  if (!st) { st = { id: 'paper-r1-0', ...CFG.state, syms: [], status: 'running', capital: 1e4, equity: 1e4, peak: 1e4, trades: [], subs: {}, start: now, version: 'r1-0', pkM: 1e4, haltUntil: 0, univ: null, fundBooked: {} }; log({ type: 'start', capital: 1e4, config: CFG.state, prereg: CFG.prereg }) }
  // 1) Monatliche Coin-Auswahl (Daten bis gestern)
  const month = day(now).slice(0, 7);
  if (!st.univ || st.univ.month !== month) {
    const BAD = new RegExp(CFG.badBase); const tick = await get('/api/v3/ticker/24hr');
    let cand = Array.isArray(tick) ? tick.filter(x => /^[A-Z0-9]{2,15}USDT$/.test(x.symbol) && !BAD.test(x.symbol.slice(0, -4))).sort((a, b) => +b.quoteVolume - +a.quoteVolume).slice(0, 150).map(x => x.symbol) : [];
    const rank = []; for (const s of cand) { const B = await kl(s, 400); if (!B) continue; const done = B.filter(b => b.t < Date.parse(month + '-01T00:00:00Z')); if (done.length < 260 || Date.parse(month + '-01') - done[done.length - 1].t > 3 * 864e5) continue; const L = done.slice(-90); rank.push([s, L.reduce((a, b) => a + (b.q || 0), 0) / 90]) }
    rank.sort((a, b) => b[1] - a[1]); const perps = new Set((await s3('data/futures/um/monthly/fundingRate/')).map(p => p.split('/')[5]).filter(Boolean));
    const top = rank.slice(0, 40).map(x => x[0]);
    st.univ = { month, syms: top, perp: Object.fromEntries(top.map(s => [s, [s, '1000' + s.slice(0, -4) + 'USDT', '1000000' + s.slice(0, -4) + 'USDT'].find(p => perps.has(p)) || null])) };
    log({ type: 'auswahl', monat: month, coins: top, ohnePerp: top.filter(s => !st.univ.perp[s]), kandidaten: cand.length });
  }
  // 2) Kursdaten: Auswahl + Coins mit offenen Positionen + BTC
  const open0 = Object.entries(st.subs).filter(([, v]) => v && v.pos).map(([k]) => k);
  const syms = [...new Set([...st.univ.syms, ...open0])]; const data = {}, stale = [], first = new Map();
  for (const s of new Set([...syms, 'BTCUSDT'])) { const B = await kl(s); if (!B || now - B[B.length - 1].t > 2 * 864e5) { stale.push(s); continue } data[s] = B; first.set(B[0], s) }
  if (stale.length) log({ type: 'daten', why: 'ausgelassen', coins: stale });
  // Delisting: offene Position ohne aktuelle Daten → zum letzten bekannten Kurs schliessen
  for (const s of open0) { const v = st.subs[s]; if (data[s]) { delete v.miss; continue } v.miss = v.miss || now; if (now - v.miss < 7 * 864e5) continue; const px = v.px || v.pos.e, w = { ...st, sym: s, pos: v.pos, trades: st.trades }; ENG.closePos(w, px, now, 'Keine Kursdaten/Delisting', C); st.equity = w.equity; st.peak = Math.max(st.peak, st.equity); v.pos = null; log({ type: 'ausstieg', sym: s, grund: 'Keine Kursdaten/Delisting (7 Tage)', kurs: px }) }
  st.syms = syms.filter(s => data[s]);
  // 3) Signale mit Short-Sperre ohne Perpetual (Kennung über die erste Kerze der Reihe)
  const symOf = B => first.get(B[0]) || null, accWhy = {};
  const Cw = { ...C, trendSignal: (R, B, i, L) => { const s = C.trendSignal(R, B, i, L); if (s && s.dir < 0) { const y = symOf(B); if (y && !st.univ.perp[y]) { accWhy[y] = 'Short ohne Perpetual gesperrt'; return null } } return s } };
  const sigs = []; for (const s of st.syms) { const all = data[s]; if (all.length < 260) continue; const bars = all.slice(0, -1), i = bars.length - 1, sub = st.subs[s] || {}; if (sub.lastBar && bars[i].t <= sub.lastBar) continue; const g = C.trendSignal(C.detect(bars), bars, i, 50); if (g && g.dir) sigs.push({ sym: s, bar: day(bars[i].t), dir: g.dir, close: bars[i].c, hadPos: !!sub.pos }) }
  const before = new Set(open0.filter(s => st.subs[s] && st.subs[s].pos)), nTr = st.trades.length;
  ENG.stepMulti(st, data, Cw, MODEL, now); st.checked = now;
  for (const t of st.trades.slice(nTr)) log({ type: 'ausstieg', sym: t.sym, side: t.side, einstieg: t.e, ausstieg: t.x, signalTag: day(t.t0), zeit: iso(t.t1), positionswert: t.size, risiko: t.risk, ergebnis: t.eff, R: t.risk ? +(t.eff / t.risk).toFixed(3) : null, grund: t.why });
  const after = Object.entries(st.subs).filter(([, v]) => v && v.pos);
  st.perpOf = st.perpOf || {}; for (const [s, v] of after) if (!before.has(s) && v.pos.side < 0) st.perpOf[s + '|' + v.pos.t] = st.univ.perp[s] || null;
  for (const [s, v] of after) if (!before.has(s)) log({ type: 'einstieg', sym: s, side: v.pos.side, kurs: v.pos.e, stopp: v.pos.sl, positionswert: v.pos.size, risiko: v.pos.risk, signalTag: day(v.pos.t) });
  for (const g of sigs) { const opened = after.some(([s]) => s === g.sym && !before.has(s)); log({ type: 'signal', ...g, ausgefuehrt: opened, grund: opened ? null : g.hadPos ? 'Position im Coin schon offen' : accWhy[g.sym] || (st.halted ? 'Not-Aus-Pause bis ' + day(st.haltUntil) : 'Limit: Positionen / Richtung / Gesamtrisiko / Grösse') }) }
  // 4) Funding nachbuchen (Shorts), sobald die Monatsdatei im Archiv liegt
  const curM = day(now).slice(0, 7);
  for (const t of st.trades.concat(after.map(([s, v]) => ({ sym: s, side: v.pos.side, size: v.pos.size, t0: v.pos.t, t1: now, open: true })))) {
    if (t.side > 0) continue; const perp = (st.perpOf || {})[t.sym + '|' + t.t0]; if (!perp) continue;
    for (let m = day(t.t0 + 864e5).slice(0, 7); m <= day(t.t1).slice(0, 7) && m < curM; m = day(Date.parse(m + '-01T00:00:00Z') + 32 * 864e5).slice(0, 7)) {
      const key = t.sym + '|' + t.t0 + '|' + m; if (st.fundBooked[key]) continue;
      try { const r = await fetch('https://data.binance.vision/data/futures/um/monthly/fundingRate/' + perp + '/' + perp + '-fundingRate-' + m + '.zip'); if (!r.ok) continue; const f = '/tmp/fr_' + Math.random().toString(36).slice(2) + '.zip'; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); const csv = execSync('unzip -p ' + f).toString(); fs.unlinkSync(f);
        let sum = 0; for (const line of csv.split('\n')) { const a = line.split(','), x = +a[0]; if (!x || x <= t.t0 + 864e5 || x >= t.t1) continue; const v = +a[a.length - 1]; if (isFinite(v)) sum += v }
        const amt = t.size * sum; st.equity = +(st.equity * (1 + amt)).toFixed(2); st.fundBooked[key] = amt; log({ type: 'funding', sym: t.sym, perp, monat: m, anteil: +amt.toFixed(6), offen: !!t.open }) } catch (e) {} } }
  // 5) Tageswert, Not-Aus auf Tageswert, Tagesstand
  let o = 0, g = 0; for (const [s, v] of after) { const px = data[s] ? data[s][data[s].length - 1].c : v.pos.e; o += C.tradeEff(v.pos.side, v.pos.size, v.pos.e, px) - 2 * (st.slip || 0) * v.pos.size; g += v.pos.size }
  const ev = st.equity * (1 + o);
  if (st.halted && now >= st.haltUntil) { st.halted = false; st.pkM = ev; log({ type: 'neustart', konto: +ev.toFixed(2) }) }
  else if (!st.halted) { st.pkM = Math.max(st.pkM, ev); if (ev / st.pkM - 1 <= -.15) { st.halted = true; st.haltUntil = now + 30 * 864e5; log({ type: 'notaus', konto: +ev.toFixed(2), hoechst: +st.pkM.toFixed(2), bis: day(st.haltUntil) }) } }
  if (st.lastDay !== day(now)) { st.lastDay = day(now); log({ type: 'tagesstand', konto: +ev.toFixed(2), realisiert: st.equity, offen: after.length, investiert: +g.toFixed(3), notAus: !!st.halted }) }
  fs.writeFileSync(OUT + '/state.json', JSON.stringify(st));
  const tr = st.trades; const summary = { name: CFG.name, start: iso(st.start), konto: +ev.toFixed(2), rendite: +(ev / 1e4 - 1).toFixed(4), realisiert: st.equity, trades: tr.length, gewinner: tr.filter(t => t.eff > 0).length, R: +tr.reduce((a, t) => a + (t.risk ? t.eff / t.risk : 0), 0).toFixed(2), offen: after.map(([s, v]) => ({ sym: s, side: v.pos.side, e: v.pos.e, sl: v.pos.sl })), notAus: !!st.halted, rueckgangTageswert: +(1 - ev / st.pkM).toFixed(4), auswahl: st.univ.month };
  return { changed: flush(), summary } }
