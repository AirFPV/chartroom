"""V24 – Erkundung 3: Kombination mit echten Produkten und Kosten, Risikostufen; Gegentest auf 15 Märkten ohne Auswahl im Nachhinein."""
import numpy as np, json, v23, v24lib as L
D = L.Data(); B = L.Book(D); P = [('2000-2007', '2000-01-03', '2007-12-31'), ('2008-2015', '2008-01-02', '2015-12-31'), ('2016-2026', '2016-01-04', '2026-12-22'), ('2000-2026', '2000-01-03', '2026-12-22')]
u = v23.ohlc('UGL', D.cal)[3]; f = int(np.argmax(~np.isnan(u))) + 1; y = (D.n - f) / 252; print(f"UGL seit {D.cal[f]}: echt {((u[-1]/u[f])**(1/y)-1)*100:.1f} %/J, nachgebildet {((B.V['G'][3][-1]/B.V['G'][3][f])**(1/y)-1)*100:.1f} %/J")
E0 = L.book_signals(D)
for br in ('IBKR', 'CFD'):
    print(f"\n{br}: Risikostufe k × (N, G, C)" + ''.join(f'{p[0]:>27}' for p in P))
    for k in (.5, .75, 1., 1.25, 1.5, 2.):
        E = {m: e * k for m, e in E0.items()}; s = f'  k = {k:<5}                        '
        for _, a, b in P: r = B.run(E, a, b, br); s += f"  {r['CAGR']*100:5.1f}% DD {r['DD']*100:4.0f}% SR {r['SR']:4.2f}"
        print(s, f"  Orders/J {r['orders']/27:.0f}  Ø Engagement {np.round(r['expo'],2)}  max {r['peak']:.1f}×")
    for nm, ks in (('ohne Bitcoin', 'NG'), ('ohne Gold', 'NC'), ('ohne Nasdaq', 'GC')):
        s = f'  k = 1, {nm:26}'
        for _, a, b in P: r = B.run({m: E0[m] for m in ks}, a, b, br); s += f"  {r['CAGR']*100:5.1f}% DD {r['DD']*100:4.0f}% SR {r['SR']:4.2f}"
        print(s)
