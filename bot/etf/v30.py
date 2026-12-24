"""V30 laut PREREG-V30.md: Nasdaq-Vorlauf, Gegenläufer, Paare."""
import json, os, time, urllib.parse, urllib.request, numpy as np
from datetime import datetime, timezone
def get(s):
    for k in range(6):
        try:
            u = f"https://query{1+k%2}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(s)}?period1=1072915200&period2={int(time.time())}&interval=1d&events=div%2Csplit"
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30))['chart']['result'][0]; break
        except Exception as e: err = e; time.sleep(3 * (k + 1))
    else: raise SystemExit(f'{s}: {err}')
    off = r['meta']['gmtoffset']; q = r['indicators']['quote'][0]; a = r['indicators']['adjclose'][0]['adjclose']; d = {}
    for t, o, c, ac in zip(r['timestamp'], q['open'], q['close'], a):
        if o and c and ac: d[datetime.fromtimestamp(t + off, timezone.utc).strftime('%Y-%m-%d')] = (o, c, ac)
    k = sorted(d); print(s, k[0], k[-1], len(k)); time.sleep(.3); return np.array(k), np.array([d[x] for x in k])
PER = [('2005-2015', '2005', '2016'), ('2016-2026', '2016', '2027')]; out = {}
nd, nx = get('^NDX'); nr = nx[1:, 1] / nx[:-1, 1] - 1; nd = nd[1:]
K = {'Europa': ['ASML.AS', 'ASM.AS', 'BESI.AS', 'SAP.DE', 'IFX.DE'], 'Japan': ['8035.T', '6857.T', '6758.T', '9984.T'], 'USA': ['AAPL', 'MSFT', 'NVDA', 'AMD', 'INTC']}
def st(x): return dict(n=len(x), mittel=float(x.mean() * 100), t=float(x.mean() / x.std(ddof=1) * len(x) ** .5), treffer=float((x > 0).mean() * 100))
for g, S in K.items():
    G, I = {}, {}
    for s in S:
        d, x = get(s); gap = x[1:, 0] / x[:-1, 1] - 1; day = x[1:, 1] / x[1:, 0] - 1
        for i, z in enumerate(d[1:]):
            if abs(gap[i]) < .3 and abs(day[i]) < .3: G.setdefault(z, []).append(gap[i]); I.setdefault(z, []).append(day[i])
    dd = np.array(sorted(G)); ga = np.array([np.mean(G[z]) for z in dd]); da = np.array([np.mean(I[z]) for z in dd])
    j = np.searchsorted(nd, dd, 'left') - 1; ok = j >= 0; dd, ga, da, j = dd[ok], ga[ok], da[ok], j[ok]
    fr = np.array([j[i] != j[i - 1] if i else True for i in range(len(j))]); sig = nr[j]; print(f'\n{g}'); res = []
    for nm, a, b in PER:
        w = fr & (dd >= a) & (dd < b); print(f'  {nm}: Korrelation Nasdaq gestern mit Sprung {np.corrcoef(sig[w], ga[w])[0,1]:.2f}, mit Eröffnung→Schluss {np.corrcoef(sig[w], da[w])[0,1]:.2f}')
        for lab, m in (('Nasdaq > 0', sig > 0), ('Nasdaq > +1 %', sig > .01), ('Nasdaq <= 0', sig <= 0)):
            A, B, C = st(ga[w & m]), st(da[w & m]), st(da[w & m] - .001); out[f'{g}|{nm}|{lab}'] = [A, B, C]
            print(f"    {lab:14} n {A['n']:5} | Sprung {A['mittel']:+.3f}% | handelbar brutto {B['mittel']:+.3f}% (t {B['t']:+.1f}) | nach Kosten {C['mittel']:+.3f}% (t {C['t']:+.1f}), Treffer {C['treffer']:.0f}%")
            if lab == 'Nasdaq > 0': res.append(C['mittel'] > 0 and C['t'] > 2)
    print('  BESTANDEN:', all(res)); out[g + '|ok'] = bool(all(res))
def cal(*S):
    P = [get(s) for s in S]; d = P[0][0]
    for p in P[1:]: d = np.intersect1d(d, p[0])
    return d, [p[1][np.isin(p[0], d), 2] for p in P]
def perf(r, n=252): e = np.cumprod(1 + r); return f"{(e[-1] ** (n / len(r)) - 1) * 100:5.1f}%/J, Rückgang {(1 - e / np.maximum.accumulate(np.r_[1, e])[1:]).max() * 100:3.0f}%, Sharpe {r.mean() / r.std() * n ** .5:.2f}"
S = ['QQQ', 'PSQ', 'GLD', 'TLT', 'UUP']; d, P = cal(*S); R = [np.r_[0, p[1:] / p[:-1] - 1] for p in P]; print('\nGEGENLÄUFER ab', d[0]); print('  QQQ allein', perf(R[0]))
mo = np.array([x[:7] for x in d])
for s, r in zip(S[1:], R[1:]):
    v = np.array([.5, .5]); mix = []
    for i in range(len(d)):
        if i and mo[i] != mo[i - 1]: v = v / v.sum() * .5 * 2; v = np.array([v.sum() / 2] * 2)
        q = v.sum(); v = v * [1 + R[0][i], 1 + r[i]]; mix.append(v.sum() / q - 1)
    print(f'  {s}: Korrelation {np.corrcoef(R[0], r)[0,1]:+.2f}; 50/50 mit QQQ {perf(np.array(mix))}'); out['mix ' + s] = perf(np.array(mix))
print('\nPAARE'); allp = {}
for a, b in (('KO', 'PEP'), ('V', 'MA'), ('XOM', 'CVX'), ('QQQ', 'SPY'), ('GLD', 'GDX')):
    d, (x, y) = cal(a, b); l = np.log(x / y); pos = np.zeros(len(l)); p = 0
    for i in range(60, len(l)):
        w = l[i - 59:i + 1]; z = (l[i] - w.mean()) / w.std()
        if p and np.sign(z) == np.sign(p): p = 0
        if not p and abs(z) > 2: p = -np.sign(z)
        pos[i] = p
    h = np.r_[0, 0, pos[:-2]]; rr = np.r_[0, x[1:] / x[:-1] - y[1:] / y[:-1]] / 2; r = h * rr - np.abs(np.diff(np.r_[0, h])) * .0005; print(f'  {a}/{b}:', ' | '.join(f"{nm} {perf(r[(d >= A) & (d < B)])}" for nm, A, B in PER))
    for i, z in enumerate(d): allp.setdefault(z, []).append(r[i])
D = np.array(sorted(allp)); r = np.array([np.mean(allp[z]) for z in D]); q = []
for nm, A, B in PER: m = (D >= A) & (D < B); q.append(r[m].mean() / r[m].std() * 252 ** .5); print('  alle fünf', nm, perf(r[m])); out['paare ' + nm] = perf(r[m])
print('  BESTANDEN:', all(v > .5 for v in q)); json.dump(out, open(os.path.join(os.environ.get('OUT', 'out'), 'v30.json'), 'w'))
