"""V21 – Backtest laut PREREG-V21.md. Aufruf: python v21.py dev | holdout | info   (Daten: DATA/*.json aus fetch.py)"""
import json, math, sys, os, datetime as dt
import numpy as np
from pathlib import Path
HERE = Path(__file__).resolve().parent
OUT = Path(os.environ.get('OUT', 'out')); DATA = Path(os.environ.get('DATA', 'data'))

# ---------- Daten ----------
def raw(sym):
    d = json.loads((DATA / (sym.replace('^', '_').replace('=', '_') + '.json')).read_text())
    return {r[0]: r[1:] for r in d}            # Datum -> [O, C, Adj]

def series(main, proxy, days):
    """Gibt O_adj, C_adj, C_roh auf dem Kalender `days`. Vor Beginn von main: proxy, renditeverkettet, O = C."""
    m = raw(main); first = min(m); O, C, R = [], [], []; last = None
    px = raw(proxy) if proxy else {}
    k = kr = 1.0
    if proxy:
        common = min(d for d in m if d in px and d >= first)
        k = m[common][2] / px[common][2]; kr = m[common][1] / px[common][2]
    for d in days:
        if d >= first and d in m:
            o, c, a = m[d]; last = (o * a / c, a, c)
        elif d < first and d in px:
            a = px[d][2]; last = (a * k, a * k, a * kr)
        elif last: last = (last[1], last[1], last[2])     # fehlender Kurs: letzter Schluss
        v = last or (np.nan,) * 3
        O.append(v[0]); C.append(v[1]); R.append(v[2])
    return np.array(O), np.array(C), np.array(R)

class Mkt:
    def __init__(s, core='QQQ', coreproxy='^NDX', end='2026-12-22'):
        cal = sorted(d for d in raw('SPY') if '1998-01-01' <= d <= end)   # SPY-Tage = NYSE-Kalender
        s.days = [dt.date.fromisoformat(d) for d in cal]; n = len(cal)
        s.P = {'Q': series(core, coreproxy, cal), 'G': series('GLD', 'GC=F', cal), 'B': series('IEF', 'VFITX', cal)}
        irx = raw('^IRX'); r = []; last = 0.
        for d in cal:
            if d in irx: last = irx[d][1] / 100
            r.append(last)
        s.rf = np.array(r)
        s.week = [i == n - 1 or s.days[i + 1].isocalendar()[:2] != s.days[i].isocalendar()[:2] for i in range(n)]
        s._sma = {}; s._vol = {}
    def sma(s, a, n, col=1):
        if (a, n, col) not in s._sma:
            x = s.P[a][col]; out = np.full(len(x), np.nan); ok = np.where(~np.isnan(x))[0]
            if len(ok) >= n:
                f = ok[0]; cs = np.concatenate([[0], np.cumsum(x[f:])]); out[f + n - 1:] = (cs[n:] - cs[:-n]) / n
            s._sma[a, n, col] = out
        return s._sma[a, n, col]
    def vol(s, a, n=20, col=1):
        if (a, n, col) not in s._vol:
            lr = np.diff(np.log(s.P[a][col]), prepend=np.nan); out = np.full(len(lr), np.nan)
            for i in range(n, len(lr)): out[i] = lr[i - n + 1:i + 1].std() * math.sqrt(252)
            s._vol[a, n, col] = out
        return s._vol[a, n, col]

# ---------- Regeln: Zielgewichte am Schluss i, nur Daten bis i ----------
DEF = dict(sma=200, lens=(100, 150, 200, 250), target=.20, band=.10, rsma=200)
def above(M, a, n, i, col=1):
    m = M.sma(a, n, col)[i]; return not math.isnan(m) and M.P[a][col][i] > m

def h1(M, i, cur, p):                                      # V20-H1, Signale auf unbereinigten Schlusskursen
    if not above(M, 'Q', p['sma'], i, 2): return 0.
    w = min(1., p['target'] / max(M.vol('Q', 20, 2)[i], 1e-9))
    if cur == 0: return w
    return w if M.week[i] and abs(w - cur) > p['band'] else cur

def ens(M, i, p):
    vote = sum(above(M, 'Q', n, i) for n in p['lens']) / len(p['lens'])
    return vote * min(1., p['target'] / max(M.vol('Q')[i], 1e-9))

def reserve(M, i, wq, p):
    r = 1 - wq; return {'G': r / 2 if above(M, 'G', p['rsma'], i) else 0., 'B': r / 2 if above(M, 'B', p['rsma'], i) else 0.}

def target(name, M, i, cur, p, first):
    if name == 'Halten': return {'Q': 1.}
    if name == 'V13': return {'Q': 1. if above(M, 'Q', 200, i, 2) else 0.}
    if name == 'Drittel': return {'Q': 1/3, 'G': 1/3, 'B': 1/3} if first else cur
    if name == 'H1': return {'Q': h1(M, i, cur.get('Q', 0.), p)}
    if name == 'A':
        q = h1(M, i, cur.get('Q', 0.), p); t = {'Q': q, **reserve(M, i, q, p)}
        if q == cur.get('Q', 0.) and not M.week[i]: return cur
    elif name == 'B':
        if not (M.week[i] or first): return cur
        t = {'Q': ens(M, i, p)}
    elif name == 'C':
        if not (M.week[i] or first): return cur
        q = ens(M, i, p); t = {'Q': q, **reserve(M, i, q, p)}
    else: raise ValueError(name)
    ch = any(abs(t[a] - cur.get(a, 0.)) > p['band'] or (t[a] > 0) != (cur.get(a, 0.) > 0) for a in t)
    return t if ch else cur

# ---------- Simulation ----------
def sim(name, M, d0, d1, capital=1000., fix=.35, pct=.0002, delay=0, small=False, interest=False, **over):
    p = {**DEF, **over}; ids = [i for i, d in enumerate(M.days) if d0 <= d.isoformat() <= d1]
    AS = ('Q', 'G', 'B'); q = dict.fromkeys(AS, 0.); cash = capital; cur = {}; pend = []; eq = []; expo = []; orders = 0; cost = 0.; tr = []; op = {}
    def fee(x): return max(.01, .01 * x) if small else fix + pct * x
    # Entscheidung am Schluss vor dem ersten Tag, damit alle Varianten gleich starten
    t = target(name, M, ids[0] - 1, cur, p, True); cur = dict(t); pend.append((delay, dict(t)))
    for k, i in enumerate(ids):
        if interest and k: cash *= 1 + max(M.rf[i - 1], 0) * (M.days[i] - M.days[ids[k - 1]]).days / 365
        while pend and pend[0][0] <= k:
            tg = pend.pop(0)[1]; O = {a: M.P[a][0][i] for a in AS}
            V = cash + sum(q[a] * O[a] for a in AS if q[a])
            dv = {a: tg.get(a, 0.) * V - (q[a] * O[a] if q[a] else 0.) for a in AS}
            for a in sorted(AS, key=lambda a: dv[a]):       # zuerst verkaufen
                x = dv[a]; full = tg.get(a, 0.) == 0 and q[a] > 0
                if not full and abs(x) < .005 * V: continue
                if x > 0:
                    x = min(x, (min(cash / 1.01, cash - .01) if small else (cash - fix) / (1 + pct)))
                    if x <= 0: continue
                c = fee(abs(x)); q[a] = 0. if full else q[a] + x / O[a]; cash -= x + c; cost += c; orders += 1
                if q[a] > 0 and a not in op: op[a] = (M.days[i], O[a])
                if full: e = op.pop(a); tr.append((a, e[0], M.days[i], O[a] / e[1] - 1))
        C = {a: M.P[a][1][i] for a in AS}; V = cash + sum(q[a] * C[a] for a in AS if q[a])
        assert cash > -1e-6, (name, M.days[i], cash)
        eq.append(V); expo.append([q[a] * C[a] / V if q[a] else 0. for a in AS])
        if k < len(ids) - 1:
            t = target(name, M, i, cur, p, False)
            if t != cur: cur = dict(t); pend.append((k + 1 + delay, dict(t)))
    for a, e in op.items(): tr.append((a, e[0], M.days[ids[-1]], M.P[a][1][ids[-1]] / e[1] - 1))
    return dict(days=[M.days[i] for i in ids], eq=np.array(eq), expo=np.array(expo), orders=orders, cost=cost, trades=tr, start=capital, rf=np.array([M.rf[i] for i in ids]))

def metrics(r):
    v = np.concatenate([[r['start']], r['eq']]); x = v[1:] / v[:-1] - 1; D = r['days']
    yrs = (D[-1] - D[0]).days / 365.25; cagr = (v[-1] / v[0]) ** (1 / yrs) - 1
    pk = np.maximum.accumulate(v); dd = v / pk - 1; under = run = 0
    for z in dd: run = run + 1 if z < 0 else 0; under = max(under, run)
    Y = {}; prev = v[0]
    for d, e in zip(D, r['eq']): Y.setdefault(d.year, [prev, e])[1] = e; prev = e
    Y = {y: a[1] / a[0] - 1 for y, a in Y.items()}; sd = x.std(); w = [t[3] for t in r['trades']]
    g = sum(z for z in w if z > 0); l = -sum(z for z in w if z < 0); ex = r['expo'].mean(0)
    return dict(CAGR=cagr, DD=dd.min(), Sharpe=x.mean() / sd * 252 ** .5, SharpeRf=(x - r['rf'] / 252).mean() / sd * 252 ** .5, Sortino=x.mean() / math.sqrt(np.mean(np.minimum(x, 0) ** 2)) * 252 ** .5,
                Calmar=cagr / -dd.min(), Vola=sd * 252 ** .5, UnterWasserTage=under, Orders=r['orders'], Kosten=r['cost'], Trades=len(w), Treffer=sum(z > 0 for z in w) / len(w) if w else 0,
                PF=g / l if l else None, QQQ=ex[0], Gold=ex[1], Anleihen=ex[2], SchlechtestesJahr=min(Y.values()), Ende=v[-1], Jahre=Y, _x=x)

NAMES = ['Halten', 'V13', 'Drittel', 'H1', 'A', 'B', 'C']
SC = {'Basis': {}, 'Stress': dict(fix=.70, pct=.001, delay=1), 'Zins': dict(interest=True), '50USD': dict(capital=50., small=True)}
def pub(m): return {k: (round(float(v), 5) if isinstance(v, (float, np.floating)) else {str(y): round(float(z), 4) for y, z in v.items()} if k == 'Jahre' else v) for k, v in m.items() if k[0] != '_'}
def table(M, names, per):
    res = {}
    for n in names:
        for pn, (a, b) in per.items():
            for s, kw in SC.items():
                r = sim(n, M, a, b, **kw); m = metrics(r); res[f'{n}|{pn}|{s}'] = pub(m)
                if s == 'Basis': res[f'{n}|{pn}|Kurve'] = [[d.isoformat(), round(float(e), 2)] for d, e in list(zip(r['days'], r['eq']))[::5]]
                print(f"{n:8}{pn:10}{s:7}CAGR {m['CAGR']*100:6.2f}%  DD {m['DD']*100:7.2f}%  Sharpe {m['Sharpe']:5.2f}  Calmar {m['Calmar']:5.2f}  QQQ/Gold/Anl {m['QQQ']*100:3.0f}/{m['Gold']*100:2.0f}/{m['Anleihen']*100:2.0f}%  Orders {m['Orders']:4}  Kosten {m['Kosten']:7.2f}  schl. Jahr {m['SchlechtestesJahr']*100:6.1f}%")
    return res
DEV = {'2016-2026': ('2016-01-04', '2026-12-22'), '2016-2020': ('2016-01-04', '2020-12-31'), '2021-2026': ('2021-01-04', '2026-12-22')}
HOLD = {'2000-2015': ('2000-01-03', '2015-12-31'), '2000-2007': ('2000-01-03', '2007-12-31'), '2008-2015': ('2008-01-02', '2015-12-31')}

if __name__ == '__main__':
    mode = sys.argv[1]; OUT.mkdir(parents=True, exist_ok=True); M = Mkt()
    if mode == 'dev':
        res = table(M, NAMES, DEV); h = res['H1|2016-2026|Basis']; ok = {}
        for n in 'ABC':
            m = res[f'{n}|2016-2026|Basis']
            ok[n] = dict(DD=m['DD'] >= -.20, Sharpe=m['Sharpe'] >= h['Sharpe'], H1=res[f'{n}|2016-2020|Basis']['CAGR'] > 0, H2=res[f'{n}|2021-2026|Basis']['CAGR'] > 0, Stress=res[f'{n}|2016-2026|Stress']['CAGR'] > 0)
        adm = [n for n in 'ABC' if all(ok[n].values())]; win = max(adm, key=lambda n: res[f'{n}|2016-2026|Basis']['CAGR']) if adm else None
        res['Auswahl'] = dict(Pruefung=ok, zulaessig=adm, Gewinner=win); print('Auswahl', json.dumps(res['Auswahl']))
    elif mode == 'holdout':
        win = json.loads((HERE / 'WAHL.json').read_text())['Gewinner']
        res = table(M, ['Halten', 'V13', 'Drittel', 'H1', win], {**HOLD, '2000-2026': ('2000-01-03', '2026-12-22')})
        a, b, s = (res[f'{n}|2000-2015|{c}'] for n, c in ((win, 'Basis'), ('H1', 'Basis'), (win, 'Stress')))
        t = dict(CAGR=a['CAGR'] > b['CAGR'], Sharpe=a['Sharpe'] > b['Sharpe'], DD=a['DD'] >= b['DD'], Stress=s['CAGR'] > 0)
        res['Urteil'] = dict(Gewinner=win, Pruefung=t, bestanden=all(t.values())); print('Urteil', json.dumps(res['Urteil']))
    json.dump(res, open(OUT / f'{mode}.json', 'w'), default=lambda o: bool(o) if isinstance(o, np.bool_) else float(o))
