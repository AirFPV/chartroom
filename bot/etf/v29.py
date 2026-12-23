"""V29 – Diagnose und Korrektur laut PREREG-V29.md."""
import json, math, numpy as np
from pathlib import Path
src = (Path(__file__).parent / 'v25.py').read_text().split("res = {}; print(")[0]; PER = None
def build(fin, half=1.):
    ns = {'__name__': 'x', '__file__': __file__}; s = src.replace("* .04 * D.gap / 360", f"* {fin} * D.gap / 360"); assert s != src or fin == .04; exec(compile(s, 'v25', 'exec'), ns); G = {g: ns['group'](g, 'A') for g in ns['GR']}; return ns, G
N, G = build(.04); D, L, yr, n = N['D'], N['L'], N['yr'], N['n']; PER = N['PER']; out = {}; w = yr >= 2005
def show(t, x):
    s = f'{t:46}'; o = {}
    for nm, a, b in PER: q = L.st(x[(yr >= a) & (yr <= b)]); s += f"  {q['CAGR']*100:6.1f}% DD {q['DD']*100:4.0f}% SR {q['SR']:.2f}"; o[nm] = [float(q[k]) for k in ('CAGR', 'DD', 'SR')]
    print(s); out[t] = o; return o
print(f"{'':46}" + ''.join(f'{p[0]:>26}' for p in PER)); c = D.A['S'][3]; sp = np.concatenate([[0], c[1:] / c[:-1] - 1]); b = show('S&P 500 halten', sp); c = D.A['N'][3]; show('Nasdaq halten', np.concatenate([[0], c[1:] / c[:-1] - 1]))
bot = sum(x for x, _ in G.values()); show('Blind-Bot wie bisher', bot)
N0, G0 = build(0.); print('\nDIAGNOSE 2005–2026, einfache Summe in % pro Jahr'); y = w.sum() / 252
for g in G: a, z = G[g][0][w].sum() / y * 100, G0[g][0][w].sum() / y * 100; print(f'  {g:8} netto {a:6.1f}  | ohne Finanzierungsaufschlag {z:6.1f}  | Aufschlag kostet {z - a:5.1f}')
print('  Beitrag je Jahr (Aktien/Trend/Krypto):', {int(q): '/'.join(f'{G[g][0][yr == q].sum()*100:.0f}' for g in G) for q in range(2005, 2027)}); print('  brachliegendes Bargeld: Geldmarktzins im Schnitt', round(float(D.rf[w].mean() * 100), 2), '% pro Jahr')
wl = G['Trend'][1]; ch = sum(wl[q] != wl[q - 1] for q in range(2006, 2027)); print('  Trend-Markt gewechselt in', ch, 'von 21 Jahren')
x = bot[w]; o = np.argsort(x); print('  schlechteste 10 Tage', [(D.cal[np.nonzero(w)[0][i]], round(float(x[i]) * 100, 1)) for i in o[:10]]); print('  ohne die besten 10 Tage:', round((math.expm1(np.log1p(np.delete(x, o[-10:])).sum() / y)) * 100, 1), '% pro Jahr')
print('\nKORREKTUREN'); N1, G1 = build(.01); b1 = sum(x for x, _ in G1.values()); show('K1 günstigere Finanzierung', b1); cash = np.maximum(D.rf - .005, 0) * D.gap / 365; b2 = b1 + cash; show('K1+K2 Bargeld verzinst', b2)
ex = L.sleeve(np.ones(n), D.A['S'], D, cost=0.); b3 = sp + b1 / 2; r = show('K1+K2+K3 S&P-Kern + halber Bot (V29)', b3); show('  davon Bot halbe Grösse', b1 / 2 + cash)
ok = r['2005-2015'][2] > b['2005-2015'][2] and r['2016-2026'][2] > b['2016-2026'][2] and r['2005-2026'][0] > b['2005-2026'][0]; print('BESSER ALS S&P 500 HALTEN:', ok)
show('V29, Finanzierung doch Zins + 4 %', sp + bot / 2); f = (yr >= 2005); no = b1 - G1['Krypto'][0]; show('V29 ohne Krypto', sp + no / 2); show('S&P mit gleicher Schwankung wie V29 (Hebel)', sp + (b3[w].std() / sp[w].std() - 1) * (ex - .01 * D.gap / 360))
J = {int(q): round(float(np.prod(1 + b3[yr == q]) - 1) * 100, 1) for q in range(2005, 2027)}; ym = np.array([d[:7] for d in D.cal]); m = np.array([np.prod(1 + b3[ym == q]) - 1 for q in np.unique(ym[w])]); print('V29 je Jahr', J, '| Monate im Plus', round((m > 0).mean() * 100), '% | Jahre im Plus', sum(v > 0 for v in J.values()), 'von 22')
l = np.log1p(b3[w]) ; ls = np.log1p(sp[w]); rng = np.random.default_rng(7); T = len(l); I = [((rng.integers(0, T, 120)[:, None] + np.arange(21)) % T).ravel() for _ in range(4000)]; A = np.array([[l[i].sum(), ls[i].sum()] for i in I]) / 10; print('Bootstrap 10 Jahre V29 5/50/95 %', np.round(np.expm1(np.quantile(A[:, 0], [.05, .5, .95])) * 100, 1), '| besser als S&P halten in', round((A[:, 0] > A[:, 1]).mean() * 100), '% der Fälle')
out['jahre'] = J; json.dump(out, open(L.OUT / 'v29.json', 'w'))
