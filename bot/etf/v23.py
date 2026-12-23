"""V23 – Suche laut PREREG-V23.md.  python v23.py fetch | dev | hold"""
import json, math, sys, os, time, itertools, csv, gzip, datetime as dt, urllib.request, urllib.parse
import numpy as np
from numba import njit
from pathlib import Path
from zoneinfo import ZoneInfo
HERE = Path(__file__).resolve().parent; OUT = Path(os.environ.get('OUT', 'out')); DATA = Path(os.environ.get('DATA23', 'data23'))
MULTI = ['SPY', 'QQQ', 'IWM', 'EFA', 'XLB', 'XLE', 'XLF', 'XLI', 'XLK', 'XLP', 'XLU', 'XLV', 'XLY']
SYMS = MULTI + ['^IRX', '^NDX', '^GDAXI', '^N225', 'BTC-USD', 'TQQQ', 'QLD', 'UPRO', 'SSO']
fn = lambda s: DATA / (s.replace('^', '_') + '.json')

def fetch():
    DATA.mkdir(parents=True, exist_ok=True)
    for s in SYMS:
        for k in range(8):
            try:
                u = f"https://query{1 + k % 2}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(s)}?period1=473385600&period2={int(time.time())}&interval=1d&events=div%2Csplit"
                j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))['chart']['result'][0]; break
            except Exception as e: print(s, e); time.sleep(4 * (k + 1))
        else: raise SystemExit('Keine Daten: ' + s)
        tz = ZoneInfo('UTC' if s == 'BTC-USD' else j['meta']['exchangeTimezoneName']); q = j['indicators']['quote'][0]; a = j['indicators'].get('adjclose', [{}])[0].get('adjclose') or q['close']; R = {}
        for t, o, h, l, c, x in zip(j['timestamp'], q['open'], q['high'], q['low'], q['close'], a):
            if not c or not x: continue
            o = o or c; h = max(h or c, o, c); l = min(l or c, o, c); f = x / c; R[dt.datetime.fromtimestamp(t, tz).date().isoformat()] = [o * f, h * f, l * f, x]
        fn(s).write_text(json.dumps([[d, *v] for d, v in sorted(R.items())])); ds = sorted(R); print(s, ds[0], ds[-1], len(ds)); time.sleep(.7)

def ohlc(s, cal):
    m = {r[0]: r[1:] for r in json.loads(fn(s).read_text())}; A = np.full((4, len(cal)), np.nan); last = None
    for i, d in enumerate(cal):
        if d in m: A[:, i] = m[d]; last = m[d][3]
        elif last: A[:, i] = last
    return A
def lever(A, L, rf):                                        # täglicher Hebel wie bei einem ETF
    if L == 1: return A
    O, H, Lo, C = A; n = len(C); B = np.full((4, n), np.nan); f = int(np.argmax(~np.isnan(C))); B[:, f] = 100.
    for i in range(f + 1, n):
        k = ((L - 1) * (rf[i - 1] + .004) + .0095) / 252; p = B[3, i - 1]
        for j, x in enumerate((O[i], H[i], Lo[i], C[i])): B[j, i] = max(p * (1 + L * (x / C[i - 1] - 1) - k), 1e-9)
    return B
def sma(c, n):
    o = np.full(len(c), np.nan); ok = np.where(~np.isnan(c))[0]
    if len(ok) >= n: f = ok[0]; s = np.concatenate([[0], np.cumsum(c[f:])]); o[f + n - 1:] = (s[n:] - s[:-n]) / n
    return o
def rsi(c, n=2):                                            # Wilder
    o = np.full(len(c), np.nan); u = d = None; f = int(np.argmax(~np.isnan(c)))
    for i in range(f + 1, len(c)):
        x = c[i] - c[i - 1]; g, l = max(x, 0), max(-x, 0); u = g if u is None else (u * (n - 1) + g) / n; d = l if d is None else (d * (n - 1) + l) / n
        if i >= f + 20: o[i] = 100 * u / (u + d) if u + d > 0 else 50
    return o
def signals(A):
    O, H, L, C = A; r = rsi(C); s20 = sma(C, 20); s5 = sma(C, 5); sd = np.full(len(C), np.nan)
    for i in range(19, len(C)): sd[i] = C[i - 19:i + 1].std()
    ibs = np.where(H > L, (C - L) / np.where(H > L, H - L, 1), .5); dn = np.zeros(len(C))
    for i in range(1, len(C)): dn[i] = dn[i - 1] + 1 if C[i] < C[i - 1] else 0
    with np.errstate(invalid='ignore'):
        E = {('rsi', k): r < v for k, v in enumerate((5, 10, 15, 20, 30))} | {('ibs', k): (ibs < v) & ~np.isnan(C) for k, v in enumerate((.1, .2, .3))} | {('dn', k): dn >= v for k, v in enumerate((2, 3, 4))} | {('bb', k): C < s20 - v * sd for k, v in enumerate((1, 1.5, 2))}
        X = {0: C > s5, 1: np.concatenate([[False], C[1:] > H[:-1]]), 2: r > 70, 3: np.zeros(len(C), bool)}
        F = {0: ~np.isnan(sma(C, 200)), 1: C > sma(C, 200)}; T = {k: C > sma(C, n) for k, n in enumerate((100, 150, 200, 250))}
    return E, X, F, T, r

@njit(cache=False)
def sim(P, ent, ext, i0, i1, tp, sl, maxh, fix, pct, delay, small):
    O, H, L, C = P[0], P[1], P[2], P[3]; cash = 10000. if not small else 50.; sh = 0.; pe = -1; px = -1; e0 = 0; cap = cash; epx = 0.
    n = i1 - i0 + 1; eq = np.empty(n); tr = np.empty(n + 2); nt = 0; expo = 0
    if ent[i0 - 1]: pe = i0 + delay
    for i in range(i0, i1 + 1):
        out = -1.
        if sh > 0 and px == i: out = O[i]
        elif sh == 0 and pe == i:
            cap = cash; x = (min(cash / 1.01, cash - .01) if small else (cash - fix) / (1 + pct))
            if x > 0: sh = x / O[i]; epx = O[i]; cash = 0.; e0 = i
            pe = -1
        if sh > 0 and out < 0:
            if sl > 0 and L[i] <= epx * (1 - sl): out = min(O[i], epx * (1 - sl)) * .9995
            elif tp > 0 and H[i] >= epx * (1 + tp): out = max(O[i], epx * (1 + tp))
            expo += 1
        if out >= 0 and sh > 0:
            v = sh * out; fee = max(.01, .01 * v) if small else fix + pct * v; cash = max(v - fee, 0.); sh = 0.; px = -1; tr[nt] = cash / cap - 1; nt += 1
        eq[i - i0] = cash if sh == 0 else sh * C[i]
        if sh > 0:
            if px < 0 and (ext[i] or i - e0 + 1 >= maxh): px = i + 1 + delay
        elif pe < 0 and ent[i]: pe = i + 1 + delay
    if sh > 0: tr[nt] = sh * C[i1] / cap - 1; nt += 1
    return eq, tr[:nt], expo / n

@njit(cache=False)
def simm(P, ent, ext, R, i0, i1, k, maxh, fix, pct, delay, small):       # mehrere ETFs, k Plätze
    A = P.shape[0]; cash = 10000. if not small else 50.; sh = np.zeros(A); cap = np.zeros(A); e0 = np.zeros(A, np.int64); px = np.full(A, -1); pe = np.full(A, -1)
    n = i1 - i0 + 1; eq = np.empty(n); tr = np.empty(n * k + 9); nt = 0; expo = 0.
    for i in range(i0 - 1, i1 + 1):
        if i >= i0:
            for a in range(A):
                if sh[a] > 0 and px[a] == i:
                    v = sh[a] * P[a, 0, i]; fee = max(.01, .01 * v) if small else fix + pct * v; cash += v - fee; tr[nt] = (v - fee) / cap[a] - 1; nt += 1; sh[a] = 0.; px[a] = -1
            V = cash
            for a in range(A):
                if sh[a] > 0: V += sh[a] * P[a, 0, i]
            for a in range(A):
                if pe[a] == i:
                    b = min(V / k, cash); x = min(b / 1.01, b - .01) if small else (b - fix) / (1 + pct); pe[a] = -1
                    if x > 1: fee = max(.01, .01 * x) if small else fix + pct * x; sh[a] = x / P[a, 0, i]; cash -= x + fee; cap[a] = x + fee; e0[a] = i
            V = cash; inv = 0.
            for a in range(A):
                if sh[a] > 0: inv += sh[a] * P[a, 3, i]
            eq[i - i0] = V + inv; expo += inv / (V + inv)
        used = 0
        for a in range(A):
            if sh[a] > 0:
                if px[a] < 0 and (ext[a, i] or i - e0[a] + 1 >= maxh): px[a] = i + 1 + delay
                if px[a] < 0 or delay > 0: used += 1
            elif pe[a] >= 0: used += 1
        while used < k:
            b = -1
            for a in range(A):
                if sh[a] == 0 and pe[a] < 0 and ent[a, i] and not np.isnan(P[a, 3, i]) and (b < 0 or R[a, i] < R[b, i]): b = a
            if b < 0: break
            pe[b] = i + 1 + delay; used += 1
    for a in range(A):
        if sh[a] > 0: tr[nt] = sh[a] * P[a, 3, i1] / cap[a] - 1; nt += 1
    return eq, tr[:nt], expo / n

@njit(cache=False)
def stats(eq, start, yrs, ppy):
    pk = start; dd = 0.; p = start; s = 0.; s2 = 0.
    for v in eq:
        r = v / p - 1 if p > 0 else 0.; s += r; s2 += r * r; p = v; pk = max(pk, v); dd = min(dd, v / pk - 1)
    n = len(eq); m = s / n; sd = math.sqrt(max(s2 / n - m * m, 1e-18)); return (max(eq[-1], 1e-9) / start) ** (1 / yrs) - 1, dd, m / sd * math.sqrt(ppy)

TP = (0, .02, .03, .05); MH = (10, 20); SL = (0, .05); TTP = (.03, .05, .10, .15, .20); TSL = (0, .10); SLOT = (1, 2, 3, 5); ENT = [(g, k) for g, n in (('rsi', 5), ('ibs', 3), ('dn', 3), ('bb', 3)) for k in range(n)]
def grid():
    G = []
    for a, Ls in (('QQQ', (1, 2, 3)), ('SPY', (1, 2, 3)), ('BTC', (1,))):
        for L in Ls:
            G += [('R', a, L, *e, f, x, t, m, s) for e in ENT for f in (0, 1) for x in range(4) for t in range(4) if not (x == 3 and t == 0) for m in range(2) for s in range(2)]
            G += [('T', a, L, 'sma', n, 0, 0, t, 0, s) for n in range(4) for t in range(5) for s in range(2)]
    return G + [('M', 'ALL', 1, *e, f, x, 0, m, s) for e in ENT for f in (0, 1) for x in range(3) for m in range(2) for s in range(4)]
def text(g):
    F, a, L, eg, ek, f, x, t, m, s = g; a = {'ALL': '13 ETFs'}.get(a, a) + (f' {L}×' if L > 1 else '')
    if F == 'T': return f"{a}: über SMA{(100,150,200,250)[ek]}, Gewinnmitnahme {TTP[t]*L*100:.0f} %, Stopp {'keiner' if not s else f'{10*L} %'}"
    e = {'rsi': f"RSI(2) < {(5,10,15,20,30)[ek]}", 'ibs': f"Schluss in den untersten {(10,20,30)[ek % 3]} % der Tagesspanne", 'dn': f"{(2,3,4)[ek % 3]} Verlusttage", 'bb': f"{(1,1.5,2)[ek % 3]} StdAbw unter SMA20"}[eg]
    z = ('Schluss > SMA5', 'Schluss > Vortageshoch', 'RSI(2) > 70', 'nur Ziel/Zeit')[x]
    return f"{a}: {e}{', nur über SMA200' if f else ''}; raus: {z}" + (f", Ziel {TP[t]*L*100:.0f} %" if t and F == 'R' else '') + f", max. {MH[m]} Tage" + (f", {SLOT[s]} Plätze" if F == 'M' else f", Stopp {5*L} %" if s else '')
def neigh(g, S):                                            # direkte Nachbarn: eine Zahl einen Schritt verändert
    out = [g]
    for j in (4, 7, 8, 9):
        for d in (-1, 1):
            h = list(g); h[j] += d; h = tuple(h)
            if h in S and not (j == 7 and g[0] == 'R' and 0 in (g[7], h[7])): out.append(h)
    return out

class World:
    def __init__(s, core=None):
        cut = '2026-12-22'
        cal = [r[0] for r in json.loads(fn('SPY').read_text()) if '1998-01-01' <= r[0] <= cut]; s.cal = {'E': cal}; irx = {r[0]: r[4] for r in json.loads(fn('^IRX').read_text())}; rf = []; l = .0
        for d in cal: l = irx.get(d, l * 100) / 100; rf.append(max(l, 0))
        s.rf = np.array(rf); s.P = {}; s.S = {}; s.A = {}
        if core:                                            # fremder Markt mit eigenem Kalender, Zins nach Datum
            cal = [r[0] for r in json.loads(fn(core).read_text()) if r[0] <= cut]; s.cal = {'E': cal}; ks = sorted(irx); j = 0; rf = []
            for d in cal:
                while j + 1 < len(ks) and ks[j + 1] <= d: j += 1
                rf.append(max(irx[ks[j]], 0) / 100)
            A = ohlc(core, cal); s.S['QQQ'] = signals(A)
            for L in (1, 2, 3): s.P['QQQ', L] = np.ascontiguousarray(lever(A, L, np.array(rf)))
            return
        for a in ('QQQ', 'SPY'):
            A = ohlc(a, cal); s.S[a] = signals(A)
            for L in (1, 2, 3): s.P[a, L] = np.ascontiguousarray(lever(A, L, s.rf))
        AA = [ohlc(a, cal) for a in MULTI]; s.PM = np.ascontiguousarray(np.array(AA)); s.SM = [signals(A) for A in AA]; s.RM = np.array([np.nan_to_num(x[4], nan=99.) for x in s.SM])
        s.cal['B'] = [r[0] for r in json.loads(fn('BTC-USD').read_text()) if r[0] <= cut]; A = ohlc('BTC-USD', s.cal['B']); s.S['BTC'] = signals(A); s.P['BTC', 1] = np.ascontiguousarray(A)
        s.memo = {}
    def rng(s, k, a, b): c = s.cal[k]; return next(i for i, d in enumerate(c) if d >= a), max(i for i, d in enumerate(c) if d <= b)
    def run(s, g, a, b, sc='Basis', full=False):
        F, u, L, eg, ek, f, x, t, m, z = g; B = u == 'BTC'; c = 'B' if B else 'E'; i0, i1 = s.rng(c, a, b) if full else s.memo.setdefault((c, a, b), s.rng(c, a, b))
        fix, pct = ((0., .0015) if B else (.35, .0002)) if sc != 'Stress' else ((0., .003) if B else (.70, .001)); dl = int(sc == 'Stress'); sm = sc == '50USD'
        if F == 'M':
            k = (eg, ek, f, x)
            if k not in s.A: s.A[k] = (np.array([S[0][eg, ek] & S[2][f] for S in s.SM]), np.array([S[1][x] for S in s.SM]))
            eq, tr, ex = simm(s.PM, *s.A[k], s.RM, i0, i1, SLOT[z], MH[m], fix, pct, dl, sm)
        else:
            S = s.S[u]
            if F == 'T': en = S[3][ek]; eq, tr, ex = sim(s.P[u, L], en, ~en, i0, i1, TTP[t] * L, TSL[z] * L, 10**9, fix, pct, dl, sm)
            else: eq, tr, ex = sim(s.P[u, L], S[0][eg, ek] & S[2][f], S[1][x], i0, i1, TP[t] * L, SL[z] * L, MH[m], fix, pct, dl, sm)
        D = s.cal[c]; yrs = (dt.date.fromisoformat(D[i1]) - dt.date.fromisoformat(D[i0])).days / 365.25; cg, dd, sh = stats(eq, 50. if sm else 10000., yrs, 365 if B else 252); n = len(tr); w = tr[tr > 0]; l = tr[tr <= 0]
        r = dict(CAGR=cg, DD=dd, Sharpe=sh, n=n, win=len(w) / n if n else 0., avgW=float(w.mean()) if len(w) else 0., avgL=float(l.mean()) if len(l) else 0., expo=ex)
        if full: r.update(eq=eq, tr=tr, days=D[i0:i1 + 1])
        return r
DEV = {'E': [('2016-01-04', '2026-12-22'), ('2016-01-04', '2020-12-31'), ('2021-01-04', '2026-12-22')], 'B': [('2019-01-01', '2026-12-22'), ('2019-01-01', '2022-12-31'), ('2023-01-01', '2026-12-22')]}
HOLD = {'E': [('2000-01-03', '2015-12-31'), ('2000-01-03', '2007-12-31'), ('2008-01-02', '2015-12-31')], 'B': [('2015-04-10', '2018-12-31'), ('2015-04-10', '2016-12-31'), ('2017-01-01', '2018-12-31')]}
def scan(W, per, tag):
    G = grid(); R = {}; t = time.time()
    for g in G:
        p = per['B' if g[1] == 'BTC' else 'E']; a, b, c, s = W.run(g, *p[0]), W.run(g, *p[1]), W.run(g, *p[2]), W.run(g, *p[0], 'Stress')
        a.update(c1=b['CAGR'], c2=c['CAGR'], cs=s['CAGR'], cal=a['CAGR'] / -a['DD'] if a['DD'] < 0 else 0.); R[g] = a
    with gzip.open(OUT / f'v23_register_{tag}.csv.gz', 'wt', newline='') as f:
        w = csv.writer(f); w.writerow(['Regel', 'CAGR', 'MaxDD', 'Sharpe', 'Trades', 'Trefferquote', 'CAGR_1.Haelfte', 'CAGR_2.Haelfte', 'CAGR_Stress', 'Investiert'])
        for g, r in R.items(): w.writerow([text(g)] + [round(float(r[k]), 4) for k in ('CAGR', 'DD', 'Sharpe', 'n', 'win', 'c1', 'c2', 'cs', 'expo')])
    print(f'{len(G)} Varianten, {time.time() - t:.0f} s'); return R
line = lambda g, r: f"{text(g):120} CAGR {r['CAGR']*100:6.1f}%  Treffer {r['win']*100:5.1f}%  Trades {r['n']:4}  DD {r['DD']*100:6.1f}%  Sharpe {r['Sharpe']:.2f}  Stress {r['cs']*100:6.1f}%  investiert {r['expo']*100:3.0f}%"
def check(W):
    print('\nHebel-Nachbildung gegen echte ETFs:')
    for e, u, L in (('TQQQ', 'QQQ', 3), ('QLD', 'QQQ', 2), ('UPRO', 'SPY', 3), ('SSO', 'SPY', 2)):
        A = ohlc(e, W.cal['E'])[3]; S = W.P[u, L][3]; f = int(np.argmax(~np.isnan(A))) + 1; y = (len(A) - f) / 252; x = np.diff(np.log(A[f:])); z = np.diff(np.log(S[f:]))
        print(f"{e} seit {W.cal['E'][f]}: echt {((A[-1]/A[f])**(1/y)-1)*100:.1f} %/J, nachgebildet {((S[-1]/S[f])**(1/y)-1)*100:.1f} %/J, Korrelation {np.corrcoef(x, z)[0,1]:.4f}")

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); mode = sys.argv[1]
    if mode == 'fetch': fetch(); sys.exit()
    W = World(); check(W)
    if mode == 'dev':
        R = scan(W, DEV, 'entwicklung'); S = set(R); base = lambda r: r['c1'] > 0 and r['c2'] > 0 and r['cs'] > 0; med = lambda g, k: float(np.median([R[h][k] for h in neigh(g, S)]))
        T1 = [g for g, r in R.items() if g[1] != 'BTC' and base(r) and r['win'] >= .7 and r['CAGR'] >= .25 and r['n'] >= 50]; low = [g for g in T1 if R[g]['DD'] >= -.25]
        T2 = [g for g, r in R.items() if g[1] != 'BTC' and g[2] == 1 and base(r) and r['win'] >= .7 and r['n'] >= 50 and r['DD'] >= -.25]
        T3 = [g for g, r in R.items() if g[1] == 'BTC' and base(r) and r['win'] >= .7 and r['CAGR'] >= .25 and r['n'] >= 30]
        print(f'Spur 1: {len(T1)} zulässig, davon {len(low)} mit Rückgang ≤ 25 %. Spur 2: {len(T2)}. Spur 3: {len(T3)}.'); sel = {}
        for k, C, m in (('Spur1', low or T1, 'cal'), ('Spur2', T2, 'CAGR'), ('Spur3', T3, 'cal')):
            C = sorted(C, key=lambda g: -med(g, m)); print(f'\n{k} (Nachbar-Median {m}):')
            for g in C[:8]: print(f'  {med(g, m):.3f} ', line(g, R[g]))
            sel[k] = dict(g=list(C[0]), regel=text(C[0])) if C else None
        nz = lambda f: sum(1 for g, r in R.items() if f(r)); print('\nAlle Varianten: Treffer ≥ 70 %:', nz(lambda r: r['win'] >= .7), '| CAGR ≥ 25 %:', nz(lambda r: r['CAGR'] >= .25), '| beides:', nz(lambda r: r['win'] >= .7 and r['CAGR'] >= .25 and r['n'] >= 30))
        json.dump(sel, open(OUT / 'v23_auswahl.json', 'w'), indent=1, ensure_ascii=False); print('\nAUSWAHL', json.dumps(sel, ensure_ascii=False))
    if mode == 'hold':
        sel = json.loads((HERE / 'WAHL-V23.json').read_text()); res = {}
        for k in ('Spur1', 'Spur2', 'Spur3'):
            if not sel.get(k): continue
            g = tuple(sel[k]['g']); B = g[1] == 'BTC'; print(f'\n{k}: {text(g)}'); res[k] = dict(regel=text(g))
            for pn, pp in (('Prüfung', HOLD), ('Entwicklung', DEV)):
                p = pp['B' if B else 'E']
                for n, (a, b) in zip(('ganz', '1. Hälfte', '2. Hälfte'), p):
                    for sc in (('Basis', 'Stress', '50USD') if n == 'ganz' else ('Basis',)):
                        r = W.run(g, a, b, sc, True); Y = {}; prev = 50. if sc == '50USD' else 10000.
                        for d, e in zip(r['days'], r['eq']): Y.setdefault(d[:4], [prev, e])[1] = e; prev = e
                        q = {x: float(r[x]) for x in ('CAGR', 'DD', 'Sharpe', 'n', 'win', 'avgW', 'avgL', 'expo')}; q['jahre'] = {y: round(v[1] / v[0] - 1, 4) for y, v in Y.items()}; res[k][f'{pn}|{n}|{sc}'] = q
                        if n == 'ganz' and sc == 'Basis': q['kurve'] = [[d, round(float(e), 2)] for d, e in list(zip(r['days'], r['eq']))[::5]]
                        print(f"  {pn:12}{n:10}{sc:7} {a}–{b}  CAGR {r['CAGR']*100:6.1f}%  Treffer {r['win']*100:5.1f}%  Trades {r['n']:4}  DD {r['DD']*100:6.1f}%  Sharpe {r['Sharpe']:.2f}  Ø Gewinn {r['avgW']*100:.1f}%  Ø Verlust {r['avgL']*100:.1f}%")
        print('\n--- Information: alle Varianten in beiden Zeiträumen ---'); D = scan(W, DEV, 'entwicklung'); H = scan(W, HOLD, 'pruefung'); info = {}
        for nm, f in (('ETFs', lambda g: g[1] != 'BTC'), ('Bitcoin', lambda g: g[1] == 'BTC')):
            ok = lambda r: r['win'] >= .7 and r['CAGR'] >= .25 and r['n'] >= 30; G = [g for g in D if f(g)]; a = [g for g in G if ok(D[g])]; b = [g for g in G if ok(H[g])]; c = [g for g in a if ok(H[g])]
            info[nm] = dict(varianten=len(G), entwicklung=len(a), pruefung=len(b), beide=len(c), median_CAGR_pruefung_der_entwicklungstreffer=float(np.median([H[g]['CAGR'] for g in a])) if a else None, bester_CAGR_pruefung=max(H[g]['CAGR'] for g in G), bester_CAGR_pruefung_mit70=max([H[g]['CAGR'] for g in G if H[g]['win'] >= .7 and H[g]['n'] >= 30], default=None))
            print(nm, json.dumps(info[nm]))
            for t, X in (('Beide', c),): 
                for g in sorted(X, key=lambda g: -min(D[g]['cal'], H[g]['cal']))[:8]: print('  ', line(g, D[g])); print('     Prüfung:', line(g, H[g])[121:])
            print('  Beste ohne Hebel nach schwächerer CAGR beider Zeiträume, Treffer ≥ 70 % in beiden:')
            for g in sorted([g for g in G if g[2] == 1 and min(D[g]['win'], H[g]['win']) >= .7 and min(D[g]['n'], H[g]['n']) >= 30], key=lambda g: -min(D[g]['CAGR'], H[g]['CAGR']))[:5]: print('  ', line(g, D[g])); print('     Prüfung:', line(g, H[g])[121:])
        res['info'] = info; print('\n--- Information: Gewinner auf fremden Märkten ---')
        for core, a, b in (('^NDX', '1986-10-01', '1999-12-31'), ('^GDAXI', '2000-01-03', '2026-12-22'), ('^N225', '2000-01-04', '2026-12-22')):
            K = World(core); K.memo = {}
            for k in ('Spur1', 'Spur2'):
                g = tuple(sel[k]['g']) if sel.get(k) else None
                if not g or g[0] == 'M': continue
                g = (g[0], 'QQQ', *g[2:]); r = K.run(g, a, b); res.setdefault('fremd', {})[f'{k}|{core}'] = {x: float(r[x]) for x in ('CAGR', 'DD', 'win', 'n')}; print(f"{core:7}{k} {a}–{b} CAGR {r['CAGR']*100:6.1f}%  Treffer {r['win']*100:5.1f}%  Trades {r['n']}  DD {r['DD']*100:6.1f}%")
        json.dump(res, open(OUT / 'v23.json', 'w'), ensure_ascii=False)
