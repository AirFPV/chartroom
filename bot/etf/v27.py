"""V27 – lernendes System im Zeitraffer laut PREREG-V27.md."""
import json, math, numpy as np, v23, v24lib as L
EQ = ['SPY', 'QQQ', 'DIA', 'IWM', 'EFA', 'EEM', 'EWJ', 'EWG', 'EWU', 'EWQ', 'EWH', 'EWA', 'EWC', 'EWZ', 'EWY', 'EWL', 'FXI']; OT = ['TLT', 'IEF', 'IYR', 'GLD', 'SLV', 'USO', 'UNG', 'DBC', 'DBA', 'CPER', 'FXE', 'FXB', 'FXY', 'FXA', 'FXF']
CO = ['BTC-USD', 'ETH-USD', 'LTC-USD', 'XRP-USD', 'BNB-USD', 'ADA-USD', 'DOGE-USD', 'BCH-USD', 'LINK-USD', 'XLM-USD', 'TRX-USD', 'ETC-USD', 'EOS-USD']
need = [s for s in EQ + OT + CO if not v23.fn(s).exists()]; v23.SYMS = need
if need: v23.fetch()
D = L.Data(); n = D.n; yr = np.array([int(d[:4]) for d in D.cal]); mon = np.array([int(d[5:7]) for d in D.cal]); A = {s: v23.ohlc(s, D.cal) for s in EQ + OT + CO}; first = {s: int(np.argmax(~np.isnan(a[3]))) for s, a in A.items()}
S, G, ST, FAM, EX = [], [], [], [], []                      # Rendite netto, Engagement je Baustein, Start, Familie
sh = lambda e, k: np.concatenate([np.zeros(k), e[:-k]])
def net(e, s, close=False):
    c = s in CO; x = np.nan_to_num(L.sleeve(e, A[s], D, close, .001 if c else .0003)); h = np.abs(e if close else sh(e, 1)); return x + (h * D.rf * D.gap / 365 if c else -h * .04 * D.gap / 360), h
def add(f, s, e, close=False, warm=260): x, h = net(np.nan_to_num(e), s, close); S.append(x); G.append(h); ST.append(first[s] + warm); FAM.append(f); EX.append((f, s))
one = np.ones(n); T = .10
for s in EQ + OT + CO:
    a = A[s]; c = a[3]; cap = 1 if s in CO else 3
    if s in EQ:
        add('Rücksetzer', s, L.sized(L.dip_mix(a), a, 2 * T, cap)); add('Monatswechsel', s, L.sized(L.tom(D), a, 2 * T, cap) if False else np.nan_to_num(sh(L.sized(one, a, 2 * T, cap), 1)) * L.tom(D), True); w = ((mon >= 11) | (mon <= 4)).astype(float); add('Winter', s, np.nan_to_num(sh(L.sized(one, a, T, cap), 1)) * w, True)
    add('Trend', s, L.sized(L.trend_mix(a), a, T, cap)); add('Halten', s, L.sized(one, a, T, cap))
    if s not in CO:
        m = np.full(n, np.nan); m[252:] = np.sign(c[252:] / c[:-252] - 1); add('12-Monats-Trend', s, np.nan_to_num(m) * L.sized(one, a, T, cap))
for nm, U in (('Aktien', EQ), ('Andere', OT)):                # stärkste drei gegen schwächste drei, monatlich
    M = np.array([A[s][3] for s in U]); V = np.array([L.sized(one, A[s], T, 3) for s in U]); E = np.zeros_like(M); cur = np.zeros(len(U))
    for i in range(273, n):
        if D.bwd[i] == 1:
            r = M[:, i - 21] / M[:, i - 252] - 1; ok = np.nonzero(np.isfinite(r))[0]; cur = np.zeros(len(U))
            if len(ok) >= 8: q = ok[np.argsort(r[ok])]; cur[q[-3:]] = 1; cur[q[:3]] = -1
        E[:, i] = cur * V[:, i] / 3
    P = [net(E[j], s) for j, s in enumerate(U)]; x = sum(p[0] for p in P); h = sum(p[1] for p in P); S.append(x); G.append(h); ST.append(int(np.nonzero(h)[0][0])); FAM.append('Stark gegen schwach'); EX.append(('Stark gegen schwach', nm))
S = np.array(S); G = np.array(G); ST = np.array(ST); FAM = np.array(FAM); K = len(S); print(K, 'Bausteine'); i0 = int(np.nonzero(yr == 2003)[0][0])
def learn(mode):
    w = np.zeros(K); x = np.zeros(n); g = np.zeros(n); W = np.zeros((n, K)); hist = {}
    for i in range(i0 - 1, n):
        if i >= i0: x[i] = w @ S[:, i]; g[i] = w @ G[:, i]; W[i] = w
        if D.bwd[i] == 1 or i == i0 - 1:                      # nur Daten bis und mit Tag i
            ok = np.nonzero((i - ST) >= 756)[0]; new = np.zeros(K)
            if len(ok):
                H = [S[j, ST[j]:i + 1] for j in ok]; sd = np.array([h.std() for h in H]); keep = sd > 0; ok = ok[keep]; H = [h for h, k in zip(H, keep) if k]; sd = sd[keep]
                q = np.array([h.mean() / h.std() * math.sqrt(252) * len(h) / (len(h) + 2520) for h in H]) if mode else np.ones(len(ok))
                if mode == 2:
                    R = S[ok][:, max(0, i - 1259):i + 1]; C = np.nan_to_num(np.corrcoef(R)); v = np.linalg.solve(C + np.eye(len(ok)), q); v = np.maximum(v, 0) * (q > 0)
                else: v = np.maximum(q, 0)
                if v.sum() > 0:
                    v = v / sd; new[ok] = v; h = new @ S[:, i - 251:i + 1]; f = .25 / max(h.std() * math.sqrt(252), 1e-9); gr = (new @ G[:, i - 20:i + 1]).mean(); mx = (new @ G[:, i - 251:i + 1]).max(); new *= min(f, 6 / max(mx, 1e-9))
            if i + 1 < n: x[i] -= np.abs(new - w) @ G[:, i] * .0003 if i >= i0 else 0
            w = new
    return x, g, W
PER = [('2005-2015', 2005, 2015), ('2016-2026', 2016, 2026), ('2005-2026', 2005, 2026)]; out = {}
def show(t, x):
    s = f'{t:44}'; o = {}
    for nm, a, b in PER: q = L.st(x[(yr >= a) & (yr <= b)]); s += f"  {q['CAGR']*100:6.1f}% DD {q['DD']*100:4.0f}% SR {q['SR']:.2f}"; o[nm] = [float(q[k]) for k in ('CAGR', 'DD', 'SR')]
    print(s); out[t] = o; return o
print(f"{'':44}" + ''.join(f'{p[0]:>26}' for p in PER)); c = A['QQQ'][3]; show('QQQ halten', np.concatenate([[0], c[1:] / c[:-1] - 1])); c = A['SPY'][3]; show('S&P 500 halten', np.concatenate([[0], c[1:] / c[:-1] - 1]))
R = {m: learn(m) for m in (0, 1, 2)}; r = {m: show(t, R[m][0]) for m, t in ((0, 'L0 alle gleich'), (1, 'L1 lernt'), (2, 'L2 lernt + Unabhängigkeit (Haupt)'))}
x, g, W = R[2]; z = r[2]; print('BESTANDEN:', z['2005-2015'][2] > .07 and z['2016-2026'][2] > .82 and z['2005-2026'][0] > .105); w5 = yr >= 2005; print('Ø Engagement', round(g[w5].mean(), 2), 'max', round(g[w5].max(), 2))
ym = yr * 100 + mon; mr = np.array([np.prod(1 + x[ym == q]) - 1 for q in np.unique(ym[w5])]); J = {int(y): round(float(np.prod(1 + x[yr == y]) - 1) * 100, 1) for y in range(2005, 2027)}; print('Jahre', J, '| Jahre im Plus', sum(v > 0 for v in J.values()), 'von', len(J), '| Monate im Plus', round((mr > 0).mean() * 100), '%, schlechtester', round(mr.min() * 100, 1))
hit = tot = 0; hf = {}
for j in range(K):                                           # Trefferquote je Handelsphase (Gewicht > 0 und Position offen)
    on = (W[:, j] > 0) & (G[j] > 0) & w5; p = 0.; a = False
    for i in np.nonzero(on | np.concatenate([[False], on[:-1]]))[0] if on.any() else []:
        if on[i]: p += W[i, j] * S[j, i]; a = True
        elif a: h = hf.setdefault(FAM[j], [0, 0]); h[0] += p > 0; h[1] += 1; p = 0.; a = False
print('Trefferquote je Handelsphase', {k: f'{v[0]/v[1]*100:.0f}% von {v[1]}' for k, v in hf.items()}, 'gesamt', round(sum(v[0] for v in hf.values()) / sum(v[1] for v in hf.values()) * 100), '%')
rk = lambda i: {f: round(float((W[i] * S[:, :i].std(1))[FAM == f].sum() / max((W[i] * S[:, :i].std(1)).sum(), 1e-9) * 100)) for f in dict.fromkeys(FAM)}
print('Risikoanteil je Strategie in %:'); [print('  ', y, rk(int(np.nonzero(yr == y)[0][-1]) - 1)) for y in (2005, 2010, 2015, 2020, 2026)]
i = n - 1; v = W[i] * S.std(1); print('grösste Bausteine heute', [(EX[j][0], EX[j][1], round(float(v[j] / v.sum() * 100), 1)) for j in np.argsort(-v)[:12]])
for t, k in (('L2 doppelte Finanzierungskosten (Näherung)', 1),): show(t, x - g * .04 * D.gap / 360)
show('L2 ohne Coins', None) if False else None; out['jahre'] = J; out['kurve'] = [[D.cal[i], round(float(v), 4)] for i, v in list(enumerate(np.cumprod(1 + x)))[i0::5]]; L.OUT.mkdir(parents=True, exist_ok=True); json.dump(out, open(L.OUT / 'v27.json', 'w'))
