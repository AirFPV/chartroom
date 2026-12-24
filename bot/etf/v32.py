"""V32 laut PREREG-V32.md."""
import json, os, time, urllib.parse, urllib.request, numpy as np
from datetime import datetime, timezone
def get(s, iv):
    p = f'period1=1072915200&period2={int(time.time())}' if iv == '1d' else 'range=729d'
    for k in range(6):
        try: r = json.load(urllib.request.urlopen(urllib.request.Request(f'https://query{1+k%2}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(s)}?{p}&interval={iv}', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30))['chart']['result'][0]; break
        except Exception as e: err = e; time.sleep(3 * (k + 1))
    else: raise SystemExit(f'{s}: {err}')
    q = r['indicators']['quote'][0]; f = '%Y-%m-%d' if iv == '1d' else '%Y-%m-%d %H'; off = r['meta']['gmtoffset'] if iv == '1d' else 0; d = {}
    for t, *v in zip(r['timestamp'], q['open'], q['high'], q['low'], q['close']):
        if all(v): o, h, l, c = v; d[datetime.fromtimestamp(t + off, timezone.utc).strftime(f)] = (o, max(v), min(v), c)
    k = sorted(d); print(s, iv, k[0], k[-1], len(k)); return d
def atr(X): h, l, c = X[:, 1], X[:, 2], X[:, 3]; tr = np.r_[h[0] - l[0], np.maximum(h[1:], c[:-1]) - np.minimum(l[1:], c[:-1])]; return np.array([tr[max(0, i - 13):i + 1].mean() for i in range(len(X))])
def touches(X, a):
    """je Kerze: (Richtung, Zone unten, Zone oben) bei erster Berührung, ohne Blick nach vorn"""
    n = len(X); Z = []; T = [[] for _ in range(n)]
    for i in range(20, n):
        o, h, l, c = X[i]; keep = []
        for z in Z:
            s, lo, hi, b = z
            if i - b > 60: continue
            if s > 0 and l <= hi or s < 0 and h >= lo:
                if s > 0 and c >= lo or s < 0 and c <= hi: T[i].append((s, lo, hi))
                continue
            keep.append(z)
        Z = keep
        for s in (1, -1):
            for j in range(i - 1, i - 4, -1):
                if (X[j, 3] - X[j, 0]) * s < 0:
                    e = X[j, 1] if s > 0 else X[j, 2]
                    if (c - e) * s >= 1.5 * a[j] and not any(z[0] == s and z[1] == X[j, 2] and z[2] == X[j, 1] for z in Z) and (i == j + 1 or all((X[m, 3] - e) * s < 1.5 * a[j] for m in range(j + 1, i))): Z.append((s, X[j, 2], X[j, 1], i))
                    break
    return T
def trades(G, D, mode):
    a = atr(G); TG = touches(G, a); TD = touches(D, atr(D)); n = len(G); R = []; free = 0
    for i in range(30, n - 1):
        if i < free or not TG[i]: continue
        s, lo, hi = TG[i][0]
        if mode != 'A' and np.corrcoef(G[i - 19:i + 1, 3], D[i - 19:i + 1, 3])[0, 1] >= 0: continue
        if mode == 'C' and not any(x[0] == -s and (D[i, 3] - (x[2] if s > 0 else x[1])) * s <= 0 for k in range(i - 2, i + 1) for x in TD[k]): continue
        e = G[i + 1, 0]; st = lo - .1 * a[i] if s > 0 else hi + .1 * a[i]; r = (e - st) * s
        if r <= .05 * a[i]: continue
        tp = e + 2 * r * s; x = None
        for k in range(i + 1, min(n, i + 21)):
            o, h, l, c = G[k]
            if (o - st) * s <= 0: x = o
            elif ((l if s > 0 else h) - st) * s <= 0: x = st
            elif ((h if s > 0 else l) - tp) * s >= 0: x = tp
            if x is not None: break
        if x is None: x = G[k, 3]
        free = k + 1; R.append((i, s, ((x - e) * s - .0003 * e) / r))
    return R
out = {}
for iv, P in (('1d', [('2005-2015', '2005', '2016'), ('2016-2026', '2016', '2027')]), ('1h', [('letzte 2 Jahre', '2', '3')])):
    g, d = get('GC=F', iv), get('DX-Y.NYB', iv); K = np.array(sorted(set(g) & set(d))); G, D = np.array([g[k] for k in K]), np.array([d[k] for k in K])
    rg, rd = np.diff(np.log(G[:, 3])), np.diff(np.log(D[:, 3])); cc = np.array([np.corrcoef(G[i - 19:i + 1, 3], D[i - 19:i + 1, 3])[0, 1] for i in range(19, len(G))]); print(iv, len(K), 'Kerzen | Korrelation der Renditen', round(np.corrcoef(rg, rd)[0, 1], 2), '| Anteil Korrelation(20) < 0:', round((cc < 0).mean() * 100), '% | Dollar gestern → Gold heute', round(np.corrcoef(rd[:-1], rg[1:])[0, 1], 3)); ok = []; AV = {}
    for m in 'ABC':
        T = trades(G, D, m)
        for nm, A, B in P:
            x = np.array([r for i, s, r in T if A <= K[i] < B]); 
            if len(x) < 3: print(f'  {m} {nm}: nur {len(x)} Trades'); ok.append(False); continue
            t = x.mean() / x.std(ddof=1) * len(x) ** .5; AV[m, nm] = x.mean(); out[f'{iv}|{m}|{nm}'] = [len(x), float((x > 0).mean()), float(x.mean()), float(t)]; print(f'  {m} {nm}: {len(x):4} Trades, Treffer {(x > 0).mean()*100:3.0f}%, Schnitt {x.mean():+.2f} R (t {t:+.1f}), Summe {x.sum():+.0f} R')
            if m == 'C': ok.append(x.mean() > 0 and t > 2 and x.mean() > AV['A', nm])
    if iv == '1d': print('BESTANDEN:', all(ok)); out['ok'] = bool(all(ok))
json.dump(out, open(os.path.join(os.environ.get('OUT', 'out'), 'v32.json'), 'w'))
