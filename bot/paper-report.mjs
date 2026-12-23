// Unabhängige Auswertung der Paper-Protokolle (liest nur, ändert keinen Bot): legacy-1.0, v2-1.0, r1-0.
// - Gesamt-Rückgang immer vom ursprünglichen Höchststand seit Start (ein Neustart nach dem Not-Aus setzt ihn NICHT zurück).
// - Längste Verlustphase, Marktexposition, Ergebnis vor und nach laufenden Kosten (bot/paper-costs.json).
import fs from 'fs';
const BOTS = { 'legacy-1.0': 'state/paper/legacy-1.0/log.jsonl', 'v2-1.0': 'state/paper/v2-1.0/log.jsonl', 'r1-0': 'state/paper-research/r1-0/log.jsonl', 'k1-0': 'state/paper-lab/k1-0/log.jsonl', 'v20-h1': 'state/paper-etf/v20-h1/log.jsonl', 'v23': 'state/paper-etf/v23/log.jsonl', 'v24-ibkr': 'state/paper-etf/v24-ibkr/log.jsonl', 'v24-cfd': 'state/paper-etf/v24-cfd/log.jsonl' };
const COST = JSON.parse(fs.readFileSync(new URL('./paper-costs.json', import.meta.url)));
const out = { at: new Date().toISOString(), costs: COST, bots: {} };
for (const [v, f] of Object.entries(BOTS)) {
  let L = []; try { L = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) } catch (e) { continue }
  const start = L.find(x => x.type === 'start'); if (!start) continue;
  const days = L.filter(x => x.type === 'tagesstand'), cap = start.capital || 1e4;
  const pts = [[Date.parse(start.t), cap], ...days.map(d => [Date.parse(d.t), d.konto])];
  let pk = cap, pkT = pts[0][0], dd = 0, uwBest = 0, uwFrom = null, uwTo = null;
  for (const [t, k] of pts) { if (k >= pk) { pk = k; pkT = t } const d = 1 - k / pk; if (d > dd) dd = d; if (k < pk && t - pkT > uwBest) { uwBest = t - pkT; uwFrom = pkT; uwTo = t } }
  const last = pts[pts.length - 1][1], yrs = Math.max(1 / 365, (pts[pts.length - 1][0] - pts[0][0]) / 864e5 / 365);
  const exits = L.filter(x => x.type === 'ausstieg'), notaus = L.filter(x => x.type === 'notaus');
  const months = yrs * 12, costNow = COST.monthlyCHF * months;
  out.bots[v] = { start: start.t, tage: days.length, konto: last, renditeVorKosten: last / cap - 1, renditeNachKosten: (last - costNow) / cap - 1, kostenCHF: +costNow.toFixed(2),
    szenarien: COST.scenariosCHFperMonth.map(c => ({ chfProMonat: c, renditeNachKosten: (last - c * months) / cap - 1, kostenProJahrInProzentDesKapitals: c * 12 / cap })),
    hoechststand: pk, gesamtRueckgang: dd, laengsteVerlustphaseTage: Math.round(uwBest / 864e5), verlustphaseVon: uwFrom && new Date(uwFrom).toISOString().slice(0, 10), verlustphaseBis: uwTo && new Date(uwTo).toISOString().slice(0, 10),
    tageMitPosition: days.filter(d => d.offen > 0).length, investiertMittel: days.length ? days.reduce((a, d) => a + (d.investiert || 0), 0) / days.length : 0,
    trades: exits.length, notAusAusloesungen: notaus.length, hinweis: yrs < 1 ? 'weniger als ein Jahr – keine Jahresrendite ausgewiesen' : null };
}
fs.mkdirSync('state/paper', { recursive: true });
fs.writeFileSync('state/paper/report.json', JSON.stringify(out, null, 1));
fs.writeFileSync('state/.changed', '1');
console.log(Object.entries(out.bots).map(([v, b]) => v + ': ' + (b.renditeVorKosten * 100).toFixed(2) + ' % vor / ' + (b.renditeNachKosten * 100).toFixed(2) + ' % nach Kosten, Gesamt-Rückgang ' + (b.gesamtRueckgang * 100).toFixed(2) + ' %').join(' · '));
