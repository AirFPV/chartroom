"""V24 – Endabrechnung mit realen Konditionen, vor dem Einfrieren."""
import numpy as np, json, math, v24lib as L
D = L.Data(); B = L.Book(D); A = D.A; FULL = ('2000-01-03', '2026-12-22'); P = [('2000-2007', '2000-01-03', '2007-12-31'), ('2008-2015', '2008-01-02', '2015-12-31'), ('2016-2026', '2016-01-04', '2026-12-22'), ('2000-2026',) + FULL]; base = L.book_signals(D); sc = lambda k, ks='NGC': {m: base[m] * k for m in ks}; out = {}
def row(t, E, br, **kw):
    s = f'  {t:54}'; o = {}
    for n, a, b in P: r = B.run(E, a, b, br, **kw); s += f"  {r['CAGR']*100:5.1f}% DD {r['DD']*100:4.0f}% SR {r['SR']:4.2f}"; o[n] = [float(r['CAGR']), float(r['DD']), float(r['SR'])]
    print(s); out[f'{br}|{t}'] = o; return r
print(f"{'':56}" + ''.join(f'{p[0]:>26}' for p in P))
for br, ks in (('IBKR', (.5, .75, 1.)), ('CFD', (.5, .75, .9, 1., 1.25))):
    print(br)
    for k in ks: row(f'k = {k}', sc(k), br)
print('Gewählt: IBKR k = 0.75, Capital.com k = 1.0')
for br, k in (('IBKR', .75), ('CFD', 1.)):
    print(br); row('ohne Bitcoin', sc(k, 'NG'), br); row('ohne Gold', sc(k, 'NC'), br); row('ohne Nasdaq', sc(k, 'GC'), br); row('1 Tag Verzug', sc(k), br, delay=1)
    if br == 'CFD':
        row('dreifacher Spread', sc(k), br, spread=dict(N=.0003, G=.0006, C=.003)); row('Bitcoin mit voller Finanzierung (22,5 %/J)', sc(k), br, fundC=.225)
        for c in (50, 100, 200, 500, 1000): row(f'Start {c} USD mit Mindestgrössen', sc(k), br, cap=float(c), step=dict(N=28., G=42., C=7.))
    else:
        row('dreifache Kosten', sc(k), br, fix=1.05, pct=.0006)
        for c in (50, 500, 1000, 2000, 5000): row(f'Start {c} USD', sc(k), br, cap=float(c))
print('\nRisikostufe nur aus 2000–2007 bestimmt (kleinste Stufe mit ≥ 25 % dort), dann 2008–2026 gehandelt:')
for br in ('IBKR', 'CFD'):
    for k in np.arange(.5, 3.01, .05):
        if B.run(sc(k), *P[0][1:], br)['CAGR'] >= .25: r = B.run(sc(k), '2008-01-02', '2026-12-22', br); print(f"  {br}: k = {k:.2f} → {r['CAGR']*100:.1f}% DD {r['DD']*100:.0f}% SR {r['SR']:.2f}"); break
    else: print(' ', br, 'keine Stufe erreicht 25 %')
i0, i1 = D.rng(*FULL); print('\nEinzelne Beiträge und Zukunftsszenarien')
for br, k in (('IBKR', .75), ('CFD', 1.)):
    r = B.run(sc(k), *FULL, br); x = r['x']; S = {m: L.sleeve(base[m] * k, A[m], D)[i0:i1 + 1] for m in 'NGC'}; y = (D.day[i1] - D.day[i0]).days / 365.25; N = len(x); obs = {m: L.st(v[(A[m][3][i0:i1 + 1] == A[m][3][i0:i1 + 1]) & True])['SR'] for m, v in S.items()}
    now = D.rng('2016-01-04', FULL[1]); xx = B.run(sc(k), '2016-01-04', FULL[1], br); SS = {m: L.sleeve(base[m] * k, A[m], D)[now[0]:now[1] + 1] for m in 'NGC'}; vv = {m: SS[m].std() * math.sqrt(252) for m in SS}; oo = {m: L.st(SS[m])['SR'] for m in SS}
    def cg(cut): z = xx['x'] - sum((oo[m] - cut[m]) * vv[m] for m in cut) / 252; return math.expm1(np.log1p(z).sum() / 10.96) * 100
    print(f"  {br}: Sharpe je Baustein 2016–2026 {({m: round(v, 2) for m, v in oo.items()})}, Schwankung {({m: round(v * 100, 1) for m, v in vv.items()})}")
    print(f"     Vorteil wie im Rückblick 2016–2026: {cg(oo):.1f} %/J | halber Vorteil: {cg({m: v / 2 for m, v in oo.items()}):.1f} %/J | so gut wie der typische Vergleichsmarkt (0,35/0,13/0,62): {cg(dict(N=.35, G=.13, C=.62)):.1f} %/J | kein Vorteil: {cg(dict(N=0, G=0, C=0)):.1f} %/J")
    l = np.log1p(x); rng = np.random.default_rng(7); T = len(l); R = np.array([l[((rng.integers(0, T, 120)[:, None] + np.arange(21)) % T).ravel()] for _ in range(4000)]); c = np.expm1(R.sum(1) / 10); eq = np.exp(np.cumsum(R, 1)); dd = (eq / np.maximum.accumulate(eq, 1) - 1).min(1); y1 = np.expm1(np.array([l[((rng.integers(0, T, 12)[:, None] + np.arange(21)) % T).ravel()].sum() for _ in range(8000)]))
    print(f"     Bootstrap 10 Jahre: CAGR 5/50/95 % = {np.round(np.quantile(c, [.05, .5, .95]) * 100, 1)}, P(≥25 %) {np.mean(c >= .25):.2f}; Rückgang Median {np.median(dd)*100:.0f}%, schlimme 5 % {np.quantile(dd, .05)*100:.0f}% | einzelnes Jahr: P(≥25 %) {np.mean(y1 >= .25):.2f}, P(Verlust) {np.mean(y1 < 0):.2f}")
    print('     Jahre', {a: round(float(b) * 100, 1) for a, b in r['jahre'].items()}, '| Tage unter Höchststand max.', r['uw'], '| Orders/J', round(r['orders'] / 27), '| Ø Engagement N/G/C', np.round(r['expo'], 2), 'max', round(float(r['peak']), 1))
    m = {}; 
    for d, e in zip(D.cal[i0:i1 + 1], r['eq']): m[d[:7]] = e
    q = np.array([1e4] + list(m.values())); w = q[1:] / q[:-1] - 1; print(f"     Monate im Plus {np.mean(w > 0)*100:.0f}%, schlechtester Monat {w.min()*100:.1f}%, bester {w.max()*100:.1f}%")
    out[f'{br}|kurve'] = [[d, round(float(e), 1)] for d, e in list(zip(D.cal[i0:i1 + 1], r['eq']))[::5]]; out[f'{br}|jahre'] = {a: round(float(b), 4) for a, b in r['jahre'].items()}
json.dump(out, open(L.OUT / 'v24f.json', 'w'))
