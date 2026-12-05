// Test: macht das Analyse-Team (Trend-, Risiko- und Stimmungsfilter) den echten Auto-Trader besser?
// Gleiche Engine wie der Bot (bot/engine.mjs), echte Binance-Daten, Fear & Greed Verlauf von alternative.me.
import fs from 'fs';
globalThis.window = globalThis;
await import('../core.js');
const C = globalThis.CR_CORE;
const MODEL = JSON.parse(fs.readFileSync(new URL('../model.json', import.meta.url)));
const { step, closePos } = await import('./engine.mjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const LOG=[];const log=m=>{LOG.push(m);console.log(m)};
const CRYPTO=process.env.SMOKE?['BTCUSDT','ETHUSDT']:['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','SUIUSDT','AAVEUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
const CTF=[['4h',15]];
async function binance(sym,iv,pages){
  let out=[],end=null;
  for(let p=0;p<pages;p++){let rows=null;
    for(const host of ['https://data-api.binance.vision','https://api.binance.com','https://api.binance.us']){
      try{const r=await fetch(host+'/api/v3/klines?symbol='+sym+'&interval='+iv+'&limit=1000'+(end?'&endTime='+end:''));if(!r.ok)continue;rows=await r.json();break}catch(e){}}
    if(!rows||!rows.length)break;
    out=rows.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4]})).concat(out);end=+rows[0][0]-1;if(rows.length<1000)break;await sleep(40)}
  return out}

let FG={};try{const r=await fetch('https://api.alternative.me/fng/?limit=0');const j=await r.json();for(const d of j.data)FG[new Date(+d.timestamp*1000).toISOString().slice(0,10)]=+d.value}catch(e){log('F&G nicht erreichbar')}
log('Fear & Greed Tage: '+Object.keys(FG).length);
const fgAt=t=>{const d=new Date(t-864e5).toISOString().slice(0,10);return FG[d]!=null?FG[d]:null};
const TFN={'1h':'1h','4h':'4h','1d':'1D'},BM={'1h':36e5,'4h':144e5,'1d':864e5};
function run(B,iv,mode,team,from,htf){const st={htf,id:'t',sym:'x',tf:TFN[iv],mode,status:'running',capital:10000,equity:10000,peak:10000,trades:[],pos:null,bt:true,barMs:BM[iv],lastBar:B[from].t,team,fgAt:team?fgAt:undefined};
  step(st,B.concat([B[B.length-1]]),C,MODEL,B[B.length-1].t);const L=B[B.length-1];if(st.pos)closePos(st,L.c,L.t,'Ende',C);return st}
const agg={};
for(const sym of CRYPTO)for(const [iv,pg] of CTF){const B=await binance(sym,iv,pg);if(B.length<1500)continue;const from=Math.floor(B.length*.8);
  for(const [mode,team,htf,name] of [['strong',true,0,'strong TEAM'],['strong',true,300,'strong TEAM+Trend50T'],['all',true,300,'all TEAM+Trend50T'],['strong',true,600,'strong TEAM+Trend100T']]){const k=iv+'|'+name;const st=run(B,iv,mode,team,from,htf);
    const a=agg[k]=agg[k]||{n:0,w:0,R:0,eq:[],coins:0};a.coins++;a.eq.push(st.equity/10000-1);a.days=(a.days||0)+(B[B.length-1].t-B[from].t)/864e5;for(const t of st.trades){a.n++;if(t.eff>0)a.w++;a.R+=t.risk?t.eff/t.risk:0}}}
log('\nTEST: letzte 20 % je Coin (ungesehen), gleiche Engine wie der Bot, Gebühren eingerechnet');
for(const [k,a] of Object.entries(agg)){const avg=a.eq.reduce((x,y)=>x+y,0)/a.eq.length*100,pos=a.eq.filter(x=>x>0).length;
  log(k.padEnd(26)+' Trades '+String(a.n).padStart(5)+' · WinRate '+(a.n?(a.w/a.n*100).toFixed(1):'-')+' % · Ø '+(a.n?(a.R/a.n).toFixed(3):'-')+' R · Ø Konto '+(avg>=0?'+':'')+avg.toFixed(2)+' % · Coins im Plus '+pos+'/'+a.coins)}
fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/team.txt',LOG.join('\n'));fs.writeFileSync('out/team.json',JSON.stringify(agg));
