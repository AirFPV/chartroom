"""V24 – Erkundung 2: Varianten der Bausteine und einfache Kombinationen."""
import numpy as np, v24lib as L
D = L.Data(); A = D.A; P = [('2000-2007', '2000-01-03', '2007-12-31'), ('2008-2015', '2008-01-02', '2015-12-31'), ('2016-2026', '2016-01-04', '2026-12-22'), ('2000-2026', '2000-01-03', '2026-12-22')]
T = .20; Z = lambda e, k, cap, cost=.0003, close=False: L.sleeve(L.sized(e, A[k], T, cap), A[k], D, close, cost)
S = {'N1 V23-Signal, feste Grösse': L.sleeve(L.dips(A['N']), A['N'], D), 'N2 V23-Signal, nach Vola': Z(L.dips(A['N']), 'N', 3), 'N3 Mix aus 4 Rücksetzern, fest': L.sleeve(L.dip_mix(A['N']), A['N'], D), 'N4 Mix, nach Vola': Z(L.dip_mix(A['N']), 'N', 3), 'N5 Mix ohne SMA, nach Vola': Z(L.dip_mix(A['N'], 1), 'N', 3),
     'S4 S&P Mix, nach Vola': Z(L.dip_mix(A['S']), 'S', 3), 'G1 Gold SMA200, nach Vola': Z(L.trend(A['G']), 'G', 3), 'G2 Gold Trend-Mix, nach Vola': Z(L.trend_mix(A['G']), 'G', 3), 'C1 Bitcoin SMA200, nach Vola': Z(L.trend(A['C']), 'C', 1, .0015), 'C2 Bitcoin Trend-Mix, nach Vola': Z(L.trend_mix(A['C']), 'C', 1, .0015),
     'T1 Nasdaq SMA200, nach Vola': Z(L.trend(A['N']), 'N', 3), 'T2 Nasdaq Trend-Mix, nach Vola': Z(L.trend_mix(A['N']), 'N', 3), 'B2 Anleihen Trend-Mix, nach Vola': Z(L.trend_mix(A['B']), 'B', 3), 'M1 Monatswechsel Nasdaq, nach Vola': L.sleeve(L.sized(L.tom(D), A['N'], T, 3), A['N'], D, True)}
def show(S):
    print(f"{'':40}" + ''.join(f'{p[0]:>25}' for p in P))
    for k, x in S.items():
        s = f'{k:40}'
        for _, a, b in P: i, j = D.rng(a, b); q = L.st(x[i:j + 1]); s += f"  SR {q['SR']:5.2f} {q['CAGR']*100:5.1f}%/{q['DD']*100:4.0f}%"
        print(s)
print('Überrendite, Ziel-Volatilität 20 % je Baustein (Kosten 0,03 %, Bitcoin 0,15 % je Umsatz)'); show(S)
C = {}
for nm, k in (('N2+G1', ['N2', 'G1']), ('N4+G1', ['N4', 'G1']), ('N4+G2', ['N4', 'G2']), ('N4+G2+M1', ['N4', 'G2', 'M1']), ('N4+G2+B2', ['N4', 'G2', 'B2']), ('N4+T2+G2', ['N4', 'T2', 'G2']), ('N2+G1+C1', ['N2', 'G1', 'C1']), ('N4+G2+C2', ['N4', 'G2', 'C2']), ('N4+G2+C2+M1', ['N4', 'G2', 'C2', 'M1'])):
    C[nm + ' (Summe)'] = sum(next(v for n, v in S.items() if n.startswith(x)) for x in k)
print('\nKombinationen (Summe der Bausteine, gleiche Risikogewichte)'); show(C)
