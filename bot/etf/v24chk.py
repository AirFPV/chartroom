"""V24 – Kontrolle: aktuelle Lage und Trefferquote je Handelsphase (Einstieg bis vollständiger Ausstieg)."""
import numpy as np, v23, v24lib as L
D = L.Data(); A = D.A; E = L.book_signals(D); print('letzter Tag', D.cal[-1])
for k in 'NGC': c = A[k][3]; print(k, 'Schluss', round(float(c[-1]), 2), {n: round(float(v23.sma(c, n)[-1]), 2) for n in (50, 100, 150, 200)}, 'Engagement zuletzt', np.round(E[k][-8:], 2), 'letztes Mal > 0:', D.cal[int(np.nonzero(E[k])[0][-1])])
def ph(k, a, b):
    i0, i1 = D.rng(a, b); x = L.sleeve(E[k], A[k], D, cost=dict(N=.0003, G=.0003, C=.001)[k]); on = np.concatenate([[0], E[k][:-1]]) > 0; o2 = np.concatenate([[0, 0], E[k][:-2]]) > 0; act = on | o2; R = []; cur = None
    for i in range(i0, i1 + 1):
        if act[i]: cur = (1 + x[i]) * (cur if cur else 1)
        elif cur: R.append(cur - 1); cur = None
    if cur: R.append(cur - 1)
    return np.array(R)
for a, b in (('2000-01-03', '2015-12-31'), ('2016-01-04', '2026-12-22'), ('2000-01-03', '2026-12-22')):
    T = {k: ph(k, a, b) for k in 'NGC'}; al = np.concatenate(list(T.values())); print(a[:4], b[:4], {k: f'{(v > 0).mean()*100:.0f}% von {len(v)}' for k, v in T.items() if len(v)}, f'gesamt {(al > 0).mean()*100:.0f}% von {len(al)}')
