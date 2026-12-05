// Ehrlicher Walk-Forward-Test für den 1D-Bot: Für jedes Jahr wird NUR mit Daten davor trainiert und dann
// mit der echten Bot-Engine auf diesem Jahr gehandelt. Varianten: aktuelles Modell, neu trainiert, neu + Funding Rates.
import fs from 'fs';
import { execSync } from 'child_process';
globalThis.window = globalThis;
await import('../core.js');
const C = globalThis.CR_CORE;
const { FEATS, featVec, outcome, predict, detect, TP, SL, MAXH } = C;
const OLD = JSON.parse(fs.readFileSync(new URL('../model.json', import.meta.url)));
const { step, closePos } = await import('./engine.mjs');
const LOG = []; const log = m => { LOG.push(m); console.log(m) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const COINS = process.env.SMOKE ? ['BTCUSDT','ETHUSDT','SOLUSDT'] : ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','SUIUSDT','AAVEUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
async function daily(sym) { let out = [], end = null;
  for (let p = 0; p < 4; p++) { let rows = null;
    for (const h of ['https://data-api.binance.vision', 'https://api.binance.com']) { try { const r = await fetch(h + '/api/v3/klines?symbol=' + sym + '&interval=1d&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) continue; rows = await r.json(); break } catch (e) {} }
    if (!rows || !rows.length) break; out = rows.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4] })).concat(out); end = +rows[0][0] - 1; if (rows.length < 1000) break; await sleep(40) }
  return out }
// Funding Rates (Perpetual Futures) aus dem öffentlichen Binance-Archiv, als Tagesdurchschnitt
fs.mkdirSync('/tmp/fr', { recursive: true });
async function funding(sym) { const fsym = sym === 'SHIBUSDT' ? '1000SHIBUSDT' : sym === 'PEPEUSDT' ? '1000PEPEUSDT' : sym; const day = {};
  const months = []; for (let y = 2019; y <= 2026; y++) for (let m = 1; m <= 12; m++) { if (y === 2026 && m > 11) break; months.push(y + '-' + String(m).padStart(2, '0')) }
  for (let k = 0; k < months.length; k += 12) { await Promise.all(months.slice(k, k + 12).map(async ym => {
    try { const r = await fetch('https://data.binance.vision/data/futures/um/monthly/fundingRate/' + fsym + '/' + fsym + '-fundingRate-' + ym + '.zip'); if (!r.ok) return;
      const f = '/tmp/fr/' + fsym + ym + '.zip'; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); const csv = execSync('unzip -p ' + f).toString();
      for (const line of csv.split('\n')) { const a = line.split(','); const t = +a[0]; if (!t) continue; const v = +a[a.length - 1]; const d = new Date(t).toISOString().slice(0, 10); (day[d] = day[d] || []).push(v) } } catch (e) {} })) }
  const out = {}; for (const d in day) out[d] = day[d].reduce((a, b) => a + b, 0) / day[d].length; return out }
let FG = {}; try { const r = await fetch('https://api.alternative.me/fng/?limit=0'); const j = await r.json(); for (const d of j.data) FG[new Date(+d.timestamp * 1000).toISOString().slice(0, 10)] = +d.value } catch (e) {}
const fgAt = t => { const d = new Date(t - 864e5).toISOString().slice(0, 10); return FG[d] != null ? FG[d] : null };
const EXT = ['fund3', 'fund30', 'fundz'];
let BTCUP = {};
const series = []; let nFund = 0;
for (const sym of COINS) { const B = await daily(sym); if (B.length < 400) continue; const R = detect(B); const F = await funding(sym); const has = Object.keys(F).length > 30; if (has) nFund++;
  const dv = B.map(b => F[new Date(b.t - 864e5).toISOString().slice(0, 10)]); // Funding bis Vortag (kein Blick in die Zukunft)
  R.ext = B.map((b, i) => { const w = k => { const a = dv.slice(Math.max(0, i - k + 1), i + 1).filter(v => v != null); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null };
    const f3 = w(3), f30 = w(30); if (f3 == null || f30 == null) return [0, 0, 0]; const c = v => Math.max(-5, Math.min(5, v)); return [c(f3 * 1e4), c(f30 * 1e4), c((f3 - f30) * 1e4)] });
  series.push({ sym, B, R, has }); log(sym + ': ' + B.length + ' Tage, Funding ' + (has ? Object.keys(F).length + ' Tage' : 'keine')) }
log('Coins: ' + series.length + ', mit Funding: ' + nFund);
{ const b = series.find(x => x.sym === 'BTCUSDT'); let sum = 0; b.B.forEach((x, i) => { sum += x.c; if (i >= 200) sum -= b.B[i - 200].c; if (i >= 199) BTCUP[x.t] = x.c > sum / 200 }); }
const btcUpAt = t => { const v = BTCUP[t - 864e5]; return v == null ? null : v };
function fitLR(set,key,epochs){
  const N=set.length,d=set[0].x.length,mu=new Array(d).fill(0),sd=new Array(d).fill(0);
  for(const s of set)for(let k=0;k<d;k++)mu[k]+=s.x[k]/N;
  for(const s of set)for(let k=0;k<d;k++)sd[k]+=(s.x[k]-mu[k])**2/N;for(let k=0;k<d;k++)sd[k]=Math.sqrt(sd[k])||1;
  const w=new Array(d).fill(0);let b=0;const mw=new Array(d).fill(0),vw=new Array(d).fill(0);let mb=0,vb=0,t=0;
  const lr=.005,b1=.9,b2=.999,eps=1e-8,l2=1e-4,BS=1024,idx=[...Array(N).keys()];
  for(let ep=0;ep<epochs;ep++){
    for(let i=N-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
    for(let st=0;st<N;st+=BS){const gw=new Array(d).fill(0);let gb=0,m=0;
      for(let q=st;q<Math.min(N,st+BS);q++){const s=set[idx[q]];let z=b;for(let k=0;k<d;k++)z+=w[k]*(s.x[k]-mu[k])/sd[k];
        const p=1/(1+Math.exp(-z)),e=p-s[key].win;for(let k=0;k<d;k++)gw[k]+=e*(s.x[k]-mu[k])/sd[k];gb+=e;m++}
      t++;for(let k=0;k<d;k++){const g=gw[k]/m+l2*w[k];mw[k]=b1*mw[k]+(1-b1)*g;vw[k]=b2*vw[k]+(1-b2)*g*g;w[k]-=lr*(mw[k]/(1-b1**t))/(Math.sqrt(vw[k]/(1-b2**t))+eps)}
      const g=gb/m;mb=b1*mb+(1-b1)*g;vb=b2*vb+(1-b2)*g*g;b-=lr*(mb/(1-b1**t))/(Math.sqrt(vb/(1-b2**t))+eps)}}
  const r=v=>+v.toFixed(5);return {w:w.map(r),b:r(b),mu:mu.map(r),sd:sd.map(r)}}

const FEE = .001;
function samples(withExt, tEnd, tStart = 0) { const out = [];
  for (const s of series) for (let i = 60; i + MAXH < s.B.length; i++) { const t = s.B[i].t; if (t < tStart || s.B[i + MAXH].t >= tEnd) continue;
    let x = featVec(s.R, s.B, i, 'crypto', 'day'); if (!x) continue; if (withExt) x = x.concat(s.R.ext[i]);
    const oL = outcome(s.B, s.R, i, 1), oS = outcome(s.B, s.R, i, -1); if (!oL || !oS) continue;
    out.push({ t, x: Float64Array.from(x), oL, oS, fR: 2 * FEE / (SL * s.R.atr[i] / s.R.C[i]) }) } return out }
function pickTh(m, val) { const pL = val.map(s => predict(m.long, s.x)), pS = val.map(s => predict(m.short, s.x)), minN = Math.max(60, Math.round(val.length * .01)), maxN = Math.round(val.length * .2);
  const best = (p, key) => { let bt = 1.01, bS = 0; for (let th = .2; th <= .95; th += .0025) { let n = 0, R = 0; for (let i = 0; i < val.length; i++) if (p[i] >= th) { n++; R += val[i][key].R - val[i].fR }
    if (n < minN || n > maxN) continue; const avg = R / n, sc = avg * Math.sqrt(n); if (avg > .03 && sc > bS) { bS = sc; bt = +th.toFixed(4) } } return bt };
  return { long: best(pL, 'oL'), short: best(pS, 'oS') } }
function trainModel(withExt, yearStart) { const all = samples(withExt, yearStart).sort((a, b) => a.t - b.t); if (all.length < 3000) return null; const cut = Math.floor(all.length * .8);
  // Zeitlich trennen: die jüngsten 20 % (nach Datum) als Validierung
  const tr = all.slice(0, cut), va = all.slice(cut);
  const L = fitLR(tr, 'oL', 8), S = fitLR(tr, 'oS', 8), th = pickTh({ long: L, short: S }, va);
  const lr = { feats: FEATS, long: L, short: S, th, TP, SL, MAXH }; if (withExt) lr.ext = EXT; return { ...OLD, lr } }
// Samples sind nach Coin sortiert – für eine zeitliche Validierung nach Datum sortieren:
const _s = samples; 
function runYear(model, y0, y1, extra, rec) { const res = { n: 0, w: 0, R: 0, eq: [] };
  for (const s of series) { const i0 = s.B.findIndex(b => b.t >= y0); if (i0 < 250) continue; let i1 = s.B.findIndex(b => b.t >= y1); if (i1 < 0) i1 = s.B.length; if (i1 - i0 < 20) continue;
    const B = s.B.slice(0, i1); const st = { id: 't', sym: s.sym, tf: '1D', mode: 'strong', status: 'running', capital: 10000, equity: 10000, peak: 10000, trades: [], pos: null, bt: true, barMs: 864e5, lastBar: B[i0 - 1].t, team: true, fgAt, trail: 2, beAt: 2, noLearn: true, conv: 2, ...(extra || {}) };
    const Rr = detect(B); if (model.lr.ext) Rr.ext = s.R.ext.slice(0, i1);
    // Engine nutzt detect intern; Funding-Features über einen kleinen Umweg einspeisen:
    const origDetect = C.detect; C.detect = (bars) => { const r = origDetect(bars); if (model.lr.ext) r.ext = s.R.ext.slice(0, bars.length); return r };
    step(st, B.concat([B[B.length - 1]]), C, model, B[B.length - 1].t); C.detect = origDetect;
    const L = B[B.length - 1]; if (st.pos) closePos(st, L.c, L.t, 'Ende', C);
    res.eq.push(st.equity / 10000 - 1); for (const t of st.trades) { if (rec) rec.push({ d: Math.round((t.t1 - t.t0) / 864e5), m: new Date(t.t1).toISOString().slice(0, 7), e: +t.eff.toFixed(5), r: t.risk ? +(t.eff / t.risk).toFixed(3) : 0 }); res.n++; if (t.eff > 0) res.w++; res.R += t.risk ? t.eff / t.risk : 0 } }
  return res }
const fmtR = (name, r) => name.padEnd(28) + ' Trades ' + String(r.n).padStart(4) + ' · WinRate ' + (r.n ? (r.w / r.n * 100).toFixed(1) : '-') + ' % · Ø ' + (r.n ? (r.R / r.n).toFixed(3) : '-') + ' R · Summe ' + r.R.toFixed(0) + ' R · Ø Konto/Coin ' + (r.eq.length ? (r.eq.reduce((a, b) => a + b, 0) / r.eq.length * 100).toFixed(2) : '-') + ' % · im Plus ' + r.eq.filter(v => v > 0).length + '/' + r.eq.length;
const tot = {}; const REC = { bear: [], p1: [], p2: [], p3: [] };
for (let y = 2021; y <= 2026; y++) { const y0 = Date.UTC(y, 0, 1), y1 = Date.UTC(y + 1, 0, 1); log('\n=== Jahr ' + y + ' (Training nur mit Daten vor ' + y + ') ===');
  const m = trainModel(false, y0); if (!m) { log('zu wenig Daten'); continue }
  for (const [name, ex, rk] of [['Swing (jetzt)', { bear: true, btcUpAt }, 'bear'], ['Position: Trail 3, bis 120 T.', { bear: true, btcUpAt, trail: 3, maxh: 120, beAt: 3 }, 'p1'], ['Position: Trail 4, bis 180 T.', { bear: true, btcUpAt, trail: 4, maxh: 180, beAt: 3, slx: 2.5 }, 'p2'], ['Position: Trail 5, bis 250 T.', { bear: true, btcUpAt, trail: 5, maxh: 250, beAt: 4, slx: 3 }, 'p3']]) { const r = runYear(m, y0, y1, ex, REC[rk]); log(fmtR(name, r)); const T = tot[name] = tot[name] || { n: 0, w: 0, R: 0, eq: [] }; T.n += r.n; T.w += r.w; T.R += r.R; T.eq.push(...r.eq) } }
log('\n=== Summe 2021–2026 ==='); for (const [k, r] of Object.entries(tot)) log(fmtR(k, r));
for (const [k, a] of Object.entries(REC)) if (a.length) { const ds = a.map(x => x.d).sort((x, y) => x - y); log(k + ': Haltedauer Median ' + ds[ds.length >> 1] + ' Tage, längster ' + ds[ds.length - 1] + ' Tage'); }
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/wf-trades.json', JSON.stringify(REC));
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/wf.txt', LOG.join('\n'));
