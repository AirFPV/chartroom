"""V22 – Prüfung laut PREREG-V22.md. Aufruf: python v22.py   (nutzt Simulator und Regeln aus v21.py unverändert)"""
import json, math
import numpy as np
from scipy.stats import norm, skew, kurtosis
import v21
_t = v21.target
def target(name, M, i, cur, p, first):                      # nur der Vergleich „Drittel“ ist neu: jährlich ausgeglichen
    if name != 'Drittel': return _t(name, M, i, cur, p, first)
    g = not math.isnan(M.P['G'][1][i]); t = {'Q': 1/3, 'G': 1/3 if g else 0., 'B': 1/3}
    if first or (g and not cur.get('G')): return t
    if M.days[i + 1].year != M.days[i].year: return {**t, '_': M.days[i].year}   # neue Kennung löst den Ausgleich aus
    return cur
v21.target = target

def dsr(x, N):
    T = len(x); s = x.mean() / x.std(); g = .5772156649
    s0 = T ** -.5 * ((1 - g) * norm.ppf(1 - 1 / N) + g * norm.ppf(1 - 1 / (N * math.e)))
    return float(norm.cdf((s - s0) * (T - 1) ** .5 / math.sqrt(1 - skew(x) * s + kurtosis(x) / 4 * s * s)))
def boot(xs, days, n=5000, b=21):
    rng = np.random.default_rng(7); T = len(xs[0]); L = np.log1p(np.array(xs)); out = np.zeros((n, len(xs))); k = math.ceil(T / b); yrs = (days[-1] - days[0]).days / 365.25
    for j in range(n):
        ix = ((rng.integers(0, T, k)[:, None] + np.arange(b)) % T).ravel()[:T]; out[j] = np.expm1(L[:, ix].sum(1) / yrs)
    return out

M = v21.Mkt(); v21.OUT.mkdir(parents=True, exist_ok=True)
FULL = ('2000-01-03', '2026-12-22'); PER = {**v21.HOLD, **v21.DEV, '2000-2026': FULL}
res = v21.table(M, ['Halten', 'V13', 'Drittel', 'H1', 'A', 'B', 'C'], PER)
a, h, s, hs = (res[k] for k in ('A|2000-2015|Basis', 'H1|2000-2015|Basis', 'A|2000-2015|Stress', 'H1|2000-2015|Stress'))
t = dict(CAGR=a['CAGR'] > h['CAGR'], Sharpe=a['Sharpe'] > h['Sharpe'], DD=a['DD'] >= h['DD'], Stress=s['CAGR'] > hs['CAGR'], DD_Entwicklung_25=res['A|2016-2026|Basis']['DD'] >= -.25)
res['Urteil'] = dict(Pruefung=t, bestanden=all(t.values())); print('Urteil V22', json.dumps(res['Urteil']))

print('\nNachbarwerte (2000-2026, Basis): CAGR / Rückgang / Sharpe'); S = {}
for lab, kw in [('Basis', {}), *[(f'SMA {n}', dict(sma=n, rsma=n)) for n in (150, 175, 225, 250)], ('Vola 15 %', dict(target=.15)), ('Vola 25 %', dict(target=.25)), ('Schwelle 5', dict(band=.05)), ('Schwelle 15', dict(band=.15))]:
    for n in ('H1', 'A'):
        m = v21.metrics(v21.sim(n, M, *FULL, **kw)); S[f'{n}|{lab}'] = [m['CAGR'], m['DD'], m['Sharpe']]; print(f"{n:3}{lab:12}{m['CAGR']*100:6.2f}%  {m['DD']*100:7.2f}%  {m['Sharpe']:.2f}")
res['Nachbarn'] = S
print('\nAndere Kernmärkte (ab 2002-07, Basis)'); X = {}
for core, px in [('SPY', None), ('IWM', '^RUT'), ('EFA', None)]:
    K = v21.Mkt(core, px)
    for n in ('Halten', 'H1', 'A'):
        m = v21.metrics(v21.sim(n, K, '2002-07-01', '2026-12-22')); X[f'{core}|{n}'] = [m['CAGR'], m['DD'], m['Sharpe']]; print(f"{core} {n:7}{m['CAGR']*100:6.2f}%  {m['DD']*100:7.2f}%  {m['Sharpe']:.2f}")
res['Maerkte'] = X
R = {n: v21.sim(n, M, *FULL) for n in ('A', 'H1', 'Halten')}; xs = [v21.metrics(R[n])['_x'] for n in R]; B = boot(xs, R['A']['days'])
q = lambda z: [float(v) for v in np.quantile(z, [.05, .5, .95])]
res['Bootstrap'] = dict(A=q(B[:, 0]), H1=q(B[:, 1]), Halten=q(B[:, 2]), P_A_besser_H1=float((B[:, 0] > B[:, 1]).mean()), P_A_besser_Halten=float((B[:, 0] > B[:, 2]).mean()), P_A_negativ=float((B[:, 0] < 0).mean()))
res['DSR'] = {n: {str(N): dsr(x, N) for N in (10, 1.5e6)} for n, x in zip(R, xs)}
print('\nBootstrap', json.dumps(res['Bootstrap'])); print('DSR', json.dumps(res['DSR']))
res['Trades'] = {n: [[a, str(b), str(c), round(float(d), 4)] for a, b, c, d in R[n]['trades']] for n in ('A', 'H1')}
json.dump(res, open(v21.OUT / 'v22.json', 'w'), default=lambda o: bool(o) if isinstance(o, np.bool_) else float(o))
