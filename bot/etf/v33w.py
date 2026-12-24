"""Info: Trades der Box-Theorie (V33, unverändert) in der Woche ab 2026-12-21, 15 Minuten."""
from v33 import *
for s in ('NQ=F', 'ES=F', 'YM=F', 'GC=F'):
    S = get(s, '15m', '59d'); K = [k for k in sorted(S) if len(S[k]) >= 60]; print(s)
    for p, k in zip(sorted(S), sorted(S)[1:]):
        if k >= '2026-12-21': B = S[k]; print('  Tag', k, len(B), 'Kerzen, Eröffnung', B[0][0], 'zuletzt', B[-1][3], '| Box', max(x[1] for x in S[p]), min(x[2] for x in S[p]))
    for z in 'MG':
        for k, sd, g, f, cr in trades(S, 1, z):
            if k >= '2026-12-21': print('  Ziel', z, k, 'Long' if sd > 0 else 'Short', f'{g - .0001 * f:+.2f} R')
