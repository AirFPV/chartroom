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
const CTF=[['1d',4]];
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
function run(B,iv,mode,team,from,htf,ex){const st={htf,...(ex||{}),id:'t',sym:'x',tf:TFN[iv],mode,status:'running',capital:10000,equity:10000,peak:10000,trades:[],pos:null,bt:true,barMs:BM[iv],lastBar:B[from].t,team,fgAt:team?fgAt:undefined};
  step(st,B.concat([B[B.length-1]]),C,MODEL,B[B.length-1].t);const L=B[B.length-1];if(st.pos)closePos(st,L.c,L.t,'Ende',C);return st}
const agg={};
const BASE={trail:2};
const VAR=[['Basis 1 %',{}],['bis 1.5 % wenn Team einig',{conv:1.5}],['bis 2 % wenn Team einig',{conv:2}],['bis 3 % wenn Team einig',{conv:3}]];
for(const sym of CRYPTO)for(const [iv,pg] of CTF){const B0=await binance(sym,iv,pg);if(B0.length<1500)continue;
  const n=B0.length,seg={VAL:[B0.slice(0,Math.floor(n*.8)),Math.floor(n*.6)],TEST:[B0,Math.floor(n*.8)]};
  const cfg=iv==='4h'?{mode:'all',team:true,htf:300}:{mode:'strong',team:true,htf:0};const TUNE=iv==='4h'?{beAt:2,slx:2}:{beAt:2,noLearn:true};
  for(const [name,ex] of VAR)for(const [sg,[B,from]] of Object.entries(seg)){const k=iv+'|'+name+'|'+sg;
    const st=run(B,iv,cfg.mode,ex.team===false?false:cfg.team,from,cfg.htf,{...BASE,...TUNE,...ex});
    const a=agg[k]=agg[k]||{n:0,w:0,R:0,eq:[],coins:0};a.coins++;a.eq.push(st.equity/10000-1);{let e=1,pk=1,dd=0;for(const t of st.trades){e*=1+t.eff;pk=Math.max(pk,e);dd=Math.max(dd,1-e/pk)}a.dd=(a.dd||[]);a.dd.push(dd)}for(const t of st.trades){a.n++;if(t.eff>0)a.w++;a.R+=t.risk?t.eff/t.risk:0}}}
log('\nVAL = 60–80 %, TEST = letzte 20 % je Coin, gleiche Engine wie der Bot, Gebühren eingerechnet');
for(const [k,a] of Object.entries(agg)){const avg=a.eq.reduce((x,y)=>x+y,0)/a.eq.length*100,pos=a.eq.filter(x=>x>0).length;
  log(k.padEnd(36)+' Trades '+String(a.n).padStart(5)+' · WinRate '+(a.n?(a.w/a.n*100).toFixed(1):'-')+' % · Ø '+(a.n?(a.R/a.n).toFixed(3):'-')+' R · Summe '+a.R.toFixed(0)+' R · Ø Konto '+(avg>=0?'+':'')+avg.toFixed(2)+' % · im Plus '+pos+'/'+a.coins+' · Ø grösster Rückgang '+(a.dd.reduce((x,y)=>x+y,0)/a.dd.length*100).toFixed(2)+' % · schlimmster '+(Math.max(...a.dd)*100).toFixed(1)+' %')}
fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/team.txt',LOG.join('\n'));fs.writeFileSync('out/team.json',JSON.stringify(agg));
