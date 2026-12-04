// Grosses Training des Lernmodells auf GitHub-Servern (Node). Holt jahrelange Kursdaten von Binance,
// trainiert, prüft ehrlich auf ungesehenen Daten und vergleicht mit dem bisherigen Modell.
import fs from 'fs';
globalThis.window = globalThis;
await import('../core.js');
const {PAT,H,MINN,detect,ctxAt,tfGroup,decide,FEATS,featVec,outcome,predict,MAXH,TP,SL}=globalThis.CR_CORE;
const OLD=JSON.parse(fs.readFileSync(new URL('../model.json',import.meta.url)));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LOG=[];const log=m=>{LOG.push(m);console.log(m)};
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
function inc(obj,key,win,ret){const v=obj[key]||(obj[key]=[0,0,0]);v[0]++;if(win)v[1]++;v[2]+=ret}
function addCells(cells,cls,tfg,k,tr,rb,win,ret){for(const key of [[cls,tfg,k,tr,rb],[cls,tfg,k,tr],[cls,k,tr,rb],[cls,k,tr],[cls,k],['*',k]])inc(cells,key.join('|'),win,ret)}
// Lernt aus einer Liste von Reihen; part: 'train' (erste 70 %), 'all'
function learn(series,part){
  const cells={},base={};let occN=0;
  for(const s of series){const R=s.R,n=R.n,cut=part==='train'?Math.floor(n*.7):n;
    for(const o of R.occ){if(o.i+H>=cut)continue;const {tr,rb}=ctxAt(R,o.i),ret=PAT[o.k].d*(R.C[o.i+H]-R.C[o.i])/R.C[o.i]*100;addCells(cells,s.cls,s.tfg,o.k,tr,rb,ret>0,ret);occN++}
    for(let i=50;i+H<cut;i+=2){const {tr,rb}=ctxAt(R,i),ret=(R.C[i+H]-R.C[i])/R.C[i]*100;inc(base,[s.cls,s.tfg,tr,rb].join('|'),ret>0,ret);inc(base,[s.cls,tr,rb].join('|'),ret>0,ret)}}
  for(const v of Object.values(cells))v[2]=+v[2].toFixed(3);for(const v of Object.values(base))v[2]=+v[2].toFixed(3);
  return {cells,base,occN}}
// Prüft auf den letzten 30 % (nie gesehen)
function evaluate(model,series){
  const res={signals:0,hits:0,ret:0,occ:0,occWin:0,long:[0,0],short:[0,0],perPat:{}};
  for(const s of series){const R=s.R,n=R.n,cut=Math.floor(n*.7);
    for(const o of R.occ){if(o.i<cut||o.i+H>=n)continue;const r=PAT[o.k].d*(R.C[o.i+H]-R.C[o.i]);res.occ++;if(r>0)res.occWin++;
      const pp=res.perPat[o.k]||(res.perPat[o.k]=[0,0]);pp[0]++;if(r>0)pp[1]++}
    const seen=new Set();
    for(const o of R.occ){if(o.i<cut||o.i+H>=n||seen.has(o.i))continue;seen.add(o.i);
      const d=decide(model,s.cls,s.tfg,R,o.i);if(!d.dir)continue;const ret=d.dir*(R.C[o.i+H]-R.C[o.i])/R.C[o.i]*100;
      res.signals++;if(ret>0)res.hits++;res.ret+=ret;const b=d.dir>0?res.long:res.short;b[0]++;if(ret>0)b[1]++}}
  return res}

// Gebühren in R: 2 × 0.1 % vom Einsatz, bezogen auf die Stoppdistanz
const FEE=.001;
function buildSets(series){
  const sets={train:[],val:[],test:[]};
  for(const s of series){const R=s.R,B=s.B,n=R.n,b1=Math.floor(n*.6),b2=Math.floor(n*.8);
    for(let i=60;i+MAXH<n;i+=2){
      const part=i+MAXH<b1?'train':(i>=b1&&i+MAXH<b2)?'val':i>=b2?'test':null;if(!part)continue;
      const x=featVec(R,B,i,s.cls,s.tfg);if(!x)continue;const oL=outcome(B,R,i,1),oS=outcome(B,R,i,-1);if(!oL||!oS)continue;
      const fR=2*FEE/(SL*R.atr[i]/R.C[i]);
      const ks=[];for(let j=i-2;j<=i;j++)if(R.byBar[j])ks.push(...R.byBar[j]);
      sets[part].push({x:Float64Array.from(x),oL,oS,fR,ks,tf:s.iv})}}
  return sets}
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
// Stufen wie im Bot: stark (über Schwelle), schwach (über weak), sonst abwarten. R jeweils nach Gebühren.
function tierOf(lr,s){const pL=predict(lr.long,s.x),pS=predict(lr.short,s.x);
  if(pL>=lr.th.long&&pL>=pS)return [1,'strong'];if(pS>=lr.th.short&&pS>pL)return [-1,'strong'];
  if(lr.weak&&Math.max(pL,pS)>=lr.weak.th)return [pL>=pS?1:-1,'weak'];return [pL>=pS?1:-1,'wait']}
function tiers(lr,set){const T={strong:[0,0,0,0],weak:[0,0,0,0],wait:[0,0,0,0]};
  for(const s of set){const [d,t]=tierOf(lr,s),o=d>0?s.oL:s.oS,a=T[t];a[0]++;a[1]+=o.win;a[2]+=o.R;a[3]+=o.R-s.fR}
  const out={};for(const k in T){const a=T[k];out[k]={share:+(a[0]/set.length*100).toFixed(1),hit:a[0]?+(a[1]/a[0]*100).toFixed(1):0,avgR:a[0]?+(a[2]/a[0]).toFixed(3):0,netR:a[0]?+(a[3]/a[0]).toFixed(3):0,n:a[0]}}return out}
// Schwellen auf Validierung, jetzt nach Gebühren: Ø netto-R × Wurzel(Anzahl)
function pickTh(m,val){
  const pL=val.map(s=>predict(m.long,s.x)),pS=val.map(s=>predict(m.short,s.x)),minN=Math.max(500,Math.round(val.length*.015)),maxN=Math.round(val.length*.12);
  const best=(p,key)=>{let bt=1.01,bS=0;for(let th=.30;th<=.90;th+=.0025){let n=0,R=0;for(let i=0;i<val.length;i++)if(p[i]>=th){n++;R+=val[i][key].R-val[i].fR}
      if(n<minN||n>maxN)continue;const avg=R/n,sc=avg*Math.sqrt(n);if(avg>.06&&sc>bS){bS=sc;bt=+th.toFixed(4)}}return bt};
  return {long:best(pL,'oL'),short:best(pS,'oS')}}
function pickWeak(lr,val){let best=null,bS=-1e9;
  for(let th=.30;th<=Math.min(lr.th.long,lr.th.short);th+=.0025){const t=tiers({...lr,weak:{th}},val).weak;if(t.n<val.length*.1||t.netR<.02)continue;const sc=t.netR*Math.sqrt(t.n);if(sc>bS){bS=sc;best=+th.toFixed(4)}}
  return best}

const t0=Date.now();const series=[];let bars=0;
for(const sym of CRYPTO)for(const [iv,pg] of CTF){const B=await binance(sym,iv,pg);if(B.length<600){log('– '+sym+' '+iv+': zu wenig Daten ('+B.length+')');continue}
  const R=detect(B);series.push({sym,iv,cls:'crypto',tfg:tfGroup(iv),R,B});bars+=B.length;log(sym+' '+iv+': '+B.length+' Kerzen, '+R.occ.length+' Muster')}
const occTotal=series.reduce((a,s)=>a+s.R.occ.length,0);
log('\nTotal: '+series.length+' Kursreihen, '+bars+' Kerzen, '+occTotal+' Musterfunde ('+Math.round((Date.now()-t0)/1000)+' s)');
const tr=learn(series,'train');const ev=evaluate({cells:tr.cells,base:tr.base,th:.55},series);const all=learn(series,'all');
const sets=buildSets(series);for(const s of series){delete s.B}
log('Beispiele: Training '+sets.train.length+' · Validierung '+sets.val.length+' · Test '+sets.test.length);
const long=fitLR(sets.train,'oL',6);log('Long-Modell fertig');const short=fitLR(sets.train,'oS',6);log('Short-Modell fertig');
const m={long,short},th=pickTh(m,sets.val),lrNew={feats:FEATS,long,short,th,TP,SL,MAXH};
const wk=pickWeak(lrNew,sets.val);if(wk)lrNew.weak={th:wk};
log('Schwellen: Long '+th.long+' · Short '+th.short+' · schwach '+wk);
const newT=tiers(lrNew,sets.test),oldT=tiers(OLD.lr,sets.test);
const f=t=>'stark '+t.strong.n+' ('+t.strong.share+' %) Treffer '+t.strong.hit+' % Ø '+t.strong.avgR+' R / netto '+t.strong.netR+' R · schwach '+t.weak.n+' Treffer '+t.weak.hit+' % netto '+t.weak.netR+' R · abwarten netto '+t.wait.netR+' R';
log('\nTEST (ungesehen, '+sets.test.length+' Situationen):');log('NEU: '+f(newT));log('ALT: '+f(oldT));
// pro Zeitrahmen
const byTf={};for(const iv of CTF.map(x=>x[0])){const ss=sets.test.filter(s=>s.tf===iv);if(ss.length)byTf[iv]={n:ss.length,neu:tiers(lrNew,ss),alt:tiers(OLD.lr,ss)}}
for(const [iv,o] of Object.entries(byTf))log('  '+iv+': NEU stark netto '+o.neu.strong.netR+' R ('+o.neu.strong.n+') · ALT stark netto '+o.alt.strong.netR+' R ('+o.alt.strong.n+')');
const sumNet=t=>t.strong.netR*t.strong.n+t.weak.netR*t.weak.n;
const better=newT.strong.netR>oldT.strong.netR&&sumNet(newT)>sumNet(oldT);
log('\nErgebnis: '+(better?'NEUES MODELL IST BESSER':'altes Modell bleibt (neues nicht besser)'));
const model={...OLD,v:2,trained:new Date().toISOString().slice(0,10),series:series.length,bars,occ:occTotal,occTrained:all.occN,
  markets:{crypto:CRYPTO.filter(s=>series.some(x=>x.sym===s)),stocks:OLD.markets&&OLD.markets.stocks||[]},
  test:{occ:ev.occ,occWin:ev.occWin,signals:ev.signals,hits:ev.hits,avgRet:+(ev.ret/ev.signals||0).toFixed(4),long:ev.long,short:ev.short,perPat:ev.perPat},
  cells:all.cells,base:all.base,lr:lrNew,
  tiers:{source:'Krypto, letzte 20 % je Kursreihe (ungesehen), '+sets.test.length+' Situationen, R inkl. Gebühren als netR',strong:newT.strong,weak:newT.weak,wait:newT.wait},
  samples:{train:sets.train.length,val:sets.val.length,test:sets.test.length}};
fs.mkdirSync('out',{recursive:true});
fs.writeFileSync('out/model.json',JSON.stringify(model));
fs.writeFileSync('out/report.json',JSON.stringify({better,newT,oldT,byTf,th,weak:wk,samples:model.samples,series:series.length,bars,secs:Math.round((Date.now()-t0)/1000)},null,1));
fs.writeFileSync('out/log.txt',LOG.join('\n'));

// ---------- Experiment: eigenes Modell pro Zeitrahmen, Schwellen nach Gebühren ----------
function pickTh2(m,val,minFrac){
  const pL=val.map(s=>predict(m.long,s.x)),pS=val.map(s=>predict(m.short,s.x)),minN=Math.max(150,Math.round(val.length*minFrac)),maxN=Math.round(val.length*.2);
  const best=(p,key)=>{let bt=1.01,bS=0,bA=0;for(let th=.20;th<=.95;th+=.0025){let n=0,R=0;for(let i=0;i<val.length;i++)if(p[i]>=th){n++;R+=val[i][key].R-val[i].fR}
      if(n<minN||n>maxN)continue;const avg=R/n,sc=avg*Math.sqrt(n);if(avg>.03&&sc>bS){bS=sc;bt=+th.toFixed(4);bA=avg}}return bt};
  return {long:best(pL,'oL'),short:best(pS,'oS')}}
const per={};
for(const iv of CTF.map(x=>x[0])){
  const trn=sets.train.filter(s=>s.tf===iv),val=sets.val.filter(s=>s.tf===iv),tst=sets.test.filter(s=>s.tf===iv);if(trn.length<2000)continue;
  const L=fitLR(trn,'oL',8),S=fitLR(trn,'oS',8),th2=pickTh2({long:L,short:S},val,.005),lr2={feats:FEATS,long:L,short:S,th:th2,TP,SL,MAXH};
  const wk2=(()=>{let best=null,bS=-1e9;for(let th=.25;th<=Math.min(th2.long,th2.short);th+=.0025){const t=tiers({...lr2,weak:{th}},val).weak;if(t.n<val.length*.05||t.netR<.02)continue;const sc=t.netR*Math.sqrt(t.n);if(sc>bS){bS=sc;best=+th.toFixed(4)}}return best})();
  if(wk2)lr2.weak={th:wk2};
  const vT=tiers(lr2,val),tT=tiers(lr2,tst);per[iv]={lr:lr2,val:vT,test:tT,n:{train:trn.length,val:val.length,test:tst.length}};
  log('\n['+iv+'] Training '+trn.length+' · Schwellen L '+th2.long+' S '+th2.short+' schwach '+wk2);
  log('  Validierung: '+f(vT));log('  TEST:        '+f(tT))}
fs.writeFileSync('out/pertf.json',JSON.stringify(per));
fs.writeFileSync('out/log.txt',LOG.join('\n'));
