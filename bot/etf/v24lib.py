"""V24 – Bausteine und Konto-Simulation. Engagement e = Marktwert der Position / Kontowert. Entscheidung am Schluss i, wirksam ab Eröffnung i+1."""
import os, json, math, datetime as dt
from pathlib import Path
os.environ.setdefault('DATA23', os.environ.get('DATA24', 'data24'))
import numpy as np, v23
SYMS = ['SPY', 'QQQ', '^NDX', '^IRX', 'GLD', 'GC=F', 'TLT', 'VUSTX', 'BTC-USD', 'IWM', 'EFA', 'UGL', 'TMF', 'TQQQ', 'QLD', 'UPRO', 'SSO', '^GDAXI', '^N225']
v23.fn = lambda s: v23.DATA / (s.replace('^', '_').replace('=', '_') + '.json')
OUT = v23.OUT; HERE = v23.HERE

class Data:
    def __init__(s, end='2026-12-22'):
        s.cal = [r[0] for r in json.loads(v23.fn('SPY').read_text()) if '1998-01-01' <= r[0] <= end]; s.n = len(s.cal)
        irx = {r[0]: r[4] for r in json.loads(v23.fn('^IRX').read_text())}; l = 0.; rf = []
        for d in s.cal: l = irx.get(d, l * 100) / 100; rf.append(max(l, 0))
        s.rf = np.array(rf); g = s.join('GLD', 'GC=F'); b = s.join('TLT', 'VUSTX')
        s.A = {'N': s.join('QQQ', '^NDX'), 'S': v23.ohlc('SPY', s.cal), 'G': g, 'B': b, 'C': v23.ohlc('BTC-USD', s.cal)}
        s.day = [dt.date.fromisoformat(d) for d in s.cal]; s.gap = np.array([1] + [(s.day[i] - s.day[i - 1]).days for i in range(1, s.n)])
        # Kalendertage im Voraus bekannt: k-ter Handelstag im Monat, von hinten gezählt (letzter = 1). Letzter Monat der Daten: Restliche Wochentage zählen mit.
        mon = [d[:7] for d in s.cal]; s.fwd = np.zeros(s.n, int); s.bwd = np.zeros(s.n, int)
        for i in range(s.n): s.fwd[i] = 1 if i == 0 or mon[i] != mon[i - 1] else s.fwd[i - 1] + 1
        for i in range(s.n - 1, -1, -1):
            if i == s.n - 1:
                d = s.day[i]; k = 1
                while True:
                    d += dt.timedelta(1)
                    if d.isoformat()[:7] != mon[i]: break
                    if d.weekday() < 5 and d.isoformat()[5:] not in ('12-25', '01-01', '07-04'): k += 1
                s.bwd[i] = k
            else: s.bwd[i] = 1 if mon[i] != mon[i + 1] else s.bwd[i + 1] + 1
    def join(s, main, proxy):                               # Ersatzreihe vor Beginn, renditeverkettet, Eröffnung = Schluss
        A = v23.ohlc(main, s.cal); f = int(np.argmax(~np.isnan(A[3]))); 
        if f == 0: return A
        P = v23.ohlc(proxy, s.cal)[3]; k = A[3, f] / P[f]; A[:, :f] = P[:f] * k; return A
    def rng(s, a, b): return next(i for i, d in enumerate(s.cal) if d >= a), max(i for i, d in enumerate(s.cal) if d <= b)

def dips(A, spanne=.3, sma=200, aus=70, maxt=20):           # Zustand der V23-Regel ohne Gewinnziel: 1 = im Trade (Entscheid am Schluss i)
    O, H, L, C = A; r = v23.rsi(C); m = v23.sma(C, sma) if sma else None; ibs = np.where(H > L, (C - L) / np.where(H > L, H - L, 1), .5); e = np.zeros(len(C)); on = False; k = 0
    for i in range(len(C)):
        if on:
            k += 1
            if r[i] > aus or k >= maxt: on = False
        elif not np.isnan(C[i]) and ibs[i] < spanne and (m is None or C[i] > m[i]): on = True; k = 0
        e[i] = on
    return e
def trend(A, n=200): return np.nan_to_num((A[3] > v23.sma(A[3], n)).astype(float))
def vol(A, n=20):
    x = np.diff(np.log(A[3]), prepend=np.nan); o = np.full(len(x), np.nan)
    for i in range(n, len(x)): o[i] = x[i - n + 1:i + 1].std() * math.sqrt(252)
    return o
def tom(D, a=1, b=3): return ((D.bwd <= a) | (D.fwd <= b)).astype(float)      # Tage, an denen man investiert ist: letzte a und erste b Handelstage
def parts(A):                                               # Rendite über Nacht und am Tag
    O, _, _, C = A; on = np.zeros(len(C)); on[1:] = O[1:] / C[:-1] - 1; return np.nan_to_num(on), np.nan_to_num(C / O - 1)
def sleeve(e, A, D, close=False, cost=.0003):               # Überrendite eines Bausteins bei Engagement e; close=True: e gilt für den Tag selbst (Kalender, Handel zum Schluss davor)
    on, day = parts(A); e = np.asarray(e, float); e1 = np.concatenate([[0], e[:-1]]); e2 = np.concatenate([[0, 0], e[:-2]])
    if close: r = e * ((1 + on) * (1 + day) - 1); t = np.abs(np.diff(e, prepend=0)); h = e
    else: r = (1 + e2 * on) * (1 + e1 * day) - 1; t = np.abs(e1 - e2); h = e1
    return r - h * D.rf * D.gap / 365 - t * cost
def st(x):
    x = np.asarray(x); eq = np.cumprod(1 + x); pk = np.maximum.accumulate(np.concatenate([[1], eq])); dd = (np.concatenate([[1], eq]) / pk - 1).min(); y = len(x) / 252
    return dict(CAGR=eq[-1] ** (1 / y) - 1 if eq[-1] > 0 else -1, DD=dd, SR=x.mean() / x.std() * math.sqrt(252) if x.std() else 0, vol=x.std() * math.sqrt(252))
def dip_state(A, ent, maxt=20, aus=70):                     # beliebiger Einstieg, Ausstieg RSI(2) > aus oder Zeit
    r = v23.rsi(A[3]); e = np.zeros(A.shape[1]); on = False; k = 0
    for i in range(A.shape[1]):
        if on:
            k += 1
            if r[i] > aus or k >= maxt: on = False
        elif ent[i]: on = True; k = 0
        e[i] = on
    return e
def dip_mix(A, sma=200):                                    # Mittel aus vier üblichen Rücksetzer-Definitionen (mittlere Schwellen), nur über SMA
    E, _, _, _, _ = v23.signals(A); up = A[3] > v23.sma(A[3], sma); return np.mean([dip_state(A, E[k] & up) for k in (('ibs', 1), ('rsi', 1), ('dn', 1), ('bb', 0))], 0)
def trend_mix(A, L=(50, 100, 150, 200)): return np.mean([trend(A, n) for n in L], 0)
def sized(e, A, target, cap, n=20):                         # Engagement nach Volatilität; während eines Trades nur neu setzen, wenn > 20 % Abweichung
    v = vol(A, n); w = np.where(np.isnan(v) | (v <= 0), 0, np.minimum(cap, target / np.maximum(np.nan_to_num(v, nan=9), 1e-9))); t = np.asarray(e) * w; o = np.zeros(len(t)); c = 0.
    for i in range(len(t)):
        if t[i] == 0 or c == 0 or abs(t[i] - c) > .2 * c: c = t[i]
        o[i] = c
    return o

# ---------- Konto-Simulation mit echten Produkten ----------
IB = dict(N=3, G=2, C=1)                                    # IBKR: TQQQ (3×), UGL (2×), Bitcoin-ETF (1×)
def btcfee(A, D, y=.0025): B = A.copy(); f = np.cumprod(1 - y * D.gap / 365); return B * f
class Book:
    def __init__(s, D):
        s.D = D; A = D.A; s.V = {'N': v23.lever(A['N'], IB['N'], D.rf), 'G': btcfee(v23.lever(A['G'], IB['G'], D.rf), D, .012), 'C': btcfee(A['C'], D)}
    def run(s, E, a, b, broker='IBKR', cap=10000., fix=.35, pct=.0002, delay=0, spread=None, fund=.04, small=False, fundC=0., step=None):
        """E: Zielengagements je Markt (Marktwert / Konto), Entscheid am Schluss. IBKR: Hebel-ETFs, Summe der Gewichte ≤ 98 %. CFD: Spread je Seite, (Zins + 4 %) pro Jahr auf N und G, Bitcoin 1:1 ohne Finanzierung."""
        D = s.D; i0, i1 = D.rng(a, b); K = list(E); X = np.array([E[k] for k in K]); n = i1 - i0 + 1; eq = np.empty(n); q = np.zeros(len(K)); cash = cap; cur = np.zeros(len(K)); orders = 0; cost = 0.; expo = np.zeros(len(K)); peakw = 0.; cfd = broker == 'CFD'
        P = np.array([(D.A[k] if cfd else s.V[k])[[0, 3]] for k in K]); lev = np.array([1. if cfd else IB[k] for k in K]); stp = np.array([(step or {}).get(k, 0.) for k in K]); sp = spread or dict(N=.0001, G=.0002, C=.001); sp = np.array([sp[k] for k in K]); fin = np.array([k != 'C' for k in K]); entry = np.zeros(len(K)); real = 0.
        for i in range(i0, i1 + 1):
            O, C = P[:, 0, i], P[:, 1, i]; ok = ~np.isnan(O); t = np.where(ok, X[:, i - 1 - delay], 0.) / lev
            if cfd:                                          # Margin: N, G 5 %, Bitcoin 100 % → Bitcoin höchstens so gross, dass 80 % Margin nicht überschritten werden
                m = t @ np.where(fin, .05, 1.); t = t * min(1, .8 / m) if m > .8 else t
            else: w = t.sum(); t = t * min(1, .98 / w) if w > .98 else t
            if i == i0 or np.any(np.abs(t - cur) > 1e-12):
                eqo = cash + np.nansum(np.where(ok, q * (O if not cfd else O - entry), 0))
                for j in np.argsort(t * eqo - np.where(ok, q * O, 0)):
                    if not ok[j] or abs(t[j] - cur[j]) <= 1e-12: continue
                    z = t[j] * eqo; z = math.floor(z / stp[j] + 1e-9) * stp[j] if stp[j] else z; d = z - q[j] * O[j]
                    if t[j] > 0 and q[j] > 0 and abs(d) < .02 * eqo: continue
                    if cfd:
                        c = sp[j] * abs(d); cash += q[j] * (O[j] - entry[j]) - c; q[j] = z / O[j]; entry[j] = O[j]
                    else:
                        c = max(.01, .01 * abs(d)) if small else min(fix, .01 * abs(d)) + pct * abs(d)
                        if d > 0: d = min(d, cash - c)
                        if d < 0 and t[j] == 0: d = -q[j] * O[j]
                        q[j] = 0. if t[j] == 0 else q[j] + d / O[j]; cash -= d + c
                    cost += c; orders += 1
                cur = t.copy()
            v = cash + np.nansum(np.where(ok, q * ((C - entry) if cfd else C), 0))
            if cfd:
                f = np.nansum(np.where(ok & fin, q * C, 0)) * (D.rf[i] + fund) / 360 * (D.gap[i + 1] if i + 1 < D.n else 1) + np.nansum(np.where(ok & ~fin, q * C, 0)) * fundC / 365 * (D.gap[i + 1] if i + 1 < D.n else 1); cash -= f; v -= f; cost += f
            eq[i - i0] = max(v, 0.); g = np.where(ok, q * C, 0) / max(v, 1e-9) * lev; expo += g; peakw = max(peakw, g.sum())
            if v <= 0: eq[i - i0:] = 0; break
        r = metrics(eq, cap, D, i0, i1); r.update(orders=orders, cost=cost, expo=expo / n, peak=peakw); return r
def metrics(eq, cap, D, i0, i1):
    v = np.concatenate([[cap], eq]); y = (D.day[i1] - D.day[i0]).days / 365.25; pk = np.maximum.accumulate(v); x = v[1:] / np.maximum(v[:-1], 1e-9) - 1; J = {}; p = cap; u = m = 0
    for z in v / pk - 1: u = u + 1 if z < 0 else 0; m = max(m, u)
    for i, e in zip(range(i0, i1 + 1), eq): J.setdefault(D.cal[i][:4], [p, e])[1] = e; p = e
    return dict(CAGR=(max(v[-1], 1e-9) / cap) ** (1 / y) - 1, DD=(v / pk - 1).min(), SR=x.mean() / x.std() * math.sqrt(252) if x.std() else 0, vol=x.std() * math.sqrt(252), jahre={k: a[1] / a[0] - 1 for k, a in J.items()}, uw=m, eq=eq, x=x)
def book_signals(D, tN=.20, tG=.20, tC=.20, nmix=2., capN=3., capG=2., capC=1.):   # drei Bausteine, Ziel-Volatilität je Baustein; N doppelt, weil im Mittel nur etwa die Hälfte der Teilsignale aktiv ist
    A = D.A; return {'N': sized(dip_mix(A['N']), A['N'], tN * nmix, capN), 'G': sized(trend_mix(A['G']), A['G'], tG, capG), 'C': sized(trend_mix(A['C']), A['C'], tC, capC)}
