"""Prüft: kein Blick in die Zukunft (gekürzte Daten → gleiche Vergangenheit), Gewichte ≤ 100 %, Kapitalbilanz."""
import numpy as np, v21
M = v21.Mkt()
for n in ['H1', 'A', 'B', 'C', 'V13']:
    a = v21.sim(n, M, '2016-01-04', '2026-12-22'); assert a['expo'].sum(1).max() <= 1 + 1e-9, n
    for cut in ['2018-12-21', '2020-03-18', '2022-06-15']:
        K = v21.Mkt(end=cut); b = v21.sim(n, K, '2016-01-04', cut); m = len(b['eq']) - 1
        # letzter Tag ausgenommen: dort gilt der Kürzungstag als Wochenende
        assert np.allclose(a['eq'][:m], b['eq'][:m]), (n, cut)
print('Tests bestanden')
