// Chart Room Auto-Trader (Paper-Trading mit Spielgeld) – läuft alle ~5 Min. auf GitHub Actions.
// Zustand: Datei state/bots/<id>.json (Branch bot-state) + MQTT retained "lumsnap-chartroom/v1/bots/<id>/state".
import fs from 'fs';
import mqtt from 'mqtt';
import { step, stepMulti, sig, TFS } from './engine.mjs';
import { getNews } from './news.mjs';
globalThis.window = globalThis;
await import('../core.js');
const C = globalThis.CR_CORE;
const MODEL = JSON.parse(fs.readFileSync(new URL('../model.json', import.meta.url)));
const PFX = 'lumsnap-chartroom/v1/bots/';
const BROKERS = ['mqtts://broker.emqx.io:8883', 'mqtts://broker.hivemq.com:8883'];
const BN = { '5m': '5m', '15m': '15m', '1h': '1h', '4h': '4h', '1D': '1d' };
const DIR = 'state/bots';
fs.mkdirSync(DIR, { recursive: true });
const okId = s => typeof s === 'string' && /^[a-z0-9]{12,32}$/.test(s);
let changed = false;

// ---- MQTT: alle Bot-Zustände einsammeln ----
const clients = [];
const fromMqtt = {};
await Promise.all(BROKERS.map(url => new Promise(res => {
  const cl = mqtt.connect(url, { clientId: 'crbot_' + Math.random().toString(36).slice(2, 10), connectTimeout: 8000, reconnectPeriod: 0 });
  const done = () => res();
  cl.on('connect', () => { clients.push(cl); cl.subscribe(PFX + '+/state', { qos: 1 }); setTimeout(done, 4000); });
  cl.on('message', (t, b) => {
    const id = t.slice(PFX.length).split('/')[0]; if (!okId(id)) return;
    try { const m = JSON.parse(b.toString()); if (m && typeof m === 'object' && (!fromMqtt[id] || (m.rev || 0) > (fromMqtt[id].rev || 0))) fromMqtt[id] = m; } catch (e) {}
  });
  cl.on('error', () => {}); setTimeout(done, 9000);
})));
console.log('Broker verbunden:', clients.length, '· Bots per MQTT:', Object.keys(fromMqtt).length);

const ids = new Set(Object.keys(fromMqtt));
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.json') && okId(f.slice(0, -5))) ids.add(f.slice(0, -5));

async function klines(sym, tf) {
  for (const host of ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us']) {
    try {
      const r = await fetch(`${host}/api/v3/klines?symbol=${sym}&interval=${BN[tf]}&limit=500`);
      if (!r.ok) continue; const j = await r.json(); if (!Array.isArray(j) || !j.length) continue;
      return j.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] }));
    } catch (e) {}
  }
  return null;
}
let NEWS = null;
try { let SEEN = {}; try { SEEN = JSON.parse(fs.readFileSync('state/news-seen.json', 'utf8')) } catch (e) {}
  NEWS = await getNews(Date.now(), SEEN); if (NEWS) { fs.writeFileSync('state/news-seen.json', JSON.stringify(NEWS.seen)); delete NEWS.seen; for (const cl of clients) cl.publish('lumsnap-chartroom/v1/news', JSON.stringify(NEWS), { qos: 1, retain: true }); fs.writeFileSync('state/news.json', JSON.stringify(NEWS)); changed = true; console.log('News:', NEWS.level, NEWS.coins.join(','), NEWS.summary); } } catch (e) { console.log('News-Fehler', e.message); }
let FG = null;
try { const r = await fetch('https://api.alternative.me/fng/?limit=1'); const j = await r.json(); FG = +j.data[0].value; if (!(FG >= 0 && FG <= 100)) FG = null; } catch (e) {}
console.log('Fear & Greed:', FG);
for (const id of ids) {
  let file = null; try { file = JSON.parse(fs.readFileSync(`${DIR}/${id}.json`)); } catch (e) {}
  const mq = fromMqtt[id];
  let st = !file ? mq : !mq ? file : ((mq.rev || 0) >= (file.rev || 0) ? mq : file);
  if (!st || typeof st !== 'object') continue;
  if (!Array.isArray(st.trades)) st.trades = [];
  const before = sig(st);
  if (FG != null && st.status === 'running') st.fg = FG;
  if (NEWS && st.status === 'running') st.news = { level: NEWS.level, coins: NEWS.coins, at: NEWS.at, blocks: NEWS.blocks || [] };
  if (NEWS && st.status === 'running') st.newsIdeas = NEWS.ideas || [];
  if (st.status === 'running' && st.multi && TFS[st.tf] && Array.isArray(st.syms)) {
    const data = {}; let got = 0;
    for (const s of st.syms.slice(0, 60)) if (/^[A-Z0-9]{3,12}USDT$/.test(s)) { data[s] = await klines(s, st.tf); if (data[s]) got++; }
    if (got) { stepMulti(st, data, C, MODEL); delete st.note } else st.note = 'Kursdaten nicht erreichbar';
    st.checked = Date.now();
  } else if (st.status === 'running' && TFS[st.tf] && /^[A-Z0-9]{3,12}USDT$/.test(st.sym || '')) {
    const all = await klines(st.sym, st.tf);
    if (all) { step(st, all, C, MODEL); delete st.note } else st.note = 'Kursdaten nicht erreichbar';
    st.checked = Date.now();
  }
  if (sig(st) !== before || !file) {
    st.rev = (st.rev || 0) + 1;
    // nur schreiben, wenn sich der Zustand im MQTT inzwischen nicht geändert hat (z. B. Stopp gedrückt)
    if (mq && fromMqtt[id] !== mq) { console.log(id, 'zwischenzeitlich geändert – übersprungen'); continue; }
    fs.writeFileSync(`${DIR}/${id}.json`, JSON.stringify(st));
    for (const cl of clients) cl.publish(PFX + id + '/state', JSON.stringify(st), { qos: 1, retain: true });
    changed = true;
    console.log(id, st.sym, st.tf, st.status, 'Trades:', st.trades.length, 'Position:', st.pos ? (st.pos.side > 0 ? 'LONG' : 'SHORT') : '-');
  } else if (st.status === 'running') {
    // nur Prüfzeit aktualisieren (ohne Commit)
    for (const cl of clients) cl.publish(PFX + id + '/state', JSON.stringify(st), { qos: 1, retain: true });
  }
}
if (changed) fs.writeFileSync('state/.changed', '1');
await new Promise(r => setTimeout(r, 1500));
for (const cl of clients) cl.end(true);
process.exit(0);
