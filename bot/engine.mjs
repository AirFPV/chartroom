// Reine Handelslogik des Auto-Traders (ohne Netzwerk) – damit sie getestet werden kann.
export const FEE = 0.001;
export const TFS = { '15m': 15, '1h': 60, '4h': 240, '1D': 1440 };
export const net = (side, e, x) => side * (x - e) / e - 2 * FEE;
export function closePos(st, px, t, reason) {
  const p = st.pos, pnl = net(p.side, p.e, px);
  st.trades.push({ side: p.side, e: p.e, x: px, t0: p.t, t1: t, pnl: +pnl.toFixed(5), why: reason, tier: p.tier || null });
  st.equity = +(st.equity * (1 + pnl)).toFixed(2); st.pos = null;
}
// st: Bot-Zustand, all: alle Kerzen inkl. der laufenden, C: CR_CORE, MODEL: model.json
export function step(st, all, C, MODEL) {
  const bars = all.slice(0, -1), n = bars.length;                 // nur abgeschlossene Kerzen
  if (n < 70) return st;
  const R = C.detect(bars);
  let start = bars.findIndex(b => b.t > (st.lastBar || 0)); if (start < 0) start = n;
  if (!st.lastBar) start = n - 1;                                   // nach Start nur die neueste Kerze
  for (let i = Math.max(60, start); i < n; i++) {
    const b = bars[i];
    if (st.pos && b.t > st.pos.t) {
      const p = st.pos, held = bars.filter(x => x.t > p.t && x.t <= b.t).length;
      const hitS = p.side > 0 ? b.l <= p.sl : b.h >= p.sl, hitT = p.side > 0 ? b.h >= p.tp : b.l <= p.tp;
      if (hitS) closePos(st, p.sl, b.t, 'Stopp');
      else if (hitT) closePos(st, p.tp, b.t, 'Ziel');
      else if (held >= C.MAXH) closePos(st, b.c, b.t, 'Zeit');
    }
    if (!st.pos) {
      const s = C.signal(MODEL, R, bars, i, 'crypto', C.tfGroup(st.tf));
      if (s && s.dir && (st.mode !== 'strong' || s.tier === 'stark'))
        st.pos = { side: s.dir, e: b.c, t: b.t, sl: s.stop, tp: s.target, tier: s.tier, p: +(s.dir > 0 ? s.pL : s.pS).toFixed(3) };
    }
    st.lastBar = b.t;
  }
  st.lastPx = all[all.length - 1].c;
  return st;
}
export const sig = st => JSON.stringify({ ...st, checked: 0, lastPx: 0, note: 0 });
