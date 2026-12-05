/* Chart Room – Mustererkennung und Signal-Modell.
   Wird von index.html (live) und train.html (Training) gleich verwendet,
   damit das Training exakt dieselben Muster sieht wie die Seite. */
(function(){
const PAT={bEng:{n:'Bullish Engulfing',d:1,s:'BE'},sEng:{n:'Bearish Engulfing',d:-1,s:'BE'},ham:{n:'Hammer',d:1,s:'H'},star:{n:'Shooting Star',d:-1,s:'SS'},
  gx:{n:'Golden Cross (MA20/50)',d:1,s:'GC'},dx:{n:'Death Cross (MA20/50)',d:-1,s:'DC'},bo:{n:'Ausbruch über 20-Kerzen-Hoch',d:1,s:'AB'},bd:{n:'Bruch unter 20-Kerzen-Tief',d:-1,s:'BR'},
  db:{n:'Doppelboden',d:1,s:'DB'},dt:{n:'Doppeltop',d:-1,s:'DT'},rsiU:{n:'RSI dreht aus überverkauft',d:1,s:'RSI'},rsiD:{n:'RSI dreht aus überkauft',d:-1,s:'RSI'},
  tws:{n:'Drei weisse Soldaten',d:1,s:'3W'},tbc:{n:'Drei schwarze Krähen',d:-1,s:'3K'}};
const H=10,MINN=30;

// B: Array von {o,h,l,c}. Liefert Indikatoren und alle Musterfunde.
function detect(B){
  const n=B.length,C=B.map(b=>b.c);
  const ma=k=>{const o=new Array(n).fill(null);let s=0;for(let i=0;i<n;i++){s+=C[i];if(i>=k)s-=C[i-k];if(i>=k-1)o[i]=s/k}return o};
  const m20=ma(20),m50=ma(50),rsi=new Array(n).fill(null),atr=new Array(n).fill(null);
  let ga=0,la=0,a=0;
  for(let i=1;i<n;i++){const d=C[i]-C[i-1],g=Math.max(d,0),l=Math.max(-d,0),b=B[i],tr=Math.max(b.h-b.l,Math.abs(b.h-C[i-1]),Math.abs(b.l-C[i-1]));
    if(i<=14){ga+=g/14;la+=l/14;a+=tr/14}else{ga=(ga*13+g)/14;la=(la*13+l)/14;a=(a*13+tr)/14}
    if(i>=14){rsi[i]=la===0?100:100-100/(1+ga/la);atr[i]=a}}
  const occ=[],lastAt={},add=(k,i,from)=>{if(lastAt[k]!=null&&i-lastAt[k]<6)return;lastAt[k]=i;occ.push({k,i,from:from==null?i:from})};
  for(let i=1;i<n;i++){
    const b=B[i],p=B[i-1],body=Math.abs(b.c-b.o),pb=Math.abs(p.c-p.o),rng=b.h-b.l||1e-9,up=b.h-Math.max(b.o,b.c),dn=Math.min(b.o,b.c)-b.l,at=atr[i]||rng,bb=Math.max(body,at*.05);
    if(p.c<p.o&&b.c>b.o&&b.o<=p.c&&b.c>=p.o&&body>pb*1.1&&body>at*.5)add('bEng',i,i-1);
    if(p.c>p.o&&b.c<b.o&&b.o>=p.c&&b.c<=p.o&&body>pb*1.1&&body>at*.5)add('sEng',i,i-1);
    if(m20[i]&&b.c<m20[i]&&dn>=bb*2.2&&up<=bb*.7&&rng>at*.8)add('ham',i);
    if(m20[i]&&b.c>m20[i]&&up>=bb*2.2&&dn<=bb*.7&&rng>at*.8)add('star',i);
    if(m50[i]&&m50[i-1]){if(m20[i-1]<=m50[i-1]&&m20[i]>m50[i])add('gx',i,i-5);if(m20[i-1]>=m50[i-1]&&m20[i]<m50[i])add('dx',i,i-5)}
    if(i>=21){let hh=-Infinity,ll=Infinity;for(let j=i-20;j<i;j++){if(B[j].h>hh)hh=B[j].h;if(B[j].l<ll)ll=B[j].l}
      if(b.c>hh&&p.c<=hh)add('bo',i,i-20);if(b.c<ll&&p.c>=ll)add('bd',i,i-20)}
    if(rsi[i]!=null&&rsi[i-1]!=null){if(rsi[i-1]<30&&rsi[i]>=30)add('rsiU',i,i-3);if(rsi[i-1]>70&&rsi[i]<=70)add('rsiD',i,i-3)}
    if(i>=3&&atr[i]){const t=[B[i-2],p,b];
      if(t.every(x=>x.c>x.o&&x.c-x.o>atr[i]*.5)&&t[1].c>t[0].c&&t[2].c>t[1].c&&(i<4||B[i-3].c<=B[i-3].o))add('tws',i,i-2);
      if(t.every(x=>x.c<x.o&&x.o-x.c>atr[i]*.5)&&t[1].c<t[0].c&&t[2].c<t[1].c&&(i<4||B[i-3].c>=B[i-3].o))add('tbc',i,i-2)}
  }
  // Doppelboden/-top: Wendepunkt wird erst K Kerzen später bestätigt (kein Blick in die Zukunft)
  const K=3,lows=[],highs=[];
  for(let q=K;q<n-K;q++){let lo=true,hi=true;for(let j=q-K;j<=q+K;j++){if(j===q)continue;if(B[j].l<B[q].l)lo=false;if(B[j].h>B[q].h)hi=false}if(lo)lows.push(q);if(hi)highs.push(q)}
  const dbl=(pts,key,dir)=>{for(let x=1;x<pts.length;x++){const q1=pts[x-1],q2=pts[x];if(q2-q1<5||q2-q1>60)continue;
    const p1=dir>0?B[q1].l:B[q1].h,p2=dir>0?B[q2].l:B[q2].h,tol=Math.max((atr[q2]||0)*.8,p1*.004);if(Math.abs(p1-p2)>tol)continue;
    let neck=dir>0?-Infinity:Infinity;for(let j=q1+1;j<q2;j++)neck=dir>0?Math.max(neck,B[j].h):Math.min(neck,B[j].l);
    if(dir>0&&neck-p1<tol*1.5||dir<0&&p1-neck<tol*1.5)continue;
    for(let k=Math.max(q2+K,q2+1);k<Math.min(n,q2+25);k++){if(dir>0?C[k]>neck:C[k]<neck){add(key,k,q1);break}if(dir>0?B[k].l<Math.min(p1,p2)-tol:B[k].h>Math.max(p1,p2)+tol)break}}};
  dbl(lows,'db',1);dbl(highs,'dt',-1);
  occ.sort((x,y)=>x.i-y.i);
  const byBar=new Array(n);for(const o of occ)(byBar[o.i]||(byBar[o.i]=[])).push(o.k);
  return {C,m20,m50,rsi,atr,occ,n,byBar};
}
function ctxAt(R,i){const c=R.C[i],m20=R.m20[i],m50=R.m50[i],r=R.rsi[i];
  const tr=m50==null||m20==null?'side':(c>m50&&m20>m50?'up':(c<m50&&m20<m50?'down':'side'));
  const rb=r==null?'mid':r<35?'low':r>65?'high':'mid';return {tr,rb}}
const tfGroup=tf=>/^(1d|1D|1day|1w)$/.test(tf)?'day':'intra';
function cell(model,cls,tfg,k,tr,rb){
  if(!model)return null;
  const keys=[[cls,tfg,k,tr,rb],[cls,tfg,k,tr],[cls,k,tr,rb],[cls,k,tr],[cls,k],['*',k]].map(a=>a.join('|'));
  for(const key of keys){const v=model.cells[key];if(v&&v[0]>=MINN)return {n:v[0],p:v[1]/v[0],avg:v[2]/v[0],key}}
  return null}
// Signal an Kerze i: frische Muster (letzte 3 Kerzen) + Marktlage -> Wahrscheinlichkeit für steigenden Kurs nach H Kerzen
function decide(model,cls,tfg,R,i){
  const {tr,rb}=ctxAt(R,i),est=[];
  const bk=[cls,tfg,tr,rb].join('|'),bk2=[cls,tr,rb].join('|');const base=model&&(model.base[bk]&&model.base[bk][0]>=MINN?model.base[bk]:model.base[bk2]);
  if(base&&base[0]>=MINN)est.push({pUp:base[1]/base[0],w:1,n:base[0],src:'base'});
  const fresh=R.occ.filter(o=>o.i<=i&&o.i>=i-2);
  for(const o of fresh){const c=cell(model,cls,tfg,o.k,tr,rb);if(!c)continue;const pUp=PAT[o.k].d>0?c.p:1-c.p;est.push({pUp,w:2,n:c.n,k:o.k,p:c.p,avg:c.avg,src:'pattern'})}
  let sw=0,s=0;for(const e of est){s+=e.pUp*e.w;sw+=e.w}
  const pUp=sw?s/sw:.5,hasPat=est.some(e=>e.src==='pattern');
  const th=model&&model.th||.55;
  const dir=hasPat&&pUp>=th?1:hasPat&&pUp<=1-th?-1:0;
  return {pUp,dir,est,tr,rb,fresh,hasPat}}

// ---------- Lernmodell: Merkmale, Trade-Ergebnis, Vorhersage ----------
const PK=Object.keys(PAT);
const FEATS=PK.map(k=>'pat_'+k).concat(['trend_up','trend_down','rsi','rsi_lt30','rsi_gt70','c_m20','m20_m50','ret5','ret20','to_high20','from_low20','atr_pct','body','wick_up','wick_dn','crypto','daily','pat_balance','bull_in_up','bear_in_down']);
const clip=v=>Math.max(-10,Math.min(10,v));
function featVec(R,B,i,cls,tfg){
  const at=R.atr[i];if(!at||R.m50[i]==null||i<21)return null;
  const c=R.C[i],x=[],has={};
  for(let j=Math.max(0,i-2);j<=i;j++)if(R.byBar[j])for(const k of R.byBar[j])has[k]=1;
  let bull=0,bear=0;for(const k of PK){x.push(has[k]?1:0);if(has[k]){if(PAT[k].d>0)bull++;else bear++}}
  const {tr}=ctxAt(R,i),r=R.rsi[i];
  x.push(tr==='up'?1:0,tr==='down'?1:0,r/100,r<30?1:0,r>70?1:0);
  x.push(clip((c-R.m20[i])/at),clip((R.m20[i]-R.m50[i])/at),clip((c-R.C[i-5])/at),clip((c-R.C[i-20])/at));
  let hh=-Infinity,ll=Infinity;for(let j=i-20;j<i;j++){if(B[j].h>hh)hh=B[j].h;if(B[j].l<ll)ll=B[j].l}
  x.push(clip((hh-c)/at),clip((c-ll)/at),Math.min(10,at/c*100));
  const b=B[i];x.push(clip((b.c-b.o)/at),clip((b.h-Math.max(b.o,b.c))/at),clip((Math.min(b.o,b.c)-b.l)/at));
  x.push(cls==='crypto'?1:0,tfg==='day'?1:0,bull-bear,bull*(tr==='up'?1:0),bear*(tr==='down'?1:0));
  return x}
// Trade ab Schlusskurs i: Ziel 2 ATR, Stopp 1.5 ATR, max. 20 Kerzen. Stopp zählt zuerst, wenn beides in derselben Kerze.
const TP=2,SL=1.5,MAXH=20;
function outcome(B,R,i,dir){
  const c=R.C[i],at=R.atr[i];if(!at||i+MAXH>=B.length)return null;const tp=c+dir*TP*at,sl=c-dir*SL*at;
  for(let j=i+1;j<=i+MAXH;j++){const b=B[j];if(dir>0?b.l<=sl:b.h>=sl)return {win:0,R:-1};if(dir>0?b.h>=tp:b.l<=tp)return {win:1,R:TP/SL}}
  return {win:0,R:dir*(R.C[i+MAXH]-c)/(SL*at)}}
function predict(m,x){let z=m.b;for(let k=0;k<x.length;k++)z+=m.w[k]*(x[k]-m.mu[k])/(m.sd[k]||1);return 1/(1+Math.exp(-z))}
function signal(model,R,B,i,cls,tfg){
  if(!model||!model.lr)return null;let x=featVec(R,B,i,cls,tfg);if(!x)return null;
  if(model.lr.ext)x=x.concat(R.ext&&R.ext[i]?R.ext[i]:model.lr.ext.map(()=>0));
  const lr=model.lr,pL=predict(lr.long,x),pS=predict(lr.short,x);let dir=0;
  let tier=null;
  if(pL>=lr.th.long&&pL>=pS){dir=1;tier='stark'}else if(pS>=lr.th.short&&pS>pL){dir=-1;tier='stark'}
  else if(lr.weak&&Math.max(pL,pS)>=lr.weak.th){dir=pL>=pS?1:-1;tier='schwach'}
  const c=R.C[i],at=R.atr[i];
  return {pL,pS,dir,tier,x,entry:c,stop:dir?c-dir*SL*at:null,target:dir?c+dir*TP*at:null,atr:at}}


// ---------- Risiko-Management + Selbsteinschätzung des Auto-Traders ----------
// Grundrisiko 1 % des Kapitals pro Trade (Verlust, wenn der Stopp greift), angepasst nach Signalstärke und eigener Lage.
const RISK={base:.008,min:.002,max:.01,maxSize:1,dd1:.05,dd2:.10,dayLoss:.02,streak:2,fee:.001};
function lossStreak(tr){let k=0;for(let i=tr.length-1;i>=0&&tr[i].pnl<=0;i--)k++;return k}
function riskAssess(st,model,now){
  now=now||Date.now();const tr=st.trades||[],cap=st.capital||10000,eq=st.equity||cap,peak=Math.max(st.peak||cap,eq),dd=1-eq/peak;
  const reasons=[];let mult=1,mode='normal';
  if(st.noPause){ // v2: keine modellabhängige Selbsteinschätzung; nur harter Not-Aus über den Rückgang vom Höchststand
    const ddNow=1-eq/Math.max(st.peak||cap,eq);if(st.ddStop){if(ddNow>=st.ddStop)st.halted=true;else if(st.halted&&ddNow<st.ddStop-.05)st.halted=false}
    if(st.halted)return {mode:'pause',mult:0,dd:ddNow,reasons:['Not-Aus: Rückgang '+(ddNow*100).toFixed(1)+' % ≥ '+(st.ddStop*100).toFixed(0)+' % – keine neuen Trades, bis er unter '+((st.ddStop-.05)*100).toFixed(0)+' % fällt']};
    return {mode:'normal',mult:1,dd:ddNow,reasons:['Festes Risiko, Not-Aus ab '+((st.ddStop||0)*100).toFixed(0)+' % Rückgang']}}
  if(st.pauseUntil&&now<st.pauseUntil){return {mode:'pause',mult:0,dd,reasons:[st.pauseWhy||'Pause'],until:st.pauseUntil}}
  if(st.pauseUntil&&now>=st.pauseUntil){st.pauseUntil=null;if(st.legacyPause)st.peak=eq;else st.ddFloor=dd;st.resumed=now}
  const dd2=1-eq/Math.max(st.peak||cap,eq);
  const day=tr.filter(t=>now-t.t1<864e5).reduce((a,t)=>a+(t.eff!=null?t.eff:t.pnl),0);
  if(day<=-RISK.dayLoss)return {mode:'pause',mult:0,dd,reasons:['Tagesverlust '+(day*100).toFixed(1)+' % – Limit '+(RISK.dayLoss*100).toFixed(0)+' % erreicht'],setPause:now+864e5};
  if(st.ddFloor!=null&&dd2<RISK.dd1)st.ddFloor=null;
  if(dd2>=Math.max(RISK.dd2,(st.ddFloor||0)+.05))return {mode:'pause',mult:0,dd,reasons:['Drawdown '+(dd2*100).toFixed(1)+' % – Schutzpause 24 Std.'],setPause:now+864e5};
  if(st.ddFloor!=null){mult*=.5;reasons.push('Nach Verlustpause: halbes Risiko, bis der Rückgang unter '+(RISK.dd1*100).toFixed(0)+' % fällt')}
  if(dd2>=RISK.dd1){mult*=.5;reasons.push('Drawdown '+(dd2*100).toFixed(1)+' % → Risiko halbiert')}
  if(st.resumed&&now-st.resumed<864e5){mult*=.5;reasons.push('Nach der Pause: erst einmal mit halbem Risiko')}
  const ls=lossStreak(tr);if(ls>=RISK.streak){mult*=.5;reasons.push(ls+' Verluste in Folge → Risiko halbiert')}
  const last=tr.slice(-10);if(last.length>=10){const wr=last.filter(t=>t.pnl>0).length/10;const exp=model&&model.tiers?model.tiers.weak.hit/100:.43;
    if(wr<exp-.15){mult*=.7;reasons.push('Letzte 10 Trades schlechter als erwartet ('+Math.round(wr*100)+' %) → vorsichtiger')}
    else if(wr>exp+.1&&dd<.03){mult*=1.15;reasons.push('Läuft besser als erwartet ('+Math.round(wr*100)+' %) → leicht mehr Risiko')}}
  if(mult<1)mode='vorsichtig';
  if(!reasons.length)reasons.push('Alles im Rahmen');
  return {mode,mult,dd,reasons}}
// Wie viel riskieren? Abhängig von Signalstärke (Testergebnis der Stufe), Sicherheit des Modells und Volatilität.
function riskSize(sig,st,model,assess,price,lr){
  if(!sig||!sig.dir||!assess||assess.mode==='pause')return null;
  const tier=model&&model.tiers?model.tiers[sig.tier==='stark'?'strong':'weak']:null,expR=tier?tier.avgR:.1;
  const p=sig.dir>0?sig.pL:sig.pS,th=model&&model.lr?(sig.dir>0?model.lr.th.long:model.lr.th.short):.45;
  let f=RISK.base*Math.max(.25,Math.min(1.5,expR/.15))*(1+Math.max(-.3,Math.min(.3,(p-th)*3)))*assess.mult;
  if(st&&st.fixedRisk)f=st.fixedRisk*assess.mult;
  const why=st&&st.fixedRisk?['Festes Risikobudget '+(st.fixedRisk*100).toFixed(2)+' % × Lage '+assess.mult.toFixed(2)]:[(sig.tier==='stark'?'starkes':'schwaches')+' Signal (Test Ø '+(expR>=0?'+':'')+expR.toFixed(2)+' R)','Chance '+Math.round(p*100)+' %'];
  if(lr&&lr.mult!==1){f*=lr.mult;why.push('Selbstlernen: Risiko ×'+lr.mult.toFixed(2))}
  let cap=RISK.max;
  // Überzeugung: stimmen Modell, Trend und Risiko-Agent überein, darf er mehr riskieren (bis st.conv × 1 %)
  if(st&&st.conv>1&&sig.conv>=2){const k=sig.conv>=3?st.conv:1+(st.conv-1)/2;f*=k;cap=RISK.max*k;why.push('Team einig ('+sig.conv+'/3) → Risiko ×'+k.toFixed(2))}
  f=Math.max(RISK.min,Math.min(cap,f));
  // harte Grenze: Verlust beim Stopp inkl. beider Gebühren = höchstens f (max. 1 % des Kapitals)
  const stopDist=SL*sig.atr/price;let size=f/(stopDist+2*RISK.fee);
  if(size>RISK.maxSize){size=RISK.maxSize;f=size*(stopDist+2*RISK.fee);why.push('Einsatz auf 100 % des Kapitals begrenzt')}
  return {risk:+f.toFixed(4),size:+size.toFixed(4),why}}
// Ergebnis eines Trades bezogen aufs Kapital (Einsatz-Anteil × Kursbewegung − Gebühren)
const tradeEff=(side,size,e,x)=>size*(side*(x-e)/e)-2*RISK.fee*size;

// ---------- Selbstlernen: Regeln, die der Bot aus seinen eigenen Trades ableitet ----------
const rOf=t=>{const e=t.eff!=null?t.eff:t.pnl;return t.risk?e/t.risk:(e>0?1:-1)};
function learn(st,model,now){
  now=now||Date.now();const tr=(st.trades||[]).filter(t=>t.why!=='Gestoppt'),testR=model&&model.tiers?model.tiers.strong.avgR:.2;
  const own=tr.map(rOf),n=own.length,sum=own.reduce((a,b)=>a+b,0),prior=8,blended=(testR*prior+sum)/(prior+n);
  const l5=own.slice(-5),avg5=l5.length?l5.reduce((a,b)=>a+b,0)/l5.length:0,ls=lossStreak(tr);
  const notes=[];let onlyStrong=false,margin=0,pause=null;
  if(ls>=1){onlyStrong=true;notes.push('Letzter Trade verloren → bis zum nächsten Gewinn nur starke Signale')}
  if(ls>=2){margin=.03*Math.min(3,ls-1);notes.push(ls+' Verluste in Folge → verlangt '+Math.round(margin*100)+' % mehr Sicherheit')}
  if(l5.length>=5&&avg5<0){onlyStrong=true;margin=Math.max(margin,.03);notes.push('Letzte 5 Trades im Minus (Ø '+avg5.toFixed(2)+' R) → strenger')}
  const mult=+Math.max(.5,Math.min(1.2,blended/testR)).toFixed(2);
  if(n)notes.push('Eigene Bilanz: '+n+' Trades, Ø '+(sum/n>=0?'+':'')+(sum/n).toFixed(2)+' R → Risiko-Faktor '+mult.toFixed(2));
  if(n>=8&&blended<0){pause=now+12*36e5;notes.push('Strategie bringt gerade nichts → 12 Std. Pause')}
  if(!notes.length)notes.push('Noch keine eigenen Trades – startet vorsichtig mit Testwerten');
  return {onlyStrong,margin,mult,pause,blended:+blended.toFixed(3),n,notes}}
// Prüft vor jedem Einstieg, ob der Trade die gelernten Regeln und Schutzfilter erfüllt.
function accept(sig,R,bars,i,st,model,lr){
  if(!sig||!sig.dir)return {ok:false,why:'Kein Signal'};
  if(st.mode==='strong'&&sig.tier!=='stark')return {ok:false,why:'Nur starke Signale eingestellt'};
  if(lr&&lr.onlyStrong&&!st.fast&&sig.tier!=='stark')return {ok:false,why:'Selbstlernen: nur starke Signale (nach Verlust)'};
  if(lr&&lr.margin>0&&model&&model.lr){const p=sig.dir>0?sig.pL:sig.pS,th=sig.dir>0?model.lr.th.long:model.lr.th.short;if(p<th+lr.margin)return {ok:false,why:'Selbstlernen: Signal nicht sicher genug ('+Math.round(p*100)+' % < '+Math.round((th+lr.margin)*100)+' %)'}}
  const px=bars[i].c,ap=sig.atr/px;
  if(!st.fast&&2*RISK.fee>TP*ap/3)return {ok:false,why:'Bewegung zu klein – Gebühren würden zu viel vom Gewinn fressen'};
  const hist=[];for(let k=Math.max(1,i-100);k<i;k++)if(R.atr[k])hist.push(R.atr[k]/bars[k].c);
  if(hist.length>=30){hist.sort((a,b)=>a-b);const med=hist[hist.length>>1];if(ap>2.2*med)return {ok:false,why:'Markt gerade zu wild (Schwankung '+(ap/med).toFixed(1)+'× normal)'}}
  if(st.team!==false){const t=teamCheck(sig,R,bars,i,st);if(!t.ok)return {ok:false,why:t.why};return {ok:true,why:'',team:t.notes,agree:t.agree}}
  return {ok:true,why:''}}
// Analyse-Team als Filter vor jedem Einstieg: Quant (Trend), Risiko (Unruhe), Stimmung (Fear & Greed).
function teamCheck(sig,R,bars,i,st){
  const d=sig.dir,c=bars[i].c,notes=[];let agree=0;
  // Quant-Agent: Trend über 200 Kerzen und MA20/MA50
  if(i>=200&&!st.noTrendAgent){let s=0;for(let k=i-199;k<=i;k++)s+=bars[k].c;const ma=s/200,up=c>ma&&R.m20[i]>R.m50[i],dn=c<ma&&R.m20[i]<R.m50[i];
    if(d>0&&dn)return {ok:false,why:'Team/Quant: Abwärtstrend (unter MA200, MA20 < MA50) – kein Long'};
    if(d<0&&up)return {ok:false,why:'Team/Quant: Aufwärtstrend (über MA200, MA20 > MA50) – kein Short'};
    notes.push('Quant: Trend '+(up?'aufwärts':dn?'abwärts':'gemischt'));if((d>0&&up)||(d<0&&dn))agree++}
  // Mittelweg: Richtung muss zum grossen Trend passen (Ø der letzten st.htf Kerzen, auf 4h: 300 ≈ 50 Tage)
  if(st.htf&&i>=st.htf){let s=0;for(let k=i-st.htf+1;k<=i;k++)s+=bars[k].c;const ma=s/st.htf;
    if(d>0&&c<ma)return {ok:false,why:'Team/Quant: grosser Trend abwärts (unter 50-Tage-Schnitt) – kein Long'};
    if(d<0&&c>ma)return {ok:false,why:'Team/Quant: grosser Trend aufwärts (über 50-Tage-Schnitt) – kein Short'};
    notes.push('Quant: passt zum grossen Trend')}
  // Risiko-Agent: Schwankung der letzten 20 Kerzen gegenüber den letzten 200
  if(i>=201&&!st.noVolAgent){const r=k=>Math.log(bars[k].c/bars[k-1].c),sd=(a,b)=>{let m=0,n=0;for(let k=a;k<=b;k++){m+=r(k);n++}m/=n;let v=0;for(let k=a;k<=b;k++)v+=(r(k)-m)**2;return Math.sqrt(v/n)};
    const q=sd(i-19,i)/(sd(i-199,i)||1e-9);if(q>1.6)return {ok:false,why:'Team/Risiko: gerade '+q.toFixed(1)+'× unruhiger als üblich'};notes.push('Risiko: Schwankung '+q.toFixed(1)+'× normal');if(q<1)agree++}
  // Bärenmarkt-Schutz: liegt Bitcoin unter seinem 200-Tage-Schnitt, keine neuen Longs (ausser auf BTC selbst, falls st.btcOwn)
  const bu=typeof st.btcUpAt==='function'?st.btcUpAt(bars[i].t):st.btcUp;
  if(st.bear&&bu===false&&d>0)return {ok:false,why:'Team/Markt: Bitcoin unter 200-Tage-Schnitt (Bärenmarkt) – keine neuen Longs'};
  if(st.bear&&bu!=null)notes.push('Markt: Bitcoin '+(bu?'über':'unter')+' 200-Tage-Schnitt');
  // News-Wächter: bei gefährlicher Nachrichtenlage keine neuen Longs (Info max. 12 Std. alt)
  const nw=st.news,nowT=bars[i].t;
  if(nw&&nw.at&&Math.abs((st.bt?nowT:Date.now())-nw.at)<12*36e5){const cn=String(st.sym||'').replace(/USDT$/,'');
    if(d>0&&nw.level==='gefährlich')return {ok:false,why:'Team/News: gefährliche Nachrichtenlage – keine neuen Longs'};
    if(d>0&&(nw.coins||[]).includes(cn))return {ok:false,why:'Team/News: negative Schlagzeilen zu '+cn+' – kein Long'};
    const bl=(nw.blocks||[]).find(x=>x.coin===cn&&x.until>(st.bt?nowT:Date.now()));if(d>0&&bl)return {ok:false,why:'Team/News: '+bl.type+' bei '+cn+' – kein Long bis '+new Date(bl.until).toISOString().slice(0,16).replace('T',' ')+' UTC'};
    if(nw.level!=='normal')agree=-9;notes.push('News: '+nw.level)}
  // Stimmungs-Agent: Fear & Greed (nur Krypto)
  const fg=typeof st.fgAt==='function'?st.fgAt(bars[i].t):st.fg;
  if(fg!=null&&st.fgMode!=='off'){if(st.fgMode==='inv'){if(d>0&&fg<=20)return {ok:false,why:'Team/Stimmung: extreme Angst ('+fg+') – kein Long'};if(d<0&&fg>=80)return {ok:false,why:'Team/Stimmung: extreme Gier ('+fg+') – kein Short'}}
    else{if(d>0&&fg>=80)return {ok:false,why:'Team/Stimmung: extreme Gier ('+fg+') – kein Long'};if(d<0&&fg<=20)return {ok:false,why:'Team/Stimmung: extreme Angst ('+fg+') – kein Short'}}notes.push('Stimmung: Fear & Greed '+fg)}
  return {ok:true,notes,agree}}

// v2 (nach Audit): einfache Trendfolge – Schluss über dem Hoch der letzten L Kerzen und über MA200 → Long; spiegelbildlich Short.
function trendSignal(R,B,i,L){L=L||50;if(i<200||!R.atr[i])return null;let hh=-Infinity,ll=Infinity;for(let k=i-L;k<i;k++){if(B[k].h>hh)hh=B[k].h;if(B[k].l<ll)ll=B[k].l}
  let m=0;for(let k=i-199;k<=i;k++)m+=B[k].c;m/=200;const c=B[i].c,dir=c>hh&&c>m?1:c<ll&&c<m?-1:0;if(!dir)return null;
  return {dir,tier:'stark',pL:dir>0?.6:.4,pS:dir>0?.4:.6,atr:R.atr[i],stop:c-dir*SL*R.atr[i],target:c+dir*TP*R.atr[i],src:'trend'+L}}
window.CR_CORE={trendSignal,teamCheck,learn,accept,rOf,RISK,riskAssess,riskSize,tradeEff,lossStreak,PAT,H,MINN,detect,ctxAt,tfGroup,cell,decide,PK,FEATS,featVec,outcome,predict,signal,TP,SL,MAXH};
})();
