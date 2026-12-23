"""V23 – Zusatzangaben zu den eingefrorenen Gewinnern (keine Auswahl, keine Änderung)."""
import json, math, numpy as np, v23
W = v23.World(); sel = json.loads((v23.HERE / 'WAHL-V23.json').read_text()); FULL = ('2000-01-03', '2026-12-22'); out = {}
def raw(g, P, a, b, fix=.35, pct=.0002, delay=0):
    F, u, L, eg, ek, f, x, t, m, z = g; S = W.S[u]; i0, i1 = W.rng('E', a, b); D = W.cal['E']
    eq, tr, ex = v23.sim(P, S[0][eg, ek] & S[2][f], S[1][x], i0, i1, v23.TP[t] * L, v23.SL[z] * L, v23.MH[m], fix, pct, delay, False)
    y = (v23.dt.date.fromisoformat(D[i1]) - v23.dt.date.fromisoformat(D[i0])).days / 365.25; c, d, s = v23.stats(eq, 10000., y, 252); return dict(CAGR=c, DD=d, Sharpe=s, n=len(tr), win=float((tr > 0).mean()), expo=ex), eq, tr, D[i0:i1 + 1]
def show(l, r): print(f"  {l:44} CAGR {r['CAGR']*100:6.1f}%  Treffer {r['win']*100:5.1f}%  Trades {r['n']:4}  DD {r['DD']*100:6.1f}%  Sharpe {r['Sharpe']:.2f}")
for k in ('Spur1', 'Spur2'):
    g = tuple(sel[k]['g']); P = W.P['QQQ', g[2]]; print(f"\n{k}: {sel[k]['regel']}"); o = out[k] = {}
    for l, p, kw in (('2000–2026 Basis', FULL, {}), ('2000–2026 nur höhere Kosten (0,70 + 0,10 %)', FULL, dict(fix=.7, pct=.001)), ('2000–2026 nur 1 Tag Verzug', FULL, dict(delay=1)), ('2000–2015 nur höhere Kosten', ('2000-01-03', '2015-12-31'), dict(fix=.7, pct=.001)), ('2000–2015 nur 1 Tag Verzug', ('2000-01-03', '2015-12-31'), dict(delay=1)), ('2016–2026 nur höhere Kosten', ('2016-01-04', '2026-12-22'), dict(fix=.7, pct=.001)), ('2016–2026 nur 1 Tag Verzug', ('2016-01-04', '2026-12-22'), dict(delay=1))):
        r, eq, tr, D = raw(g, P, *p, **kw); show(l, r); o[l] = r
        if l == '2000–2026 Basis':
            Y = {}; prev = 10000.
            for d, e in zip(D, eq): Y.setdefault(d[:4], [prev, e])[1] = e; prev = e
            o['jahre'] = {y: round(v[1] / v[0] - 1, 4) for y, v in Y.items()}; o['kurve'] = [[d, round(float(e), 2)] for d, e in list(zip(D, eq))[::5]]
            x = np.diff(np.log(np.concatenate([[10000.], eq]))); rng = np.random.default_rng(7); T = len(x); B = []
            for _ in range(5000): B.append(math.expm1(x[((rng.integers(0, T, T // 21 + 1)[:, None] + np.arange(21)) % T).ravel()[:T]].sum() / T * 252))
            B = np.array(B); o['bootstrap'] = dict(q=[float(v) for v in np.quantile(B, [.05, .5, .95])], p25=float((B >= .25).mean())); T10 = 2520; Z = np.array([math.expm1(x[((rng.integers(0, T, 121)[:, None] + np.arange(21)) % T).ravel()[:T10]].sum() / 10) for _ in range(5000)]); o['p25_10J'] = float((Z >= .25).mean()); o['p_neg_10J'] = float((Z < 0).mean())
            print('  Jahre', o['jahre']); print('  positive Jahre', sum(v > 0 for v in o['jahre'].values()), 'von', len(o['jahre'])); print('  Bootstrap', o['bootstrap'], 'P(≥25 % über 10 Jahre)', o['p25_10J'], 'P(<0 über 10 Jahre)', o['p_neg_10J'])
    if g[2] == 2:
        q = np.ascontiguousarray(v23.ohlc('QLD', W.cal['E']))
        for l, a, b in (('echter QLD 2006-07 bis 2015', '2006-07-03', '2015-12-31'), ('echter QLD 2016–2026', '2016-01-04', '2026-12-22')):
            r = raw(g, q, a, b)[0]; show(l, r); o[l] = r; show('  Nachbildung im selben Zeitraum', raw(g, P, a, b)[0])
print('\nVergleich Halten 2000–2026:')
for L in (1, 2, 3):
    C = W.P['QQQ', L][3]; i0, i1 = W.rng('E', *FULL); c, d, s = v23.stats(C[i0:i1 + 1], C[i0 - 1], 26.97, 252); print(f'  QQQ {L}×: {c*100:.1f} %/J, DD {d*100:.1f} %'); j0 = W.rng('E', '2016-01-04', FULL[1])[0]; c, d, s = v23.stats(C[j0:i1 + 1], C[j0 - 1], 10.97, 252); print(f'     davon 2016–2026: {c*100:.1f} %/J, DD {d*100:.1f} %')
json.dump(out, open(v23.OUT / 'v23info.json', 'w'), ensure_ascii=False)
