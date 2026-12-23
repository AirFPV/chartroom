"""V26 – Nachrichten-Test laut PREREG-V26.md (GDELT)."""
import json, time, urllib.request, urllib.parse, numpy as np, v23, v24lib as L
Q = {'N': '("nasdaq" OR "stock market") sourcelang:english', 'G': '("gold price" OR "gold prices") sourcelang:english', 'C': 'bitcoin sourcelang:english'}
def gd(q, mode, y):
    u = 'https://api.gdeltproject.org/api/v2/doc/doc?' + urllib.parse.urlencode(dict(query=q, mode=mode, format='json', startdatetime=f'{y}0101000000', enddatetime=f'{y}1231235959' if y < 2026 else '20261222235959'))
    for k in range(10):
        try:
            t = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read().decode('utf8', 'replace'); j = json.loads(t); return {f"{x['date'][:4]}-{x['date'][4:6]}-{x['date'][6:8]}": x['value'] for x in j['timeline'][0]['data']}
        except Exception as e: print('  ', y, mode, str(e)[:90], (t[:80] if 't' in dir() else ''), flush=True); time.sleep(12 + 8 * k)
    raise SystemExit('GDELT nicht erreichbar')
f = v23.DATA / 'gdelt.json'; X = json.loads(f.read_text()) if f.exists() else {}
for k, q in Q.items():
    for m in ('timelinetone', 'timelinevol'):
        if k + m in X: continue
        z = {}
        for y in range(2017, 2027): z.update(gd(q, m, y)); time.sleep(6)
        X[k + m] = z; f.write_text(json.dumps(X)); print(k, m, len(z), min(z), max(z), flush=True)
json.dump(X, open(L.OUT / 'v26_gdelt.json', 'w'))
D = L.Data(); B = L.Book(D); E = L.book_signals(D); n = D.n
def zs(k, m):
    r = X[k + m]; a = np.array([r.get(d, np.nan) for d in D.cal], float); o = np.full(n, np.nan); s = np.array([np.nanmean(a[i - 2:i + 1]) if i > 2 and np.isfinite(a[i - 2:i + 1]).any() else np.nan for i in range(n)])
    for i in range(252, n):
        h = s[i - 252:i]; h = h[np.isfinite(h)]
        if len(h) > 150 and np.isfinite(s[i]) and h.std() > 0: o[i] = (s[i] - h.mean()) / h.std()
    return o
T = {k: zs(k, 'timelinetone') for k in Q}; W = {k: zs(k, 'timelinevol') for k in Q}; print('Tage mit z-Wert', {k: int(np.isfinite(v).sum()) for k, v in T.items()})
P = [('2018-2021', '2018-01-02', '2021-12-31'), ('2022-2026', '2022-01-03', '2026-12-22'), ('2018-2026', '2018-01-02', '2026-12-22')]; i0, i1 = D.rng(*P[2][1:])
def rule(r, sh=0):
    o = {}
    for k in E:
        z = (W if r == 'N3' else T)[k].copy(); 
        if sh: z[i0 - 1:i1 + 1] = np.roll(z[i0 - 1:i1 + 1], sh)
        z = np.nan_to_num(z); br = z > 2 if r == 'N3' else z < -1
        if r == 'N2' and k == 'N': br[:] = False
        o[k] = E[k] * np.where(br, .5, 1.)
    return o
out = {}
def show(t, e, br):
    s = f'{t:26}'; o = []
    for _, a, b in P: q = B.run(e, a, b, br) if br == 'CFD' else B.run({k: v * .75 for k, v in e.items()}, a, b, br); o.append([float(q['CAGR']), float(q['DD']), float(q['SR'])]); s += f"  {q['CAGR']*100:6.1f}% DD {q['DD']*100:4.0f}% SR {q['SR']:.3f}"
    print(s); out[t] = o; return o
print(f"\n{'':26}" + ''.join(f'{p[0]:>27}' for p in P)); base = show('V24 Capital.com', E, 'CFD'); R = {r: show(f'{r} Capital.com', rule(r), 'CFD') for r in ('N1', 'N2', 'N3')}; show('V24 IBKR', E, 'IBKR'); [show(f'{r} IBKR', rule(r), 'IBKR') for r in ('N1', 'N2', 'N3')]
rng = np.random.default_rng(7); m = i1 - i0 + 1; ok = []
for r in R:
    c = np.array([B.run(rule(r, int(s)), *P[2][1:], 'CFD')['SR'] for s in rng.integers(60, m - 60, 500)]); rang = float((c < R[r][2][2]).mean()); h = R[r][0][2] > base[0][2] and R[r][1][2] > base[1][2]; act = {k: round(float(np.mean((rule(r)[k][i0:i1] < E[k][i0:i1])[E[k][i0:i1] > 0])), 2) for k in E}
    print(f"{r}: besser in beiden Hälften {h}, besser als {rang*100:.0f} % der Zufallskontrollen, gebremst an Anteil der Handelstage {act}"); out[r] = dict(beide=bool(h), rang=rang)
    if h and rang >= .95: ok.append(r)
print('ÜBERNOMMEN:', max(ok, key=lambda r: R[r][2][2]) if ok else 'keine'); json.dump(out, open(L.OUT / 'v26.json', 'w'))
