"""V33 laut PREREG-V33.md."""
import json, os, time, urllib.parse, urllib.request, numpy as np
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
NY = ZoneInfo('America/New_York')
def get(s, iv, rg):
    for k in range(6):
        try: r = json.load(urllib.request.urlopen(urllib.request.Request(f'https://query{1+k%2}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(s)}?range={rg}&interval={iv}', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30))['chart']['result'][0]; break
        except Exception as e: err = e; time.sleep(3 * (k + 1))
    else: raise SystemExit(f'{s}: {err}')
    q = r['indicators']['quote'][0]; S = {}
    for t, o, h, l, c in zip(r['timestamp'], q['open'], q['high'], q['low'], q['close']):
        if o and h and l and c: S.setdefault((datetime.fromtimestamp(t, NY) + timedelta(hours=6)).strftime('%Y-%m-%d'), []).append((o, max(o, h, c), min(o, l, c), c))
    return S
def trades(S, need, ziel):
    K = [k for k in sorted(S) if len(S[k]) >= need]; R = []
    for p, k in zip(K, K[1:]):
        B = np.array(S[p]); H, L = B[:, 1].max(), B[:, 2].min(); X = S[k]; n = len(X)
        for s in (1, -1):
            line, tp = (L, H) if s > 0 else (H, L); tp = (H + L) / 2 if ziel == 'M' else tp
            i = next((i for i in range(n) if (X[i][2] <= line if s > 0 else X[i][1] >= line)), None)
            if i is None: continue
            j = next((j for j in range(i, n - 1) if (X[j][3] - X[j][0]) * s > 0), None)
            if j is None: continue
            e = X[j + 1][0]; st = X[j][2] if s > 0 else X[j][1]; r = (e - st) * s
            if r <= 0 or (tp - e) * s <= 0: continue
            x = None
            for m in range(j + 1, n):
                o, h, l, c = X[m]
                if (o - st) * s <= 0: x = o
                elif ((l if s > 0 else h) - st) * s <= 0: x = st
                elif ((h if s > 0 else l) - tp) * s >= 0: x = tp
                if x is not None: break
            if x is None: x = X[-1][3]
            R.append((k, s, (x - e) * s / r, e / r, (tp - e) * s / r))
    return R
if __name__ == '__main__':
    out = {}; ok = []
    for iv, rg, need in (('1h', '729d', 15), ('15m', '59d', 60)):
        print('\n' + iv)
        for s in ('NQ=F', 'ES=F', 'YM=F', 'RTY=F', 'GC=F', 'CL=F'):
            S = get(s, iv, rg); print(f' {s} {min(S)} bis {max(S)}, {len(S)} Tage')
            for z in 'MG':
                T = trades(S, need, z)
                if len(T) < 5: print('   zu wenig'); continue
                g = np.array([t[2] for t in T]); f = np.array([t[3] for t in T]); a = g - .0001 * f; b = g - .0003 * f; t = a.mean() / a.std(ddof=1) * len(a) ** .5; eq = np.cumsum(a); sd = np.array([q[1] for q in T])
                w = best = 0
                for v in a: w = w + 1 if v <= 0 else 0; best = max(best, w)
                out[f'{iv}|{s}|{z}'] = [len(a), float((a > 0).mean()), float(g.mean()), float(a.mean()), float(t), float(b.mean())]
                print(f'   Ziel {z}: {len(a):4} Trades, Treffer {(a>0).mean()*100:3.0f}%, brutto {g.mean():+.2f} R, netto {a.mean():+.2f} R (t {t:+.1f}), Härtetest {b.mean():+.2f} R | Summe {a.sum():+.0f} R, Rückgang {(np.maximum.accumulate(np.r_[0,eq])[1:]-eq).max():.0f} R, längste Verlustserie {best}, Chance/Risiko Median {np.median([q[4] for q in T]):.1f} | Long {a[sd>0].mean():+.2f} Short {a[sd<0].mean():+.2f}')
                if s == 'NQ=F': ok.append((z, a.mean() > 0 and (t > 2 or iv == '15m')))
    for z in 'MG': print('BESTANDEN Ziel', z, all(v for q, v in ok if q == z))
    json.dump(out, open(os.path.join(os.environ.get('OUT', 'out'), 'v33.json'), 'w'))
