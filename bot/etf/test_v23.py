"""Technik-Test auf künstlichen Kursen OHNE Vorteil (Zufallspfad ohne Trend). Keine Ergebnisse, nur Fehlerprüfung:
1) Auf Zufall darf im Mittel kein Gewinn entstehen (sonst Blick in die Zukunft). 2) Gekürzte Daten ergeben dieselbe Vergangenheit."""
import os, json, tempfile, datetime as dt, numpy as np
T = tempfile.mkdtemp(); os.environ['DATA23'] = T; os.environ['OUT'] = T
import v23
rng = np.random.default_rng(5); days = []; d = dt.date(1998, 1, 1)
while d <= dt.date(2026, 12, 22):
    if d.weekday() < 5: days.append(d.isoformat())
    d += dt.timedelta(1)
def path(vol):
    x = rng.normal(0, vol / 8, (len(days), 64)); x -= (vol / 8) ** 2 / 2; p = 100 * np.exp(np.cumsum(x.ravel())).reshape(x.shape); return [[a, *map(float, (q[0], q.max(), q.min(), q[-1]))] for a, q in zip(days, p)]
for s in v23.SYMS: v23.fn(s).write_text(json.dumps([[a, 0, 0, 0, 0] for a in days] if s == '^IRX' else path(.03 if s == 'BTC-USD' else .012)))
W = v23.World(); G = v23.grid(); sel = G[::37]; print(len(G), 'Varianten im Suchraum,', len(sel), 'im Test')
b = {F: [np.log1p(W.run(g, *(v23.HOLD if False else {'E': [('2000-01-03', '2026-12-22')], 'B': [('2000-01-03', '2026-12-22')]})['B' if g[1] == 'BTC' else 'E'][0])['CAGR']) for g in sel if g[0] == F and g[2] == 1] for F in 'RTM'}
for F, v in b.items(): print(F, f'Zufallskurse ohne Kosten-Vorteil: Ø CAGR {np.mean(v)*100:.2f} %, bester {np.max(v)*100:.2f} %')
assert all(np.mean(v) < .01 for v in b.values()), 'Verdacht auf Blick in die Zukunft'
cut = '2012-05-16'
for s in v23.SYMS: v23.fn(s).write_text(json.dumps([r for r in json.loads(v23.fn(s).read_text()) if r[0] <= cut]))
K = v23.World()
for g in sel[::5]:
    x = W.run(g, '2000-01-03', cut, full=True)['eq']; y = K.run(g, '2000-01-03', cut, full=True)['eq']; assert np.allclose(x, y, rtol=1e-9), g
print('Tests bestanden')
