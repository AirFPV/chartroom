"""V31 laut PREREG-V31.md."""
import json, os, time, urllib.request, numpy as np
from pathlib import Path
from scipy.optimize import minimize
src = (Path(__file__).parent / 'v30.py').read_text().split("PER = [")[0]; exec(compile(src, 'v30', 'exec'))
U = ['SPY', 'QQQ', 'IWM', 'EFA', 'EEM', 'VNQ', 'GLD', 'TLT', 'IEF']; P = {s: get(s) for s in U}; d = P['SPY'][0]
for s in U: d = np.intersect1d(d, P[s][0])
X = {s: P[s][1][np.isin(P[s][0], d)] for s in U}; C = np.column_stack([X[s][:, 2] for s in U]); R = np.vstack([np.zeros(len(U)), C[1:] / C[:-1] - 1]); n = len(d); mo = np.array([x[:7] for x in d]); me = [i for i in range(n - 1) if mo[i] != mo[i + 1]]
PER = [('2006-2015', '2006', '2016'), ('2016-2026', '2016', '2027')]; out = {}
def perf(r): e = np.cumprod(1 + r); s = r.std(); return e[-1] ** (252 / len(r)) - 1, (1 - e / np.maximum.accumulate(np.r_[1, e])[1:]).max(), r.mean() / s * 252 ** .5 if s else 0
def show(t, r, dd=d):
    o = [perf(r[(dd >= a) & (dd < b)]) for _, a, b in PER]; m = dd >= '2006'; o.append(perf(r[m])); out[t] = [[float(x) for x in q] for q in o]
    print(f'{t:30}' + ' | '.join(f'{q[0]*100:6.1f}% DD {q[1]*100:3.0f}% SR {q[2]:5.2f}' for q in o)); return o
def run(f, start, days=None):
    W = np.zeros((n, len(U))); w = np.zeros(len(U)); r = np.zeros(n); T = {}
    for i in (days if days is not None else me):
        if i >= start and i + 1 < n: T[i + 1] = f(i)
    for i in range(1, n):
        r[i] = w @ R[i]; w = w * (1 + R[i]) / (1 + r[i])
        if i in T: t = T[i]; r[i] -= np.abs(t - w).sum() * .0005; w = t.copy()
    return r
ix = U.index
def onehot(L, v): w = np.zeros(len(U)); [w.__setitem__(ix(s), x) for s, x in zip(L, v)]; return w
def mom(i): return C[i - 21] / C[i - 252] - 1
def m3(i): w = np.zeros(len(U)); w[np.argsort(-mom(i))[:3]] = 1 / 3; return w
def m4(i):
    w = np.zeros(len(U)); a = C[i] / C[i - 252] - 1
    for k in np.argsort(-mom(i))[:3]: w[k if a[k] > 0 else ix('IEF')] += 1 / 3
    return w
def rp(i): L = ['SPY', 'QQQ', 'GLD', 'TLT']; v = np.array([1 / R[i - 59:i + 1, ix(s)].std() for s in L]); return onehot(L, v / v.sum())
def mk(i):
    Z = R[max(1, i - 755):i + 1]; mu, S = Z.mean(0), np.cov(Z.T); k = len(U)
    q = minimize(lambda w: -(w @ mu) / (w @ S @ w) ** .5, np.ones(k) / k, bounds=[(0, 1)] * k, constraints={'type': 'eq', 'fun': lambda w: w.sum() - 1}, method='SLSQP', options={'maxiter': 200}); w = np.clip(q.x, 0, 1); return w / w.sum()
print('Daten ab', d[0], '\n' + ' ' * 30 + '   |   '.join(['2006-2015', '2016-2026', '2006-2026']))
sp = show('SPY halten', R[:, 0]); show('QQQ halten', R[:, 1]); qg = show('QQQ+GLD 50/50', run(lambda i: onehot(['QQQ', 'GLD'], [.5, .5]), 0)); print()
q = X['SPY']; adj = R[:, 0]; day = q[:, 1] / q[:, 0] - 1; ov = (1 + adj) / (1 + day) - 1; ov[0] = 0; T = {}
T['1 Über Nacht'] = ov - .0004
pos = np.zeros(n); 
for i in me: pos[i:i + 4] = 1
T['2 Monatswechsel'] = pos * R[:, 0] - np.abs(np.diff(np.r_[0, pos])) * .0005
T['3 Momentum'] = run(m3, 252); T['4 Momentum mit Bremse'] = run(m4, 252); T['5 Risikoparität'] = run(rp, 60); T['6 Markowitz'] = run(mk, 252)
v = np.array([R[max(1, i - 19):i + 1, 1].std() * 252 ** .5 if i > 20 else 1 for i in range(n)]); w = np.minimum(1, .15 / v); h = np.r_[0, 0, w[:-2]]; T['7 Schwankungssteuerung'] = h * R[:, 1] - np.abs(np.diff(np.r_[0, h])) * .0005
def judge(o): return all(o[k][2] > sp[k][2] and o[k][2] > qg[k][2] for k in (0, 1))
for t, r in T.items(): o = show(t, r); print('   bestanden:', judge(o), '| 25 % pro Jahr in beiden:', o[0][0] >= .25 and o[1][0] >= .25); out[t + ' ok'] = bool(judge(o))
try:
    dp, xp = get('^PUT'); r = np.r_[0, xp[1:, 1] / xp[:-1, 1] - 1]; print('   PUT Punkte', len(dp)); o = show('8 Optionsprämie', r, dp); print('   bestanden:', judge(o))
except (SystemExit, Exception) as e: print('8 Optionsprämie: nicht verfügbar', e)
try:
    F = []; s = 0
    while True:
        u = f'https://www.bitmex.com/api/v1/funding?symbol=XBTUSD&count=500&start={s}&reverse=false'; z = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30)); F += [(x['timestamp'][:4], x['fundingRate']) for x in z]; s += 500; time.sleep(2.2)
        if len(z) < 500: break
    print('\n9 Arbitrage Bitcoin, % pro Jahr auf das ganze Kapital'); J = {}
    for y, f in F: J.setdefault(y, []).append(f)
    out['arb'] = {y: round(sum(f) / 2 * 100 - .2, 1) for y, f in J.items()}; print('  ', out['arb'], '| Anteil positiver Zahlungen', round(np.mean([f > 0 for _, f in F]) * 100), '%')
except Exception as e: print('9 Arbitrage: Daten nicht verfügbar', e)
json.dump(out, open(os.path.join(os.environ.get('OUT', 'out'), 'v31.json'), 'w'))
