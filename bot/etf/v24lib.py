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
