// Handelslogik des Auto-Traders (ohne Netzwerk) – mit Risiko-Management und Selbsteinschätzung.
export const FEE = 0.001;
export const TFS = { '5m': 5, '15m': 15, '1h': 60, '4h': 240, '1D': 1440 };
export function closePos(st, px, t, reason, C) {
  const p = st.pos, size = p.size || 1, move = p.side * (px - p.e) / p.e, slip = st.slip || 0;
  const eff = C.tradeEff(p.side, size, p.e, px) - 2 * slip * size;
  st.trades.push({ sym: st.sym || null, side: p.side, e: p.e, x: px, t0: p.t, t1: t, pnl: +(move - 2 * (FEE + slip)).toFixed(5), eff: +eff.toFixed(5), size, risk: p.risk || null, why: reason, tier: p.tier || null, ...(p.news ? { news: 1 } : {}) });
  st.equity = +(st.equity * (1 + eff)).toFixed(2); st.peak = Math.max(st.peak || st.capital, st.equity); st.pos = null;
}
export function openPos(st, s, b, C, MODEL, now, R, bars, i) {
  if (st.longOnly && s.dir < 0) { st.skip = { why: 'Nur Long eingestellt', at: b.t }; return; }
  if (st.maxSide && st.sideCount && (st.sideCount[s.dir] || 0) >= st.maxSide) { st.skip = { why: 'Schon ' + st.maxSide + ' Positionen in dieselbe Richtung (Klumpenrisiko)', at: b.t }; return; }
  if (st.blockOpen) { st.skip = { why: 'Schon ' + st.maxOpen + ' Positionen offen', at: b.t }; return; }
  const a = C.riskAssess(st, MODEL, now), lr = st.noLearn ? { notes: [], mult: 1, onlyStrong: false, margin: 0, pause: null } : C.learn(st, MODEL, now);
  st.learn = { notes: lr.notes, mult: lr.mult, onlyStrong: lr.onlyStrong, margin: lr.margin, at: now };
  if (lr.pause && !a.setPause && a.mode !== 'pause') { a.setPause = lr.pause; a.reasons = [lr.notes[lr.notes.length - 1]]; }
  if (a.setPause) { st.pauseUntil = a.setPause; st.pauseWhy = a.reasons[0]; }
  st.assess = { mode: a.setPause ? 'pause' : a.mode, reasons: a.reasons, at: now };
  if (a.mode === 'pause' || a.setPause) return;
  const ok = C.accept(s, R, bars, i, st, MODEL, lr);
  if (!ok.ok) { st.skip = { why: ok.why, at: b.t }; if (st.onBlock) st.onBlock({ t: b.t, sym: st.sym, dir: s.dir, why: ok.why, i, nextOpen: st.nextOpen, atr: s.atr }); return; }
  if (st.conv > 1) { const p = s.dir > 0 ? s.pL : s.pS, th = MODEL && MODEL.lr ? (s.dir > 0 ? MODEL.lr.th.long : MODEL.lr.th.short) : .45; s = { ...s, conv: (ok.agree || 0) + (p >= th + .05 ? 1 : 0) }; }
  const e = st.legacyEntry ? b.c : (st.bt ? (st.nextOpen || b.c) : (st.livePx || b.c));
  const s0 = s; s = { ...s, atr: st.slx ? s.atr * st.slx / C.SL : s.atr, stop: +(e - s.dir * (st.slx || C.SL) * s0.atr).toFixed(8) };
  const sz = C.riskSize(s, st, MODEL, a, e, lr); if (!sz) return;
  // keine verdeckte Hebelwirkung: Positionswert und Gesamtinvestition begrenzen
  if (!st.legacySize) { const sd = (st.slx || C.SL) * s0.atr / e + 2 * C.RISK.fee, lim = Math.min(st.maxPos || .35, st.grossLeft != null ? st.grossLeft : 1);
    if (sz.size > lim) { sz.size = +lim.toFixed(4); sz.risk = +(lim * sd).toFixed(4); sz.why.push('Positionswert auf ' + Math.round(lim * 100) + ' % des Kontos begrenzt'); }
    if (sz.size < .02) { st.skip = { why: 'Kein Platz mehr: Konto schon zu ' + Math.round((1 - (st.grossLeft || 0)) * 100) + ' % investiert', at: b.t }; return; } }
  if (st.heatLeft != null && sz.risk > st.heatLeft + 1e-9) { st.skip = { why: 'Gesamtrisiko aller offenen Trades schon nahe ' + Math.round((st.maxHeat || .06) * 100) + ' %', at: b.t }; return; }
  st.skip = null;
  // News im Schattenmodus: nur protokollieren, was ein News-Veto blockiert hätte (prospektive Bewertung)
  if (st.newsShadow && s.dir > 0 && st.news && st.news.at && now - st.news.at < 12 * 36e5) { const cn = String(st.sym || '').replace(/USDT$/, ''), bl = (st.news.blocks || []).find(x => x.coin === cn && x.until > now);
    if (st.news.level === 'gefährlich' || (st.news.coins || []).includes(cn) || bl) { st.newsShadowLog = (st.newsShadowLog || []).slice(-200); st.newsShadowLog.push({ t: b.t, sym: st.sym, why: bl ? bl.type : st.news.level }) } }
  const tp = st.trail ? null : st.tpx ? +(e + s.dir * st.tpx * s0.atr).toFixed(8) : +(e + s.dir * C.TP * s0.atr).toFixed(8);
  st.pos = { side: s.dir, e, t: b.t, sl: s.stop, tp, trail: st.trail || 0, atr: s0.atr, tier: s.tier, p: +(s.dir > 0 ? s.pL : s.pS).toFixed(3), size: sz.size, risk: sz.risk, why: sz.why.concat(a.mult !== 1 ? a.reasons : [], ok.team || []) };
}
// Stopp/Ziel prüfen. Gefüllt wird wie eine echte Stopp-Order: zum Stoppkurs, bei einer Kurslücke zum Eröffnungskurs.
function exitCheck(st, b, C, onlyPrice, now) {
  const p = st.pos, lo = onlyPrice ? b.c : b.l, hi = onlyPrice ? b.c : b.h;
  const hitS = p.side > 0 ? lo <= p.sl : hi >= p.sl, hitT = p.tp != null && (p.side > 0 ? hi >= p.tp : lo <= p.tp);
  if (hitS) { const gap = p.side > 0 ? b.o < p.sl : b.o > p.sl; closePos(st, gap ? b.o : p.sl, onlyPrice ? now : b.t, p.tr ? 'Nachgezogener Stopp' : p.be ? 'Stopp (Einstand)' : 'Stopp', C); return true; }
  if (hitT) { closePos(st, p.tp, onlyPrice ? now : b.t, 'Ziel', C); return true; }
  return false;
}
// st: Bot-Zustand, all: alle Kerzen inkl. der laufenden, C: CR_CORE, MODEL: model.json
export function step(st, all, C, MODEL, now = Date.now()) {
  const bars = all.slice(0, -1), n = bars.length;
  if (n < 70) return st;
  if (st.peak == null) st.peak = st.equity;
  const R = C.detect(bars);
  let start = bars.findIndex(b => b.t > (st.lastBar || 0)); if (start < 0) start = n;
  if (!st.lastBar) start = n - 1;
  const now0 = now;
  for (let i = Math.max(60, start); i < n; i++) {
    const b = bars[i];
    if (st.bt) now = b.t + (st.barMs || 0);
    st.nextOpen = i + 1 < n ? bars[i + 1].o : all[n].o; st.livePx = all[n].c;
    if (st.pos && b.t > st.pos.t) {
      const p = st.pos, held = bars.filter(x => x.t > p.t && x.t <= b.t).length;
      if (exitCheck(st, b, C, false)) {}
      else if (held >= (p.trail ? (st.maxh || 60) : C.MAXH)) closePos(st, b.c, b.t, 'Zeit', C);
      else if (!p.be && p.atr && (p.side > 0 ? b.h - p.e : p.e - b.l) >= p.atr * (st.beAt || 1)) {
        // Gewinne sichern: Stopp auf Einstand (+ Gebühren) nachziehen
        p.sl = +(p.e * (1 + p.side * 2 * FEE)).toFixed(8); p.be = true;
      }
      // Gewinner laufen lassen: Stopp im Abstand trail×ATR hinter dem Kurs nachziehen
      if (st.pos && p.trail && p.be && p.atr) { const ns = p.side > 0 ? b.h - p.trail * p.atr : b.l + p.trail * p.atr; if (p.side > 0 ? ns > p.sl : ns < p.sl) { p.sl = +ns.toFixed(8); p.tr = true; } }
    }
    if (!st.pos) {
      const s = st.sig === 'trend' ? C.trendSignal(R, bars, i, st.don || 50) : C.signal(MODEL, R, bars, i, 'crypto', C.tfGroup(st.tf));
      if (s && s.dir) { if (st.collect && i === n - 1) st.cand = { s, b, R, bars, i, nextOpen: st.nextOpen, livePx: st.livePx }; else openPos(st, s, b, C, MODEL, now, R, bars, i); }
      else { st.assess = Object.assign(C.riskAssess(st, MODEL, now), { at: now }); const lr = C.learn(st, MODEL, now); st.learn = { notes: lr.notes, mult: lr.mult, onlyStrong: lr.onlyStrong, margin: lr.margin, at: now }; }
    }
    st.lastBar = b.t;
  }
  // laufende Kerze: aktueller Kurs gegen Stopp/Ziel (damit kein Verlust über den Stopp hinaus läuft)
  const cur = all[all.length - 1];now = now0;
  if (st.pos && cur && !st.bt) exitCheck(st, cur, C, true, now);
  st.lastPx = cur.c;
  return st;
}
export const sig = st => JSON.stringify({ ...st, checked: 0, lastPx: 0, note: 0, nextOpen: 0, livePx: 0, subs: st.subs ? Object.fromEntries(Object.entries(st.subs).map(([k, v]) => [k, v && v.pos])) : 0, assess: st.assess ? { mode: st.assess.mode, reasons: st.assess.reasons } : 0, learn: st.learn ? st.learn.notes : 0 });

// ---------- Multi-Coin: mehrere Kryptos, gemeinsames Konto, höchstens maxOpen Positionen ----------
export const MULTI = ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
const SHARED = ['equity', 'peak', 'pauseUntil', 'pauseWhy', 'assess', 'learn', 'skip', 'ddFloor', 'resumed', 'newsShadowLog', 'halted'];
export function stepMulti(st, data, C, MODEL, now = Date.now()) {
  st.subs = st.subs || {}; const maxOpen = st.maxOpen || 3, maxHeat = st.maxHeat || .06;
  const ctx = sym => { const open = Object.entries(st.subs).filter(([k, v]) => k !== sym && v && v.pos), sideCount = { 1: 0, '-1': 0 };
    let heat = 0, gross = 0, nheat = 0; for (const [, w] of open) { sideCount[w.pos.side]++; heat += w.pos.risk || .01; gross += w.pos.size || 1; if (w.pos.news) nheat += w.pos.risk || .005; }
    return { blockOpen: open.length >= maxOpen, sideCount, heatLeft: Math.max(0, maxHeat - heat), grossLeft: st.legacySize ? null : Math.max(0, (st.maxGross || 1) - gross), newsLeft: Math.max(0, (st.newsBudget != null ? st.newsBudget : .01) - nheat) }; };
  const back = v => { for (const k of SHARED) { if (v[k] === undefined) delete st[k]; else st[k] = v[k]; } };
  // Markt-Regime aus Bitcoin (Tageskerzen-Basis: 200 Kerzen bei 1D, sonst entsprechend mehr)
  if (st.bear && data.BTCUSDT) { const B = data.BTCUSDT.slice(0, -1), n = Math.min(B.length, st.tf === '1D' ? 200 : st.tf === '4h' ? 1200 : 4800); if (B.length >= Math.min(n, 200)) { let s = 0; for (let k = B.length - n; k < B.length; k++) s += B[k].c; st.btcUp = B[B.length - 1].c > s / n; } }
  // 1) alle Coins prüfen: Ausstiege sofort, neue Signale der letzten Kerze nur sammeln
  const cands = [];
  for (const sym of st.syms || []) {
    const all = data[sym]; if (!all || all.length < 80) continue;
    // veraltete Kursdaten erkennen (live): letzte Kerze älter als 2 Zeitfenster → Coin auslassen und melden
    if (!st.bt && TFS[st.tf] && now - all[all.length - 1].t > 2 * TFS[st.tf] * 60000) { (st.stale = st.stale || {})[sym] = now; continue; } else if (st.stale) delete st.stale[sym];
    const sub = st.subs[sym] || {};
    const v = { ...st, sym, pos: sub.pos || null, lastBar: sub.lastBar || 0, maxOpen, maxHeat, ...ctx(sym), collect: true, subs: undefined, syms: undefined };
    v.trades = st.trades;
    step(v, all, C, MODEL, now);
    st.subs[sym] = { pos: v.pos, lastBar: v.lastBar, px: v.lastPx };
    back(v);
    if (v.cand && !v.pos) { const s = v.cand.s, th = MODEL && MODEL.lr ? (s.dir > 0 ? MODEL.lr.th.long : MODEL.lr.th.short) : .45; cands.push({ sym, c: v.cand, score: (s.dir > 0 ? s.pL : s.pS) - th + (s.tier === 'stark' ? .05 : 0) }); }
  }
  // 2) die überzeugendsten Signale zuerst eröffnen (bis Positions-, Richtungs- und Gesamtrisiko-Grenze)
  cands.sort((a, b) => b.score - a.score);
  newsOpen(st, data, C, MODEL, now, ctx);
  for (const k of cands) {
    const sub = st.subs[k.sym];
    const v = { ...st, sym: k.sym, pos: null, lastBar: sub.lastBar, maxOpen, maxHeat, ...ctx(k.sym), nextOpen: k.c.nextOpen, livePx: k.c.livePx, subs: undefined, syms: undefined };
    v.trades = st.trades;
    openPos(v, k.c.s, k.c.b, C, MODEL, now, k.c.R, k.c.bars, k.c.i);
    if (v.pos) sub.pos = v.pos;
    back(v);
  }
  return st;
}

// ---------- News-Trades (Experiment): klare, frische Auslöser aus den Schlagzeilen, kleines Risiko (0.5 %) ----------
function newsOpen(st, data, C, MODEL, now, ctx) {
  if (st.newsTrades === false || !Array.isArray(st.newsIdeas)) return;
  st.newsDone = (st.newsDone || []).slice(-60);
  const a = C.riskAssess(st, MODEL, now); if (a.mode === 'pause') return;
  for (const idea of st.newsIdeas) {
    if (!idea || idea.conf < 80 || st.newsDone.includes(idea.id) || now - idea.t > 6 * 36e5) continue;
    const sym = idea.coin + 'USDT', sub = st.subs[sym], all = data[sym];
    if (!sub || sub.pos || !all || all.length < 80 || !(st.syms || []).includes(sym)) continue;
    if (idea.dir > 0 && st.news && st.news.level === 'gefährlich') continue;
    const c = ctx(sym); if (c.blockOpen) continue;
    const bars = all.slice(0, -1), R = C.detect(bars), atr = R.atr[bars.length - 1], e = all[all.length - 1].c; if (!atr || !e) continue;
    const risk = Math.min(.005, c.heatLeft, c.newsLeft), sd = 2 * atr / e; if (risk < .001) continue;
    let size = risk / (sd + 2 * FEE); size = Math.min(size, st.maxPos || .35, c.grossLeft != null ? c.grossLeft : 1); if (size < .02) continue;
    st.newsDone.push(idea.id);
    sub.pos = { side: idea.dir, e, t: all[all.length - 1].t, sl: +(e - idea.dir * 2 * atr).toFixed(8), tp: null, trail: 2, atr, tier: 'news', p: idea.conf / 100, size: +size.toFixed(4), risk: +(size * (sd + 2 * FEE)).toFixed(4), news: 1, idea: idea.id, why: ['News: ' + idea.why, idea.title] };
  }
}
