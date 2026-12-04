// Test einer Trendfolge-Strategie (Ausbruch + Trendfilter + nachgezogener Stopp) auf denselben Binance-Daten.
// Parameter werden nur auf den ersten 60 % gewählt, geprüft auf den letzten 20 % (ungesehen). Ergebnis in R nach Gebühren.
import fs from 'fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const LOG=[];const log=m=>{LOG.push(m);console.log(m)};
const CRYPTO=process.env.SMOKE?['BTCUSDT','ETHUSDT']:['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','DOTUSDT','LTCUSDT','TRXUSDT','ATOMUSDT','NEARUSDT','UNIUSDT','BCHUSDT','ETCUSDT','XLMUSDT','FILUSDT','APTUSDT','ARBUSDT','OPUSDT','INJUSDT','SUIUSDT','AAVEUSDT','ALGOUSDT','ICPUSDT','HBARUSDT','VETUSDT','SANDUSDT','MANAUSDT','AXSUSDT','EGLDUSDT','THETAUSDT','SHIBUSDT','PEPEUSDT','TONUSDT','RUNEUSDT','GRTUSDT','CRVUSDT'];
const CTF=[['15m',20],['1h',20],['4h',15],['1d',4]];
async function binance(sym,iv,pages){
  let out=[],end=null;
  for(let p=0;p<pages;p++){let rows=null;
    for(const host of ['https://data-api.binance.vision','https://api.binance.com','https://api.binance.us']){
      try{const r=await fetch(host+'/api/v3/klines?symbol='+sym+'&interval='+iv+'&limit=1000'+(end?'&endTime='+end:''));if(!r.ok)continue;rows=await r.json();break}catch(e){}}
    if(!rows||!rows.length)break;
    out=rows.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4]})).concat(out);end=+rows[0][0]-1;if(rows.length<1000)break;await sleep(40)}
  return out}

const FEE=.001;
function atrArr(B,n=14){const a=new Array(B.length).fill(null);let s=0;for(let i=1;i<B.length;i++){const tr=Math.max(B[i].h-B[i].l,Math.abs(B[i].h-B[i-1].c),Math.abs(B[i].l-B[i-1].c));if(i<=n){s+=tr;if(i===n)a[i]=s/n}else a[i]=(a[i-1]*(n-1)+tr)/n}return a}
function sma(B,n){const a=new Array(B.length).fill(null);let s=0;for(let i=0;i<B.length;i++){s+=B[i].c;if(i>=n)s-=B[i-n].c;if(i>=n-1)a[i]=s/n}return a}
// Liefert Trades [{i0,i1,R}] im Bereich [from,to)
function backtest(B,P,from,to,pre){
  const {atr,ma}=pre,tr=[];let pos=null;
  for(let i=Math.max(from,P.ma+P.don+2);i<to;i++){const b=B[i];
    if(pos){const hit=pos.d>0?b.l<=pos.sl:b.h>=pos.sl;
      if(hit){const x=(pos.d>0?Math.min(b.o,pos.sl):Math.max(b.o,pos.sl));tr.push(fin(pos,x,i));pos=null}
      else{const nsl=pos.d>0?b.c-P.trail*atr[i]:b.c+P.trail*atr[i];if(pos.d>0?nsl>pos.sl:nsl<pos.sl)pos.sl=nsl}}
    if(!pos&&atr[i]&&ma[i]){let hi=-1e18,lo=1e18;for(let k=i-P.don;k<i;k++){if(B[k].h>hi)hi=B[k].h;if(B[k].l<lo)lo=B[k].l}
      const d=b.c>hi&&b.c>ma[i]?1:b.c<lo&&b.c<ma[i]&&P.short?-1:0;
      if(d){pos={d,e:b.c,i0:i,risk:P.stop*atr[i],sl:b.c-d*P.stop*atr[i]}}}}
  if(pos){tr.push(fin(pos,B[to-1].c,to-1))}
  return tr}
function fin(p,x,i){const gross=p.d*(x-p.e)/p.risk,fee=2*FEE*p.e/p.risk;return {i0:p.i0,i1:i,R:gross-fee,gross}}
const stats=tr=>{const n=tr.length,w=tr.filter(t=>t.R>0).length,sum=tr.reduce((a,t)=>a+t.R,0);let eq=0,pk=0,dd=0;for(const t of tr){eq+=t.R;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq)}return {n,win:n?+(w/n*100).toFixed(1):0,avgR:n?+(sum/n).toFixed(3):0,sumR:+sum.toFixed(1),maxDD:+dd.toFixed(1)}};
const series=[];
for(const sym of CRYPTO)for(const [iv,pg] of CTF){const B=await binance(sym,iv,pg);if(B.length<600)continue;series.push({sym,iv,B,pre:{atr:atrArr(B)}});}
log('Kursreihen: '+series.length+', Kerzen: '+series.reduce((a,s)=>a+s.B.length,0));
const GRID=[];for(const don of [20,55,100])for(const ma of [100,200])for(const stop of [2,3])for(const trail of [3,4,5])for(const short of [true,false])GRID.push({don,ma,stop,trail,short});
const res={};
for(const iv of CTF.map(x=>x[0])){const S=series.filter(s=>s.iv===iv);if(!S.length)continue;
  for(const s of S)for(const m of [100,200])s.pre['ma'+m]=sma(s.B,m);
  let best=null,bS=-1e9;const rows=[];
  for(const P of GRID){let all=[];for(const s of S){const n=s.B.length;all=all.concat(backtest(s.B,P,0,Math.floor(n*.6),{atr:s.pre.atr,ma:s.pre['ma'+P.ma]}))}
    const st=stats(all);rows.push([P,st]);const sc=st.n>=30?st.avgR*Math.sqrt(st.n):-1e9;if(sc>bS){bS=sc;best=P}}
  const run=(P,a,b)=>{let all=[];for(const s of S){const n=s.B.length;all=all.concat(backtest(s.B,P,Math.floor(n*a),Math.floor(n*b),{atr:s.pre.atr,ma:s.pre['ma'+P.ma]}))}return stats(all)};
  const tr=run(best,0,.6),va=run(best,.6,.8),te=run(best,.8,1);
  // Robustheit: Anteil der Gitter-Varianten, die im Test im Plus sind
  let pos=0;for(const P of GRID){if(run(P,.8,1).avgR>0)pos++}
  res[iv]={best,train:tr,val:va,test:te,gridPositiveInTest:pos+'/'+GRID.length};
  log('\n['+iv+'] beste Parameter (nur Training): '+JSON.stringify(best));
  log('  Training: '+JSON.stringify(tr));log('  Validierung: '+JSON.stringify(va));log('  TEST: '+JSON.stringify(te));log('  Varianten im Test im Plus: '+pos+'/'+GRID.length)}
fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/strat.json',JSON.stringify(res,null,1));fs.writeFileSync('out/strat.txt',LOG.join('\n'));
