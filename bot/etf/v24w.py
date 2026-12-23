"""V24 – Gegentests: gleiche Regeln auf Märkten, die nicht im Nachhinein ausgesucht wurden; Nachbarwerte; Verzug; Kosten; kleine Konten."""
import numpy as np, json, math, v23, v24lib as L
TR = ['SI=F', 'HG=F', 'PL=F', 'CL=F', 'NG=F', 'ZC=F', 'ZW=F', 'ZS=F', 'KC=F', 'SB=F', 'CT=F', 'EURUSD=X', 'GBPUSD=X', 'JPY=X', 'AUDUSD=X', 'CHF=X', 'EEM', 'VNQ']; IX = ['IWM', 'EFA', '^GDAXI', '^N225', '^FTSE', '^HSI', '^FCHI', 'XLK', 'SMH', 'EEM']; CO = ['ETH-USD', 'LTC-USD', 'XRP-USD', 'BNB-USD', 'ADA-USD', 'DOGE-USD', 'BCH-USD', 'LINK-USD', 'XLM-USD', 'TRX-USD', 'ETC-USD', 'EOS-USD']
need = [s for s in dict.fromkeys(TR + IX + CO) if not v23.fn(s).exists()]; v23.SYMS = need
if need: v23.fetch()
D = L.Data(); B = L.Book(D); FULL = ('2000-01-03', '2026-12-22'); i0, i1 = D.rng(*FULL)
def sr(e, A, cost=.0005): x = L.sleeve(L.sized(e, A, .2, 3), A, D, cost=cost)[i0:i1 + 1]; f = int(np.argmax(~np.isnan(A[3, i0:i1 + 1]))) + 220; return L.st(x[f:])['SR']
def block(t, names, rule, ref, cost=.0005):
    R = {s: sr(rule(v23.ohlc(s, D.cal)), v23.ohlc(s, D.cal), cost) for s in names}; v = sorted(R.items(), key=lambda z: -z[1]); print(f"\n{t}\n  " + ', '.join(f'{k} {x:.2f}' for k, x in v)); print(f"  Median {np.median(list(R.values())):.2f}, Mittel {np.mean(list(R.values())):.2f}, positiv {sum(x > 0 for x in R.values())}/{len(R)} | gewählter Markt {ref:.2f}"); return R
out = {}
out['trend'] = block('Trend-Mix (SMA 50–200, nur Long, Sharpe über Geldmarkt) auf anderen Rohstoffen, Währungen, Fonds – Vergleich Gold', TR, L.trend_mix, sr(L.trend_mix(D.A['G']), D.A['G']))
out['dip'] = block('Rücksetzer-Mix auf anderen Aktienmärkten – Vergleich Nasdaq', IX + ['SPY'], L.dip_mix, sr(L.dip_mix(D.A['N']), D.A['N']))
out['coin'] = block('Trend-Mix auf anderen Coins – Vergleich Bitcoin (heutige Coins, Pleiten fehlen!)', CO, L.trend_mix, sr(L.trend_mix(D.A['C']), D.A['C'], .0015), .0015)
P = [('2000-2007', '2000-01-03', '2007-12-31'), ('2008-2015', '2008-01-02', '2015-12-31'), ('2016-2026', '2016-01-04', '2026-12-22'), ('2000-2026',) + FULL]
def row(t, E, br='IBKR', **kw):
    s = f'  {t:52}'
    for _, a, b in P: r = B.run(E, a, b, br, **kw); s += f"  {r['CAGR']*100:5.1f}% DD {r['DD']*100:4.0f}% SR {r['SR']:4.2f}"
    print(s); return r
K = {'IBKR': .75, 'CFD': 1.}; A = D.A; base = L.book_signals(D); sc = lambda E, k: {m: e * k for m, e in E.items()}
for br in ('IBKR', 'CFD'):
    k = K[br]; print(f'\n{br}, k = {k}'); row('Basis', sc(base, k), br); row('1 Tag Verzug', sc(base, k), br, delay=1)
    row('dreifache Kosten', sc(base, k), br, **(dict(fix=1.05, pct=.0006) if br == 'IBKR' else dict(spread=dict(N=.0003, G=.00075, C=.0045))))
    if br == 'CFD': row('auch Bitcoin mit Finanzierung wie Index + 10 %/J', sc(base, k), br, fund=.06)
    mk = lambda dip=L.dip_mix(A['N']), g=L.trend_mix(A['G']), c=L.trend_mix(A['C']), n=20: {'N': L.sized(dip, A['N'], .4 * k, 3, n), 'G': L.sized(g, A['G'], .2 * k, 2, n), 'C': L.sized(c, A['C'], .2 * k, 1, n)}
    row('Vola aus 10 Tagen', mk(n=10), br); row('Vola aus 60 Tagen', mk(n=60), br); row('Trendlängen 30/60/120/240', mk(g=L.trend_mix(A['G'], (30, 60, 120, 240)), c=L.trend_mix(A['C'], (30, 60, 120, 240))), br); row('Trend nur SMA200', mk(g=L.trend(A['G']), c=L.trend(A['C'])), br); row('Rücksetzer: nur V23-Signal', mk(dip=L.dips(A['N']) * .5), br); row('Rücksetzer-Filter SMA100', mk(dip=L.dip_mix(A['N'], 100)), br); row('Rücksetzer-Filter SMA250', mk(dip=L.dip_mix(A['N'], 250)), br)
    for c in (50, 200, 500, 2000): row(f'Startkapital {c} USD', sc(base, k), br, cap=float(c))
r = B.run(sc(base, .75), *FULL); print('\nIBKR k=0.75 Jahre', {y: round(v * 100, 1) for y, v in r['jahre'].items()}, 'unter Höchststand max. Tage', r['uw']); r2 = B.run(sc(base, 1.), *FULL, 'CFD'); print('CFD k=1 Jahre', {y: round(v * 100, 1) for y, v in r2['jahre'].items()}, r2['uw'])
for t, z in (('IBKR', r), ('CFD', r2)):
    x = z['x']; l = np.log1p(x); rng = np.random.default_rng(7); T = len(l); W = 2520 // 21; R = np.array([l[((rng.integers(0, T, W)[:, None] + np.arange(21)) % T).ravel()] for _ in range(4000)]); c = np.expm1(R.sum(1) / 10); eq = np.exp(np.cumsum(R, 1)); dd = (eq / np.maximum.accumulate(eq, 1) - 1).min(1); half = np.expm1((R - l.mean() * .5 - 0 * x.var()).sum(1) / 10)
    print(t, '10-Jahres-Bootstrap CAGR 5/50/95 %:', np.round(np.quantile(c, [.05, .5, .95]) * 100, 1), 'P(≥25 %)', round((c >= .25).mean(), 2), 'P(<0)', round((c < 0).mean(), 3), 'DD Median/95 %', np.round(np.quantile(dd, [.5, .05]) * 100), '| bei halbem Vorteil: Median', round(np.median(half) * 100, 1), 'P(≥25 %)', round((half >= .25).mean(), 2))
json.dump({k: {a: float(b) for a, b in v.items()} for k, v in out.items()}, open(L.OUT / 'v24w.json', 'w'))
