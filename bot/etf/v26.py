"""V26 – Nachrichten-Test laut PREREG-V26.md (Nachtrag: Fed San Francisco und alternative.me)."""
import json, re, io, datetime as dt, urllib.request, numpy as np, openpyxl, v24lib as L
g = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
page = g('https://www.frbsf.org/research-and-insights/data-and-indicators/daily-news-sentiment-index/').decode('utf8', 'replace'); links = re.findall(r'href="([^"]+\.xlsx[^"]*)"', page); print('Links', links[:4]); u = next(x for x in links if 'sentiment' in x.lower()); u = u if u.startswith('http') else 'https://www.frbsf.org' + u
F = {}
for ws in openpyxl.load_workbook(io.BytesIO(g(u)), read_only=True).worksheets:
    for r in ws.iter_rows(values_only=True):
        if len(r) > 1 and isinstance(r[0], (dt.datetime, dt.date)) and isinstance(r[1], (int, float)): F[str(r[0])[:10]] = float(r[1])
C = {str(dt.datetime.fromtimestamp(int(x['timestamp']), dt.timezone.utc).date()): float(x['value']) for x in json.loads(g('https://api.alternative.me/fng/?limit=0'))['data']}
print('Fed', len(F), min(F), max(F), '| Fear&Greed', len(C), min(C), max(C)); D = L.Data(); B = L.Book(D); E = L.book_signals(D); n = D.n
def zs(R, lag):
    a = np.full(n, np.nan)
    for i, d in enumerate(D.day):
        for b in range(5):
            v = R.get(str(d - dt.timedelta(lag + b)))
            if v is not None: a[i] = v; break
    o = np.full(n, np.nan)
    for i in range(252, n):
        h = a[i - 252:i]; h = h[np.isfinite(h)]
        if len(h) > 150 and np.isfinite(a[i]) and h.std() > 0: o[i] = (a[i] - h.mean()) / h.std()
    return o
Z = {'N': zs(F, 8), 'G': zs(F, 8), 'C': zs(C, 0)}; P = [('2000-2012', '2000-01-03', '2012-12-31'), ('2013-2026', '2013-01-02', '2026-12-22'), ('2000-2026', '2000-01-03', '2026-12-22')]; i0, i1 = D.rng(*P[2][1:])
def rule(r, sh=0):
    o = {}
    for k in E:
        z = np.nan_to_num(Z[k]); f = int(np.nonzero(np.isfinite(Z[k]))[0][0]); f = max(f, i0 - 1); z[f:i1 + 1] = np.roll(z[f:i1 + 1], sh % (i1 + 1 - f)); br = z < -1
        if r == 'N2' and k == 'N': br[:] = False
        o[k] = E[k] * np.where(br, .5, 1.)
    return o
def show(t, e, br):
    s = f'{t:20}'; o = []
    for _, a, b in P: q = B.run({k: v * (1 if br == 'CFD' else .75) for k, v in e.items()}, a, b, br); o.append([float(q['CAGR']), float(q['DD']), float(q['SR'])]); s += f"  {q['CAGR']*100:6.1f}% DD {q['DD']*100:4.0f}% SR {q['SR']:.3f}"
    print(s); return o
out = {}; print(f"{'':20}" + ''.join(f'{p[0]:>27}' for p in P))
for br in ('CFD', 'IBKR'):
    base = show(f'V24 {br}', E, br); out[br] = dict(V24=base)
    for r in ('N1', 'N2'): out[br][r] = show(f'{r} {br}', rule(r), br)
rng = np.random.default_rng(7); base = out['CFD']['V24']; ok = []
for r in ('N1', 'N2'):
    R = out['CFD'][r]; c = np.array([B.run(rule(r, int(s)), *P[2][1:], 'CFD')['SR'] for s in rng.integers(100, 2000, 500)]); q = float((c < R[2][2]).mean()); h = R[0][2] > base[0][2] and R[1][2] > base[1][2]
    print(f"{r}: Sharpe in beiden Hälften höher: {h}, besser als {q*100:.0f} % der Zufallskontrollen", {k: f"{np.mean((rule(r)[k] < E[k])[E[k] > 0])*100:.0f}% der Tage gebremst" for k in E}); out[r] = dict(beide=bool(h), rang=q)
    if h and q >= .95: ok.append(r)
print('ÜBERNOMMEN:', max(ok, key=lambda r: out['CFD'][r][2][2]) if ok else 'keine'); L.OUT.mkdir(exist_ok=True, parents=True); json.dump(out, open(L.OUT / 'v26.json', 'w'))
