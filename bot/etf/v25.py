"""V25 – Blindtest laut PREREG-V25.md."""
import json, math, numpy as np, v23, v24lib as L
GR = {'Aktien': (['SPY', 'QQQ', 'IWM', '^GDAXI', '^FTSE', '^FCHI', '^N225', '^HSI', 'EFA', 'EEM'], 'QQQ'),
      'Trend': (['GOLD', 'SI=F', 'HG=F', 'PL=F', 'CL=F', 'NG=F', 'ZC=F', 'ZW=F', 'ZS=F', 'KC=F', 'SB=F', 'CT=F', 'EURUSD=X', 'GBPUSD=X', 'JPY=X', 'AUDUSD=X', 'CHF=X', 'TLT', 'VNQ'], 'GOLD'),
      'Krypto': (['BTC-USD', 'ETH-USD', 'LTC-USD', 'XRP-USD', 'BNB-USD', 'ADA-USD', 'DOGE-USD', 'BCH-USD', 'LINK-USD', 'XLM-USD', 'TRX-USD', 'ETC-USD', 'EOS-USD'], 'BTC-USD')}
need = [s for m, _ in GR.values() for s in m if s != 'GOLD' and not v23.fn(s).exists()]; v23.SYMS = need
if need: v23.fetch()
D = L.Data(); n = D.n; Y0 = 2005
def load(s):
    A = {'GOLD': D.A['G'], 'QQQ': D.A['N'], 'TLT': D.A['B']}.get(s); A = v23.ohlc(s, D.cal) if A is None else A; A = A.copy()
    for i in range(1, n):
        if not np.isnan(A[3, i]) and A[:, i].min() <= 0: A[:, i] = A[3, i - 1]      # Öl April 2020 (negativer Kurs)
    return A
S, F = {}, {}
for g, (ms, _) in GR.items():
    for s in ms:
        A = load(s); e = L.sized(L.dip_mix(A), A, .4, 3) if g == 'Aktien' else L.sized(L.trend_mix(A), A, .2, 2 if g == 'Trend' else 1); x = L.sleeve(e, A, D, cost=.001 if g == 'Krypto' else .0002)
        if g != 'Krypto': x = x - np.concatenate([[0], np.abs(e[:-1])]) * .04 * D.gap / 360
        else: x = x + np.concatenate([[0], e[:-1]]) * D.rf * D.gap / 365          # 1:1 ohne Finanzierung
        S[s] = np.nan_to_num(x); F[s] = int(np.argmax(~np.isnan(v23.sma(A[3], 200)))) if (~np.isnan(A[3])).sum() > 200 else n
yr = np.array([int(d[:4]) for d in D.cal]); names = {'QQQ': 'Nasdaq', 'GOLD': 'Gold', 'BTC-USD': 'Bitcoin', 'SPY': 'S&P 500', 'IWM': 'Russell 2000'}
def scale(x, i0):                                            # Zielschwankung 18 %, Faktor wöchentlich aus den letzten 252 Tagen, nur Vergangenheit
    o = np.zeros(n); f = 0.
    for i in range(i0, n):
        if i == i0 or i % 5 == 0: v = x[max(0, i - 252):i]; v = v[np.nonzero(v)[0][0]:] if np.any(v) else v; f = min(3., .18 / (v.std() * math.sqrt(252))) if len(v) > 60 and v.std() > 0 else 1.
        o[i] = f * x[i]
    return o
def group(g, how):
    x = np.zeros(n); log = {}; raw = np.zeros(n)
    for y in range(Y0, 2027):
        k = np.nonzero(yr == y)[0]; a = k[0]; el = [s for s in GR[g][0] if a - F[s] >= 756]
        if not el: continue
        q = sorted(el, key=lambda s: -L.st(S[s][F[s]:a])['SR'] if S[s][F[s]:a].std() > 0 else 9); p = q[:1] if how == 'A' else q[:3] if how == 'B' else el; log[y] = p
        h = np.mean([S[s] for s in p], 0); x[k] = scale(h, a)[k]     # Schwankung der jetzt gewählten Mischung, nur Vergangenheit
    return x, log
i0 = int(np.nonzero(yr == Y0)[0][0]); PER = [('2005-2015', 2005, 2015), ('2016-2026', 2016, 2026), ('2005-2026', 2005, 2026)]
def show(t, x):
    r = {}; s = f'{t:46}'
    for nm, a, b in PER: q = L.st(x[(yr >= a) & (yr <= b)]); r[nm] = [float(q['CAGR']), float(q['DD']), float(q['SR'])]; s += f"  {q['CAGR']*100:6.1f}% DD {q['DD']*100:4.0f}% SR {q['SR']:5.2f}"
    print(s); return r
res = {}; print(f"{'':46}" + ''.join(f'{p[0]:>28}' for p in PER))
fix = {g: scale(S[w], i0) for g, (_, w) in GR.items()}; res['V24'] = show('V24-Märkte (mit Vorwissen), gleiche Rechnung', sum(fix.values()))
P = {}
for h, t in (('A', 'A: blind, bester Markt je Gruppe'), ('B', 'B: blind, beste drei je Gruppe'), ('C', 'C: alle Märkte, keine Auswahl')):
    G = {g: group(g, h) for g in GR}; P[h] = sum(x for x, _ in G.values()); res[h] = show(t, P[h]); res[h + '_wahl'] = {g: l for g, (_, l) in G.items()}; [show('     nur ' + g, x) for g, (x, _) in G.items()]
print('\nWahl in A je Jahr:'); [print(' ', y, ' / '.join(names.get(res['A_wahl'][g][y][0], res['A_wahl'][g][y][0]) if y in res['A_wahl'][g] else '–' for g in GR)) for y in range(Y0, 2027)]
J = {h: {y: round(float(np.prod(1 + P[h][yr == y]) - 1) * 100, 1) for y in range(Y0, 2027)} for h in 'ABC'}; print('\nJahre', json.dumps(J)); res['jahre'] = J
Z = {s: scale(S[s], i0) for s in S}; ok = {g: [s for s in m if F[s] < n - 756] for g, (m, _) in GR.items()}; rng = np.random.default_rng(7); w = yr >= Y0
R = np.array([L.st(sum(Z[ok[g][rng.integers(len(ok[g]))]] for g in GR)[w])['CAGR'] for _ in range(2000)]); v = L.st(sum(fix.values())[w])['CAGR']
res['zufall'] = [float(q) for q in np.quantile(R, [.05, .25, .5, .75, .95])]; res['rang'] = float((R < v).mean()); print('\nZufällige Marktwahl, Rendite 2005-2026: 5/25/50/75/95 %', np.round(np.array(res['zufall']) * 100, 1), f"| V24 besser als {res['rang']*100:.1f} % davon")
nx = {}; 
for g in GR: nx[g] = sorted([s for s in GR[g][0] if n - F[s] >= 756], key=lambda s: -L.st(S[s][F[s]:])['SR'])[:3]
print('Wahl für 2027:', nx); json.dump(res, open(L.OUT / 'v25.json', 'w'), default=str)
