// Eingefrorener Paper-Vergleich (Spielgeld): bisheriger Bot (legacy-1.0) und v2 (v2-1.0) laufen parallel mit je 10'000.
// - Jede Version lädt NUR ihren eigenen, eingefrorenen Code aus bot/frozen/<version>/ (core.js, engine.mjs, model.json, config.json).
// - Vor jedem Lauf werden die SHA-256-Prüfsummen gegen MANIFEST.sha256 geprüft. Weicht eine Datei ab, handelt die Version nicht.
//   Änderungen an Regeln = neuer Ordner mit neuer Versionsnummer (z. B. v2-1.1), nie Änderungen in einem bestehenden Ordner.
// - Protokoll: state/paper/<version>/log.jsonl (nur anhängen, jede Zeile enthält die Prüfsumme der vorigen → nachträgliche Änderungen fallen auf).
//   Protokolliert werden: jedes Signal der letzten Tageskerze, Ausführung oder Grund der Nicht-Ausführung, jeder Ausstieg, Tagesstand.
// - Keine echten Orders, keine Börsenschlüssel. Kursdaten: öffentliche Binance-Tageskerzen.
import fs from 'fs';
import crypto from 'crypto';
globalThis.window = globalThis;
const VERS = ['legacy-1.0', 'v2-1.0'];
const ROOT = 'state/paper';
const CAP = 10000;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const iso = t => new Date(t).toISOString();
const now = Date.now();

async function klines(sym) {
  for (const host of ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us']) {
    try { const r = await fetch(`${host}/api/v3/klines?symbol=${sym}&interval=1d&limit=500`); if (!r.ok) continue; const j = await r.json(); if (!Array.isArray(j) || !j.length) continue;
      return j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] })) } catch (e) {} }
  return null }
let FG = null;
try { const r = await fetch('https://api.alternative.me/fng/?limit=1'); const j = await r.json(); FG = +j.data[0].value; if (!(FG >= 0 && FG <= 100)) FG = null } catch (e) {}

const DATA = {}; const summary = { at: iso(now), fg: FG, versions: {} };
let changed = false;
for (const ver of VERS) {
  const dir = new URL('./frozen/' + ver + '/', import.meta.url), out = `${ROOT}/${ver}`;
  fs.mkdirSync(out, { recursive: true });
  const logf = `${out}/log.jsonl`; let prev = '0'; try { const L = fs.readFileSync(logf, 'utf8').trim().split('\n').filter(Boolean); if (L.length) prev = sha(L[L.length - 1]) } catch (e) {}
  const lines = []; const log = o => { const line = JSON.stringify({ t: iso(now), ver, ...o, prev }); prev = sha(line); lines.push(line) };
  // 1) Prüfsummen
  const man = fs.readFileSync(new URL('MANIFEST.sha256', dir), 'utf8').trim().split('\n').map(l => l.split(/\s+/));
  const bad = man.filter(([h, f]) => sha(fs.readFileSync(new URL(f, dir))) !== h).map(x => x[1]);
  if (bad.length) { log({ type: 'error', why: 'Prüfsumme weicht ab: ' + bad.join(', ') + ' – Version handelt nicht' }); fs.appendFileSync(logf, lines.join('\n') + '\n'); summary.versions[ver] = { error: 'Prüfsumme weicht ab' }; changed = true; continue }
  // 2) eingefrorenen Code laden (jede Version ihr eigenes core.js / engine.mjs)
  await import(new URL('core.js', dir)); const C = globalThis.CR_CORE; delete globalThis.CR_CORE;
  const ENG = await import(new URL('engine.mjs', dir)); const MODEL = JSON.parse(fs.readFileSync(new URL('model.json', dir))); const CFG = JSON.parse(fs.readFileSync(new URL('config.json', dir)));
  // 3) Zustand
  let st = null; try { st = JSON.parse(fs.readFileSync(`${out}/state.json`)) } catch (e) {}
  if (!st) { st = { id: 'paper-' + ver, ...CFG.state, syms: ENG.MULTI.slice(), status: 'running', capital: CAP, equity: CAP, peak: CAP, trades: [], subs: {}, start: now, version: ver }; log({ type: 'start', capital: CAP, config: CFG.state, code: CFG.code, manifest: Object.fromEntries(man.map(([h, f]) => [f, h])) }) }
  if (FG != null) st.fg = FG;
  // 4) Kursdaten (für beide Versionen dieselben); veraltete Coins werden für BEIDE ausgelassen und protokolliert
  const data = {}, stale = [];
  for (const s of new Set(st.syms.concat(['BTCUSDT']))) { if (!(s in DATA)) DATA[s] = await klines(s); const B = DATA[s]; if (!B) { stale.push(s + ' (keine Daten)'); continue }
    if (now - B[B.length - 1].t > 2 * 864e5) { stale.push(s); continue } data[s] = B }
  if (stale.length) log({ type: 'daten', why: 'ausgelassen', coins: stale });
  // 5) Signale der letzten abgeschlossenen Tageskerze (nur neue Kerzen) – unabhängig davon, ob gehandelt wird
  const accWhy = {}; const Cw = { ...C, accept: (...a) => { const r = C.accept(...a); if (!r.ok && a[4] && a[4].sym) accWhy[a[4].sym] = r.why; return r } };
  const sigs = [];
  for (const s of st.syms) { const all = data[s]; if (!all || all.length < 260) continue; const bars = all.slice(0, -1), i = bars.length - 1, sub = st.subs[s] || {};
    if (sub.lastBar && bars[i].t <= sub.lastBar) continue;
    const R = C.detect(bars); const sg = CFG.state.sig === 'trend' ? C.trendSignal(R, bars, i, CFG.state.don || 50) : C.signal(MODEL, R, bars, i, 'crypto', C.tfGroup(st.tf));
    if (sg && sg.dir) sigs.push({ sym: s, bar: iso(bars[i].t).slice(0, 10), dir: sg.dir, tier: sg.tier || null, p: +(sg.dir > 0 ? sg.pL : sg.pS || 0).toFixed(3), close: bars[i].c, atr: +(sg.atr || 0).toPrecision(6), hadPos: !!sub.pos }) }
  // 6) Schritt mit dem eingefrorenen Code
  const before = new Set(Object.entries(st.subs).filter(([, v]) => v && v.pos).map(([k]) => k)), nTr = st.trades.length;
  ENG.stepMulti(st, data, Cw, MODEL, now); st.checked = now;
  for (const t of st.trades.slice(nTr)) log({ type: 'ausstieg', sym: t.sym, side: t.side, einstieg: t.e, ausstieg: t.x, signalTag: iso(t.t0).slice(0, 10), zeit: iso(t.t1), positionswert: t.size, risiko: t.risk, ergebnis: t.eff, R: t.risk ? +(t.eff / t.risk).toFixed(3) : null, grund: t.why });
  const after = Object.entries(st.subs).filter(([, v]) => v && v.pos);
  for (const [s, v] of after) if (!before.has(s)) log({ type: 'einstieg', sym: s, side: v.pos.side, kurs: v.pos.e, stopp: v.pos.sl, positionswert: v.pos.size, risiko: v.pos.risk, signalTag: iso(v.pos.t).slice(0, 10), gruende: v.pos.why || [] });
  for (const g of sigs) { const opened = after.some(([s, v]) => s === g.sym && !before.has(s)); log({ type: 'signal', ...g, ausgefuehrt: opened, grund: opened ? null : g.hadPos ? 'Position im Coin schon offen' : accWhy[g.sym] || (st.halted ? 'Not-Aus' : st.assess && st.assess.mode === 'pause' ? 'Pause: ' + (st.assess.reasons || [])[0] : 'Limit: Positionen / Richtung / Gesamtrisiko / Grösse') }) }
  // 7) Tagesstand (Mark-to-Market mit Schlusskurs-Näherung = letzter Kurs)
  let open = 0, gross = 0; for (const [s, v] of after) { const px = data[s] ? data[s][data[s].length - 1].c : v.pos.e; open += C.tradeEff(v.pos.side, v.pos.size, v.pos.e, px) - 2 * (st.slip || 0) * v.pos.size; gross += v.pos.size }
  const eqm = st.equity * (1 + open), day = iso(now).slice(0, 10);
  if (st.lastDay !== day) { st.lastDay = day; log({ type: 'tagesstand', konto: +eqm.toFixed(2), realisiert: st.equity, offen: after.length, investiert: +gross.toFixed(3), notAus: !!st.halted }) }
  fs.writeFileSync(`${out}/state.json`, JSON.stringify(st));
  if (lines.length) { fs.appendFileSync(logf, lines.join('\n') + '\n'); changed = true }
  const tr = st.trades; summary.versions[ver] = { name: CFG.name, start: iso(st.start), konto: +eqm.toFixed(2), rendite: +(eqm / CAP - 1).toFixed(4), realisiert: st.equity, trades: tr.length, gewinner: tr.filter(t => t.eff > 0).length,
    R: +tr.reduce((a, t) => a + (t.risk ? t.eff / t.risk : 0), 0).toFixed(2), offen: after.map(([s, v]) => ({ sym: s, side: v.pos.side, e: v.pos.e, sl: v.pos.sl })), notAus: !!st.halted, rueckgang: +(1 - st.equity / Math.max(st.peak || CAP, st.equity)).toFixed(4) };
  console.log(ver, 'Konto', eqm.toFixed(2), 'Trades', tr.length, 'offen', after.length, 'Signale', sigs.length) }
fs.mkdirSync(ROOT, { recursive: true });
fs.writeFileSync(`${ROOT}/summary.json`, JSON.stringify(summary, null, 1));
if (changed) fs.writeFileSync('state/.changed', '1');
