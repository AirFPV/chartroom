"""V24 – Erkundung: einzelne Bausteine (alle Jahre 2000–2026 sind Entwicklungsdaten)."""
import numpy as np, v24lib as L
D = L.Data(); A = D.A; V = {k: L.vol(A[k]) for k in A}; P = [('2000-2007', '2000-01-03', '2007-12-31'), ('2008-2015', '2008-01-02', '2015-12-31'), ('2016-2026', '2016-01-04', '2026-12-22'), ('2000-2026', '2000-01-03', '2026-12-22')]
S = {'Halten Nasdaq': L.sleeve(np.ones(D.n), A['N'], D), 'Halten S&P': L.sleeve(np.ones(D.n), A['S'], D),
     'Rücksetzer Nasdaq (V23-Signal)': L.sleeve(L.dips(A['N']), A['N'], D), 'Rücksetzer Nasdaq ohne SMA': L.sleeve(L.dips(A['N'], sma=0), A['N'], D), 'Rücksetzer S&P': L.sleeve(L.dips(A['S']), A['S'], D),
     'Monatswechsel Nasdaq': L.sleeve(L.tom(D), A['N'], D, True), 'Monatswechsel S&P': L.sleeve(L.tom(D), A['S'], D, True),
     'Trend Nasdaq': L.sleeve(L.trend(A['N']), A['N'], D), 'Trend Gold': L.sleeve(L.trend(A['G']), A['G'], D), 'Halten Gold': L.sleeve(np.ones(D.n), A['G'], D), 'Trend Anleihen': L.sleeve(L.trend(A['B']), A['B'], D), 'Halten Anleihen': L.sleeve(np.ones(D.n), A['B'], D), 'Trend Bitcoin': L.sleeve(L.trend(A['C']), A['C'], D, cost=.0015)}
print('Überrendite über Geldmarkt, Engagement 1×, Kosten 0,03 % je Umsatz\n' + f"{'':34}" + ''.join(f'{p[0]:>24}' for p in P))
for k, x in S.items():
    s = f'{k:34}'
    for _, a, b in P: i, j = D.rng(a, b); q = L.st(x[i:j + 1]); s += f"  SR {q['SR']:5.2f} {q['CAGR']*100:5.1f}%/{q['DD']*100:4.0f}%"
    print(s)
i, j = D.rng('2000-01-03', '2026-12-22'); K = ['Rücksetzer Nasdaq (V23-Signal)', 'Monatswechsel Nasdaq', 'Trend Nasdaq', 'Trend Gold', 'Trend Anleihen', 'Trend Bitcoin']
print('\nKorrelation 2000–2026:', K); print(np.round(np.corrcoef([S[k][i:j + 1] for k in K]), 2))
