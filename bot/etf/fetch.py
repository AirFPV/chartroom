"""Lädt Tageskurse (Eröffnung, Schluss, bereinigter Schluss) von Yahoo nach DATA/*.json und schreibt Prüfsummen."""
import json, os, time, hashlib, datetime as dt, urllib.request, urllib.parse
from pathlib import Path
from zoneinfo import ZoneInfo
D = Path(os.environ.get('DATA', 'data')); D.mkdir(parents=True, exist_ok=True); man = {}
for s in ['QQQ', '^NDX', 'SPY', 'IWM', 'EFA', 'GLD', 'GC=F', 'IEF', 'VFITX', '^IRX', '^GSPC', '^RUT']:
    for k in range(8):
        try:
            u = f"https://query{1 + k % 2}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(s)}?period1=852076800&period2={int(time.time())}&interval=1d&events=div%2Csplit"
            j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))['chart']['result'][0]; break
        except Exception as e: print(s, e); time.sleep(5 * (k + 1))
    else: raise SystemExit('Keine Daten: ' + s)
    tz = ZoneInfo(j['meta']['exchangeTimezoneName']); q = j['indicators']['quote'][0]; a = j['indicators'].get('adjclose', [{}])[0].get('adjclose') or q['close']
    rows = {dt.datetime.fromtimestamp(t, tz).date().isoformat(): [o or c, c, x] for t, o, c, x in zip(j['timestamp'], q['open'], q['close'], a) if c and x}
    txt = json.dumps([[d, *v] for d, v in sorted(rows.items())]); f = D / (s.replace('^', '_').replace('=', '_') + '.json'); f.write_text(txt)
    ds = sorted(rows); jumps = [(b, round(rows[b][2] / rows[c][2] - 1, 3)) for c, b in zip(ds, ds[1:]) if abs(rows[b][2] / rows[c][2] - 1) > .13 and s != '^IRX']
    man[s] = dict(von=ds[0], bis=ds[-1], tage=len(ds), sha256=hashlib.sha256(txt.encode()).hexdigest(), spruenge=jumps); print(s, man[s])
    time.sleep(1)
Path(os.environ.get('OUT', 'out')).mkdir(parents=True, exist_ok=True)
json.dump(man, open(Path(os.environ.get('OUT', 'out')) / 'daten.json', 'w'), indent=1)
