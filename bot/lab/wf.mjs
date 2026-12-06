// Walk-Forward über Kalenderjahre: Für jedes Testjahr Y wird unter den vorab festgelegten Varianten diejenige gewählt,
// die auf 2019 … Y−1 am besten war (Ziel: Calmar = CAGR / max. Rückgang, mind. 30 Trades); ihr Ergebnis im Jahr Y zählt.
// Die so zusammengesetzte Kurve verwendet nur Wahlen, die zum jeweiligen Zeitpunkt möglich gewesen wären.
import { metrics } from './sim.mjs';
export function walkForward(runs, years = [2021, 2022, 2023, 2024, 2025, 2026], minTrades = 30) {
  const keys = Object.keys(runs), daily = {}; for (const k of keys) { const e = runs[k].eqs; daily[k] = new Map(); for (let i = 1; i < e.length; i++) daily[k].set(e[i][0], e[i][1] / e[i - 1][1]) }
  const T = runs[keys[0]].eqs.map(x => x[0]); const picks = {}; let v = 1e4; const out = [];
  for (const Y of years) { const a = Date.UTC(2019, 0, 1), b = Date.UTC(Y, 0, 1) - 1; let best = null, bs = -Infinity;
    for (const k of keys) { const m = metrics(runs[k].eqs, runs[k].trades, a, b); if (m.trades < minTrades) continue; const sc = m.dd > 0 ? m.cagr / m.dd : m.cagr; if (sc > bs) { bs = sc; best = k } }
    picks[Y] = best || keys[0] }
  const first = Date.UTC(years[0], 0, 1);
  for (const t of T) { if (t < first) continue; const Y = new Date(t).getUTCFullYear(), k = picks[Y]; const f = daily[k].get(t); if (f) v *= f; out.push([t, v]) }
  return { picks, eqs: out, m: metrics(out, [], null, null) } }
