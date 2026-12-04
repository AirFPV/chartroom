// Handelslogik des Auto-Traders (ohne Netzwerk) – mit Risiko-Management und Selbsteinschätzung.
export const FEE = 0.001;
export const TFS = { '15m': 15, '1h': 60, '4h': 240, '1D': 1440 };
export function closePos(st, px, t, reason, C) {
  const p = st.pos, size = p.size || 1, move = p.side * (px - p.e) / p.e;
  const eff = C.tradeEff(p.side, size, p.e, px);
  st.trades.push({ side: p.side, e: p.e, x: px, t0: p.t, t1: t, pnl: +(move - 2 * FEE).toFixed(5), eff: +eff.toFixed(5), size, risk: p.risk || null, why: reason, tier: p.tier || null });
  st.equity = +(st.equity * (1 + eff)).toFixed(2); st.peak = Math.max(st.peak || st.capital, st.equity); st.pos = null;
}
function openPos(st, s, b, C, MODEL, now) {
  const a = C.riskAssess(st, MODEL, now);
  if (a.setPause) { st.pauseUntil = a.setPause; st.pauseWhy = a.reasons[0]; }
  st.assess = { mode: a.setPause ? 'pause' : a.mode, reasons: a.reasons, at: now };
  if (a.mode === 'pause' || a.setPause) return;
  const sz = C.riskSize(s, st, MODEL, a, b.c); if (!sz) return;
  st.pos = { side: s.dir, e: b.c, t: b.t, sl: s.stop, tp: s.target, atr: s.atr, tier: s.tier, p: +(s.dir > 0 ? s.pL : s.pS).toFixed(3), size: sz.size, risk: sz.risk, why: sz.why.concat(a.mult !== 1 ? a.reasons : []) };
}
// st: Bot-Zustand, all: alle Kerzen inkl. der laufenden, C: CR_CORE, MODEL: model.json
export function step(st, all, C, MODEL, now = Date.now()) {
  const bars = all.slice(0, -1), n = bars.length;
  if (n < 70) return st;
  if (st.peak == null) st.peak = st.equity;
  const R = C.detect(bars);
  let start = bars.findIndex(b => b.t > (st.lastBar || 0)); if (start < 0) start = n;
  if (!st.lastBar) start = n - 1;
  for (let i = Math.max(60, start); i < n; i++) {
    const b = bars[i];
    if (st.pos && b.t > st.pos.t) {
      const p = st.pos, held = bars.filter(x => x.t > p.t && x.t <= b.t).length;
      const hitS = p.side > 0 ? b.l <= p.sl : b.h >= p.sl, hitT = p.side > 0 ? b.h >= p.tp : b.l <= p.tp;
      if (hitS) closePos(st, p.sl, b.t, p.be ? 'Stopp (Einstand)' : 'Stopp', C);
      else if (hitT) closePos(st, p.tp, b.t, 'Ziel', C);
      else if (held >= C.MAXH) closePos(st, b.c, b.t, 'Zeit', C);
      else if (!p.be && p.atr && (p.side > 0 ? b.h - p.e : p.e - b.l) >= p.atr) {
        // Gewinne sichern: Stopp auf Einstand (+ Gebühren) nachziehen
        p.sl = +(p.e * (1 + p.side * 2 * FEE)).toFixed(8); p.be = true;
      }
    }
    if (!st.pos) {
      const s = C.signal(MODEL, R, bars, i, 'crypto', C.tfGroup(st.tf));
      if (s && s.dir && (st.mode !== 'strong' || s.tier === 'stark')) openPos(st, s, b, C, MODEL, now);
      else st.assess = Object.assign(C.riskAssess(st, MODEL, now), { at: now });
    }
    st.lastBar = b.t;
  }
  st.lastPx = all[all.length - 1].c;
  return st;
}
export const sig = st => JSON.stringify({ ...st, checked: 0, lastPx: 0, note: 0, assess: st.assess ? { mode: st.assess.mode, reasons: st.assess.reasons } : 0 });
