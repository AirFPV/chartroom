'use strict';
/* Chart Room Pro – Charting, Zeichenwerkzeuge und Papertrading. Charts: TradingView Lightweight Charts (Apache-2.0). */
(()=>{
const L=window.LightweightCharts;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},raw(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},rawSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------- Icons ---------- */
const P={
 cross:'<path d="M14 4v20M4 14h20"/>',dot:'<circle cx="14" cy="14" r="2.5" fill="currentColor"/><path d="M14 6v3M14 19v3M6 14h3M19 14h3"/>',
 arrow:'<path d="M9 5l12 9-5.5 1.2 3.2 6-2.6 1.3-3.1-6L9 20.5z"/>',eraser:'<path d="M6 18l9-9 6 6-6 6H9z"/><path d="M13 21h9"/>',
 trend:'<path d="M7.5 20.5l13-13"/><circle cx="6" cy="22" r="2"/><circle cx="22" cy="6" r="2"/>',ray:'<path d="M7.5 20.5L25 3"/><circle cx="6" cy="22" r="2"/>',
 ext:'<path d="M3 25L25 3"/><circle cx="10" cy="18" r="2" fill="var(--panel)"/><circle cx="18" cy="10" r="2" fill="var(--panel)"/>',
 arrowline:'<path d="M6 22L21 7"/><path d="M13 7h8v8"/>',hline:'<path d="M3 14h9M16 14h9"/><circle cx="14" cy="14" r="2"/>',hray:'<path d="M12 14h13"/><circle cx="10" cy="14" r="2"/>',
 vline:'<path d="M14 3v9M14 16v9"/><circle cx="14" cy="14" r="2"/>',crossline:'<path d="M14 3v9M14 16v9M3 14h9M16 14h9"/><circle cx="14" cy="14" r="2"/>',
 channel:'<path d="M5 17L17 5M11 23L23 11"/><circle cx="5" cy="17" r="1.6"/><circle cx="17" cy="5" r="1.6"/>',
 fib:'<path d="M4 6h20M4 11h20M4 16h20M4 22h20" /><path d="M6 21L22 7" stroke-dasharray="2 2"/>',fibext:'<path d="M4 7h20M4 13h20M4 20h20"/><path d="M5 22l6-12 6 8" stroke-dasharray="2 2"/>',
 rect:'<rect x="5" y="8" width="18" height="12" rx="1"/>',ellipse:'<ellipse cx="14" cy="14" rx="10" ry="7"/>',triangle:'<path d="M14 5l10 17H4z"/>',
 path:'<path d="M4 21l6-8 5 5 9-11"/><circle cx="4" cy="21" r="1.5"/><circle cx="24" cy="7" r="1.5"/>',brush:'<path d="M4 21c4 0 4-4 7-7s6-7 9-8 3 2 1 4-6 4-9 7-4 5-8 4"/>',
 text:'<path d="M7 7h14M14 7v15M11 22h6"/>',note:'<path d="M5 6h18v12H13l-4 4v-4H5z"/><path d="M9 10h10M9 14h6"/>',
 long:'<path d="M5 5h18v9H5z" fill="currentColor" fill-opacity=".22"/><path d="M5 14h18v6H5z"/><path d="M14 12V7M11.5 9.5L14 7l2.5 2.5"/>',
 short:'<path d="M5 8h18v6H5z"/><path d="M5 14h18v9H5z" fill="currentColor" fill-opacity=".22"/><path d="M14 16v5M11.5 18.5L14 21l2.5-2.5"/>',
 prange:'<path d="M14 5v18M10 9l4-4 4 4M10 19l4 4 4-4M6 5h16M6 23h16"/>',drange:'<path d="M5 14h18M9 10l-4 4 4 4M19 10l4 4-4 4M5 6v16M23 6v16"/>',
 dprange:'<rect x="5" y="5" width="18" height="18" rx="1"/><path d="M14 9v10M9 14h10"/>',
 magnet:'<path d="M8 5v9a6 6 0 0 0 12 0V5h-4v9a2 2 0 0 1-4 0V5z"/><path d="M8 9h4M16 9h4"/>',
 stay:'<path d="M6 22l1.5-5L19 5.5l3.5 3.5L11 20.5z"/><path d="M16 8.5l3.5 3.5"/>',
 lock:'<rect x="8" y="13" width="12" height="10" rx="1.5"/><path d="M10.5 13V10a3.5 3.5 0 0 1 7 0v3"/>',unlock:'<rect x="8" y="13" width="12" height="10" rx="1.5"/><path d="M10.5 13V10a3.5 3.5 0 0 1 7-.5"/>',
 eye:'<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/>',eyeoff:'<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/><path d="M5 23L23 5"/>',
 trash:'<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>',clone:'<rect x="9" y="9" width="13" height="13" rx="1.5"/><path d="M6 18V6h12"/>',
 gear:'<circle cx="14" cy="14" r="3.5"/><path d="M14 4v3M14 21v3M4 14h3M21 14h3M7 7l2 2M19 19l2 2M7 21l2-2M19 9l2-2"/>',x:'<path d="M8 8l12 12M20 8L8 20"/>',
 bell:'<path d="M8 19V13a6 6 0 0 1 12 0v6l2 2H6z"/><path d="M12 23a2 2 0 0 0 4 0"/>',order:'<path d="M6 7h16v14H6z"/><path d="M10 12h8M10 16h5"/>',
 candles:'<path d="M9 5v18M19 7v14"/><rect x="7" y="9" width="4" height="9" fill="currentColor"/><rect x="17" y="10" width="4" height="7"/>',
 mono:'<path d="M9 5v18M19 7v14" stroke-width="1.4"/><rect x="7" y="9" width="4" height="9" fill="var(--panel)"/><rect x="17" y="10" width="4" height="7" fill="var(--panel)" opacity=".6"/>', hollow:'<path d="M9 5v18M19 7v14"/><rect x="7" y="9" width="4" height="9"/><rect x="17" y="10" width="4" height="7" fill="currentColor"/>',
 bars:'<path d="M9 5v18M6 9h3M9 19h3M19 7v14M16 17h3M19 10h3"/>',line:'<path d="M4 20l6-7 5 4 9-10"/>',area:'<path d="M4 20l6-7 5 4 9-10v16H4z" fill="currentColor" fill-opacity=".25"/><path d="M4 20l6-7 5 4 9-10"/>',
 baseline:'<path d="M4 14h20" stroke-dasharray="2 2"/><path d="M4 18l5-8 5 6 5-9 5 5"/>',ha:'<path d="M9 5v18M19 7v14"/><rect x="7" y="8" width="4" height="10" rx="1.5" fill="currentColor"/><rect x="17" y="10" width="4" height="7" rx="1.5"/>',
};
const ic=(n,s=1.4)=>`<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round">${P[n]||''}</svg>`;

/* ---------- Konfiguration ---------- */
const TFS={'1m':{s:60,bn:'1m',td:'1min',l:'1m'},'3m':{s:180,bn:'3m',td:null,l:'3m'},'5m':{s:300,bn:'5m',td:'5min',l:'5m'},'15m':{s:900,bn:'15m',td:'15min',l:'15m'},'30m':{s:1800,bn:'30m',td:'30min',l:'30m'},
 '1h':{s:3600,bn:'1h',td:'1h',l:'1h'},'2h':{s:7200,bn:'2h',td:'2h',l:'2h'},'4h':{s:14400,bn:'4h',td:'4h',l:'4h'},'1D':{s:86400,bn:'1d',td:'1day',l:'1D'},'1W':{s:604800,bn:'1w',td:'1week',l:'1W'},'1M':{s:2592000,bn:'1M',td:'1month',l:'1M'}};
const TF_MAIN=['1m','5m','15m','1h','4h','1D','1W'];
const CTYPES=[['mono','Hohl Weiss/Grau (wie dein TradingView)'],['candles','Kerzen'],['hollow','Hohle Kerzen'],['ha','Heikin Ashi'],['bars','Balken (OHLC)'],['line','Linie'],['area','Fläche'],['baseline','Basislinie']];
const TOOLS={
 cross:{n:'Fadenkreuz',g:'cur'},dot:{n:'Punkt',g:'cur'},arrow:{n:'Pfeil',g:'cur'},eraser:{n:'Radierer',g:'cur'},
 trend:{n:'Trendlinie',g:'line',k:'Alt+T',np:2},ray:{n:'Strahl',g:'line',np:2},ext:{n:'Verlängerte Linie',g:'line',np:2},arrowline:{n:'Pfeil',g:'line',np:2},
 hline:{n:'Horizontale Linie',g:'line',k:'Alt+H',np:1},hray:{n:'Horizontaler Strahl',g:'line',k:'Alt+J',np:1},vline:{n:'Vertikale Linie',g:'line',k:'Alt+V',np:1},crossline:{n:'Fadenkreuz-Linie',g:'line',k:'Alt+C',np:1},
 channel:{n:'Paralleler Kanal',g:'line',np:3},
 fib:{n:'Fib-Retracement',g:'fib',k:'Alt+F',np:2},fibext:{n:'Trendbasierte Fib-Extension',g:'fib',np:3},
 rect:{n:'Rechteck',g:'shape',k:'Alt+⇧+R',np:2},ellipse:{n:'Ellipse',g:'shape',np:2},triangle:{n:'Dreieck',g:'shape',np:3},path:{n:'Pfad',g:'shape',np:99},brush:{n:'Pinsel',g:'shape',np:-1},
 text:{n:'Text',g:'text',np:1},note:{n:'Notiz',g:'text',np:1},
 long:{n:'Long-Position',g:'pos',np:1},short:{n:'Short-Position',g:'pos',np:1},prange:{n:'Preisbereich',g:'pos',np:2},drange:{n:'Datumsbereich',g:'pos',np:2},dprange:{n:'Datums- & Preisbereich',g:'pos',np:2},
};
const GROUPS=[['cur','Cursor'],['line','Linien'],['fib','Fibonacci'],['shape','Formen'],['text','Text & Notizen'],['pos','Prognose & Messen']];
const DEFCOL={trend:'#2962ff',ray:'#2962ff',ext:'#2962ff',arrowline:'#2962ff',hline:'#2962ff',hray:'#2962ff',vline:'#2962ff',crossline:'#2962ff',channel:'#2962ff',fib:'#787b86',fibext:'#787b86',rect:'#9c27b0',ellipse:'#ff9800',triangle:'#089981',path:'#2962ff',brush:'#f23645',text:'#2962ff',note:'#2962ff',prange:'#2962ff',drange:'#2962ff',dprange:'#2962ff',long:'#089981',short:'#f23645'};
const PALETTE=['#ffffff','#d1d4dc','#9598a1','#787b86','#5d606b','#434651','#2a2e39','#000000','#f23645','#ff9800','#ffeb3b','#4caf50','#089981','#00bcd4','#2962ff','#673ab7','#9c27b0','#e91e63','#f7525f','#ffb74d','#fff176','#81c784','#4db6ac','#4dd0e1','#5b9cf6','#9575cd','#ba68c8','#f06292'];
const FIBL=[[0,'#787b86'],[0.236,'#f23645'],[0.382,'#ff9800'],[0.5,'#4caf50'],[0.618,'#089981'],[0.786,'#00bcd4'],[1,'#787b86'],[1.618,'#2962ff'],[2.618,'#f23645'],[3.618,'#9c27b0'],[4.236,'#e91e63']];
const FIBX=[[0,'#787b86'],[0.382,'#f23645'],[0.618,'#ff9800'],[1,'#4caf50'],[1.272,'#089981'],[1.618,'#2962ff'],[2,'#9c27b0'],[2.618,'#e91e63']];
const DEF_WATCH=[{s:'BTCUSDT',src:'bn',k:'crypto',n:'Bitcoin / TetherUS'},{s:'ETHUSDT',src:'bn',k:'crypto',n:'Ethereum / TetherUS'},{s:'SOLUSDT',src:'bn',k:'crypto',n:'Solana / TetherUS'},{s:'XRPUSDT',src:'bn',k:'crypto',n:'XRP / TetherUS'},
 {s:'AAPL',src:'td',k:'stock',n:'Apple Inc.'},{s:'NVDA',src:'td',k:'stock',n:'NVIDIA Corp.'},{s:'TSLA',src:'td',k:'stock',n:'Tesla Inc.'},{s:'LMT',src:'td',k:'stock',n:'Lockheed Martin'},{s:'SPY',src:'td',k:'etf',n:'SPDR S&P 500 ETF'},{s:'QQQ',src:'td',k:'etf',n:'Invesco QQQ'},{s:'EUR/USD',src:'td',k:'forex',n:'Euro / US-Dollar'},{s:'XAU/USD',src:'td',k:'forex',n:'Gold / US-Dollar'}];
const KLAB={crypto:'Krypto',stock:'Aktie',etf:'ETF',forex:'Forex',index:'Index',other:'Andere'};
const IND={
 vol:{n:'Volumen',pane:false,p:{}},sma:{n:'Gleitender Durchschnitt (SMA)',pane:false,p:{len:20},c:['#2962ff']},ema:{n:'Exponentieller GD (EMA)',pane:false,p:{len:50},c:['#ff9800']},
 bb:{n:'Bollinger-Bänder',pane:false,p:{len:20,mult:2},c:['#2962ff','#f23645','#089981']},vwap:{n:'VWAP',pane:false,p:{},c:['#9c27b0']},
 rsi:{n:'Relative Stärke (RSI)',pane:true,p:{len:14},c:['#7e57c2']},macd:{n:'MACD',pane:true,p:{fast:12,slow:26,sig:9},c:['#2962ff','#ff6d00']},
 stoch:{n:'Stochastik',pane:true,p:{k:14,d:3},c:['#2962ff','#ff6d00']},atr:{n:'Average True Range (ATR)',pane:true,p:{len:14},c:['#f23645']},
 luxfvg:{n:'Fair Value Gap [LuxAlgo]',pane:false,p:{thr:0,auto:0,lvls:0,mit:0,ext:20,dyn:0,dash:1},c:['#089981','#f23645']},
};

/* ---------- Zustand ---------- */
const S=Object.assign({tz:'America/New_York',sym:DEF_WATCH[0],tf:'1h',ct:'candles',theme:'dark',magnet:false,stay:false,right:innerWidth>900,inds:[{id:uid(),t:'vol',p:{},on:true},{id:uid(),t:'ema',p:{len:20},c:['#2962ff'],on:true},{id:uid(),t:'ema',p:{len:50},c:['#ff9800'],on:true}],watch:DEF_WATCH,lastTool:{},btab:'pos',bcol:false,rtab:'watch'},store.get('crp.state',{}));
const saveS=()=>store.set('crp.state',S);
if(!S.monoSet){S.monoSet=true;S.ct='mono';store.set('crp.state',S)}
if(!S.luxAdded){S.luxAdded=true;if(!S.inds.some(i=>i.t==='luxfvg'))S.inds.push({id:uid(),t:'luxfvg',p:{...IND.luxfvg.p},c:[...IND.luxfvg.c],on:true});store.set('crp.state',S)}
let tdKey=store.raw('cr.tdkey').replace(/"/g,'');
const symKey=s=>s.src+':'+s.s;
let bars=[],T=[],dec=2,gen=0,ws=null,hasMore=true,loadingOld=false,lastPx={},prevPx={},tdTimer=null,curBarOpenUTC=0;
const R={on:false,pick:false,idx:0,full:[],play:false,speed:store.get('crp.rspeed',3),sub:0,build:store.get('crp.rbuild',true),timer:null,u:0,live:{},mx:null};
let tool='cross',draws=[],sel=null,hist=[],redo=[],creating=null,drag=null,hideAll=false,lockAll=false,hover=null;

/* ---------- Chart ---------- */
document.documentElement.dataset.theme=S.theme;
const cw=$('#chartwrap'),ov=$('#ov'),cx=ov.getContext('2d');
const chart=L.createChart(cw,{autoSize:true,layout:{attributionLogo:true,fontFamily:'-apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,Ubuntu,sans-serif',fontSize:12,panes:{enableResize:true}},
 crosshair:{mode:L.CrosshairMode.Normal},timeScale:{timeVisible:true,secondsVisible:false,rightOffset:10,barSpacing:8},rightPriceScale:{scaleMargins:{top:.08,bottom:.08}},
 localization:{locale:'de-CH',dateFormat:'dd MMM \'yy'}});
cw.insertBefore(ov,cw.firstChild);
function applyTheme(){
 document.documentElement.dataset.theme=S.theme;
 const dk=S.theme==='dark',bg=dk?'#0f0f0f':css('--bg'),tx=css('--tx2'),gr=dk?'#1c1c1c':css('--grid'),ln=css('--line');
 chart.applyOptions({layout:{background:{type:'solid',color:bg},textColor:S.theme==='dark'?'#b2b5be':'#131722',panes:{separatorColor:ln,separatorHoverColor:'rgba(41,98,255,.3)'}},grid:{vertLines:{color:gr},horzLines:{color:gr}},
  rightPriceScale:{borderColor:ln},timeScale:{borderColor:ln},crosshair:{vertLine:{color:tx,labelBackgroundColor:S.theme==='dark'?'#363a45':'#131722'},horzLine:{color:tx,labelBackgroundColor:S.theme==='dark'?'#363a45':'#131722'}}});
}
applyTheme();
const ts=chart.timeScale();
let main=null,volS=null,indSeries=[];
function mkMain(){
 if(main){chart.removeSeries(main);main=null}
 const up='#089981',dn='#f23645',pf={type:'price',precision:dec,minMove:Math.pow(10,-dec)};
 const c=S.ct;
 if(c==='mono')main=chart.addSeries(L.CandlestickSeries,{upColor:'rgba(0,0,0,0)',downColor:'rgba(0,0,0,0)',borderUpColor:'#ffffff',borderDownColor:'#808080',wickUpColor:'#ffffff',wickDownColor:'#808080',priceFormat:pf});
 else if(c==='candles'||c==='ha')main=chart.addSeries(L.CandlestickSeries,{upColor:up,downColor:dn,borderUpColor:up,borderDownColor:dn,wickUpColor:up,wickDownColor:dn,priceFormat:pf});
 else if(c==='hollow')main=chart.addSeries(L.CandlestickSeries,{upColor:'rgba(0,0,0,0)',downColor:dn,borderUpColor:up,borderDownColor:dn,wickUpColor:up,wickDownColor:dn,priceFormat:pf});
 else if(c==='bars')main=chart.addSeries(L.BarSeries,{upColor:up,downColor:dn,thinBars:false,priceFormat:pf});
 else if(c==='line')main=chart.addSeries(L.LineSeries,{color:'#2962ff',lineWidth:2,priceFormat:pf});
 else if(c==='area')main=chart.addSeries(L.AreaSeries,{lineColor:'#2962ff',topColor:'rgba(41,98,255,.35)',bottomColor:'rgba(41,98,255,0)',lineWidth:2,priceFormat:pf});
 else main=chart.addSeries(L.BaselineSeries,{baseValue:{type:'price',price:0},topLineColor:up,bottomLineColor:dn,topFillColor1:'rgba(8,153,129,.28)',topFillColor2:'rgba(8,153,129,.05)',bottomFillColor1:'rgba(242,54,69,.05)',bottomFillColor2:'rgba(242,54,69,.28)',priceFormat:pf});
 setMainData();
}
function haOf(b){const o=[];let po,pc;for(const x of b){const c=(x.open+x.high+x.low+x.close)/4,op=po==null?(x.open+x.close)/2:(po+pc)/2;o.push({time:x.time,open:op,high:Math.max(x.high,op,c),low:Math.min(x.low,op,c),close:c});po=op;pc=c}return o}
function mainPoint(i){const b=bars[i];if(S.ct==='ha'){const h=haOf(bars.slice(Math.max(0,i-60),i+1));return h[h.length-1]}if(['line','area','baseline'].includes(S.ct))return{time:b.time,value:b.close};return{time:b.time,open:b.open,high:b.high,low:b.low,close:b.close}}
function setMainData(){
 if(!main)return;
 let d;if(S.ct==='ha')d=haOf(bars);else if(['line','area','baseline'].includes(S.ct))d=bars.map(b=>({time:b.time,value:b.close}));else d=bars.map(b=>({time:b.time,open:b.open,high:b.high,low:b.low,close:b.close}));
 main.setData(d);
 if(S.ct==='baseline'&&bars.length){const v=bars.slice(-200);main.applyOptions({baseValue:{type:'price',price:(Math.max(...v.map(b=>b.high))+Math.min(...v.map(b=>b.low)))/2}})}
}

/* ---------- Indikatoren ---------- */
const src=()=>bars.map(b=>b.close);
function smaA(a,n){const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o}
function emaA(a,n){const o=new Array(a.length).fill(null),k=2/(n+1);let e=null,s=0;for(let i=0;i<a.length;i++){if(a[i]==null)continue;if(e==null){s+=a[i];if(i>=n-1&&o.filter(x=>x!=null).length===0){e=s/n;o[i]=e}continue}e=a[i]*k+e*(1-k);o[i]=e}return o}
function emaN(a,n){const o=new Array(a.length).fill(null),k=2/(n+1);let e=null,cnt=0,s=0;for(let i=0;i<a.length;i++){const v=a[i];if(v==null)continue;if(e==null){s+=v;cnt++;if(cnt===n){e=s/n;o[i]=e}}else{e=v*k+e*(1-k);o[i]=e}}return o}
function rmaA(a,n){const o=new Array(a.length).fill(null);let r=null,s=0,c=0;for(let i=0;i<a.length;i++){const v=a[i];if(v==null)continue;if(r==null){s+=v;c++;if(c===n){r=s/n;o[i]=r}}else{r=(r*(n-1)+v)/n;o[i]=r}}return o}
function calc(ind){
 const t=bars.map(b=>b.time),c=src(),p=ind.p,L2=(a)=>a.map((v,i)=>v==null?{time:t[i]}:{time:t[i],value:v});
 switch(ind.t){
  case 'vol':return[bars.map(b=>({time:b.time,value:b.volume||0,color:b.close>=b.open?'rgba(8,153,129,.45)':'rgba(242,54,69,.45)'}))];
  case 'sma':return[L2(smaA(c,p.len))];
  case 'ema':return[L2(emaN(c,p.len))];
  case 'bb':{const m=smaA(c,p.len),u=[],d=[];for(let i=0;i<c.length;i++){if(m[i]==null){u.push(null);d.push(null);continue}let s=0;for(let j=i-p.len+1;j<=i;j++)s+=(c[j]-m[i])**2;const sd=Math.sqrt(s/p.len);u.push(m[i]+p.mult*sd);d.push(m[i]-p.mult*sd)}return[L2(m),L2(u),L2(d)]}
  case 'vwap':{const o=[];let pv=0,vv=0,day=null;for(const b of bars){const dd=Math.floor(b.time/86400);if(dd!==day){day=dd;pv=0;vv=0}const tp=(b.high+b.low+b.close)/3,v=b.volume||1;pv+=tp*v;vv+=v;o.push(pv/vv)}return[L2(o)]}
  case 'rsi':{const g=[null],l=[null];for(let i=1;i<c.length;i++){const d=c[i]-c[i-1];g.push(Math.max(d,0));l.push(Math.max(-d,0))}const ag=rmaA(g,p.len),al=rmaA(l,p.len);return[L2(ag.map((v,i)=>v==null||al[i]==null?null:al[i]===0?100:100-100/(1+v/al[i])))]}
  case 'macd':{const f=emaN(c,p.fast),s=emaN(c,p.slow),m=f.map((v,i)=>v==null||s[i]==null?null:v-s[i]),sg=emaN(m,p.sig),h=m.map((v,i)=>v==null||sg[i]==null?null:v-sg[i]);
   return[h.map((v,i)=>v==null?{time:t[i]}:{time:t[i],value:v,color:v>=0?(i&&h[i-1]!=null&&v<h[i-1]?'#b2dfdb':'#26a69a'):(i&&h[i-1]!=null&&v>h[i-1]?'#ffcdd2':'#ff5252')}),L2(m),L2(sg)]}
  case 'stoch':{const k=[];for(let i=0;i<bars.length;i++){if(i<p.k-1){k.push(null);continue}let hh=-Infinity,ll=Infinity;for(let j=i-p.k+1;j<=i;j++){hh=Math.max(hh,bars[j].high);ll=Math.min(ll,bars[j].low)}k.push(hh===ll?50:(c[i]-ll)/(hh-ll)*100)}const ks=smaN(k,1),d=smaN(ks,p.d);return[L2(ks),L2(d)]}
  case 'atr':{const tr=bars.map((b,i)=>i?Math.max(b.high-b.low,Math.abs(b.high-bars[i-1].close),Math.abs(b.low-bars[i-1].close)):b.high-b.low);return[L2(rmaA(tr,p.len))]}
 }return[];
}
function smaN(a,n){const o=new Array(a.length).fill(null);let s=0,c=0,q=[];for(let i=0;i<a.length;i++){const v=a[i];if(v==null){continue}q.push(v);s+=v;if(q.length>n)s-=q.shift();if(q.length===n)o[i]=s/n}return o}
function indLabel(ind){const p=ind.p;if(ind.t==='luxfvg')return`LuxAlgo - Fair Value Gap ${p.thr} ${p.lvls} ${p.ext}`;return({vol:'Vol',sma:'SMA '+p.len,ema:'EMA '+p.len,bb:'BB '+p.len+' '+p.mult,vwap:'VWAP',rsi:'RSI '+p.len,macd:`MACD ${p.fast} ${p.slow} ${p.sig}`,stoch:`Stoch ${p.k} ${p.d}`,atr:'ATR '+p.len})[ind.t]}
function buildInds(){
 for(const x of indSeries)for(const s of x.s){try{chart.removeSeries(s)}catch(e){}}
 indSeries=[];
 let pane=0;const panes=chart.panes();for(let i=panes.length-1;i>0;i--){try{chart.removePane(i)}catch(e){}}
 for(const ind of S.inds){
  const def=IND[ind.t];if(!def)continue;if(ind.t==='luxfvg'){indSeries.push({ind,s:[],pane:0});continue}const col=ind.c||def.c||[];const vis=ind.on!==false;let pi=0,s=[];
  if(def.pane){pane++;pi=pane}
  if(ind.t==='vol'){s=[chart.addSeries(L.HistogramSeries,{priceScaleId:'vol',priceFormat:{type:'volume'},lastValueVisible:false,priceLineVisible:false,visible:vis},0)];chart.priceScale('vol').applyOptions({scaleMargins:{top:.82,bottom:0}})}
  else if(ind.t==='bb'){s=col.map((c,i)=>chart.addSeries(L.LineSeries,{color:c,lineWidth:1,lastValueVisible:false,priceLineVisible:false,crosshairMarkerVisible:false,visible:vis},0))}
  else if(ind.t==='macd'){s=[chart.addSeries(L.HistogramSeries,{lastValueVisible:false,priceLineVisible:false,visible:vis},pi),chart.addSeries(L.LineSeries,{color:col[0],lineWidth:1.5,lastValueVisible:false,priceLineVisible:false,visible:vis},pi),chart.addSeries(L.LineSeries,{color:col[1],lineWidth:1.5,lastValueVisible:false,priceLineVisible:false,visible:vis},pi)]}
  else if(ind.t==='stoch'){s=col.map(c=>chart.addSeries(L.LineSeries,{color:c,lineWidth:1.5,lastValueVisible:false,priceLineVisible:false,visible:vis},pi))}
  else s=[chart.addSeries(L.LineSeries,{color:col[0],lineWidth:def.pane?1.5:2,lastValueVisible:def.pane,priceLineVisible:false,crosshairMarkerVisible:false,visible:vis},pi)];
  if(ind.t==='rsi'){s[0].createPriceLine({price:70,color:'#787b86',lineStyle:2,lineWidth:1,axisLabelVisible:false});s[0].createPriceLine({price:30,color:'#787b86',lineStyle:2,lineWidth:1,axisLabelVisible:false});s[0].createPriceLine({price:50,color:'rgba(120,123,134,.4)',lineStyle:3,lineWidth:1,axisLabelVisible:false})}
  if(ind.t==='stoch'){s[0].createPriceLine({price:80,color:'#787b86',lineStyle:2,lineWidth:1,axisLabelVisible:false});s[0].createPriceLine({price:20,color:'#787b86',lineStyle:2,lineWidth:1,axisLabelVisible:false})}
  indSeries.push({ind,s,pane:pi});
 }
 const ps=chart.panes();for(let i=1;i<ps.length;i++){try{ps[i].setHeight(110)}catch(e){}}
 feedInds();renderLegendInds();
}
function feedInds(){for(const x of indSeries){const d=calc(x.ind);x.s.forEach((s,i)=>s.setData(d[i]||[]))}}
function tickInds(){for(const x of indSeries){if(x.ind.t==='vwap'||x.ind.t==='vol'||true){const d=calc(x.ind);x.s.forEach((s,i)=>{const a=d[i];if(a&&a.length)s.update(a[a.length-1])})}}}

/* ---------- Format ---------- */
function decOf(sym,p){if(sym.k==='forex')return p>50?3:5;if(sym.k==='stock'||sym.k==='etf'||sym.k==='index')return 2;return p>=100?2:p>=1?4:p>=0.01?5:8}
const fmt=(p,d=dec)=>p==null||isNaN(p)?'–':Number(p).toLocaleString('de-CH',{minimumFractionDigits:d,maximumFractionDigits:d});
const fmtS=(p,sym)=>fmt(p,decOf(sym,p));
const money=v=>(v<0?'−':'')+Math.abs(v).toLocaleString('de-CH',{minimumFractionDigits:2,maximumFractionDigits:2});
const sgnMoney=v=>(v>0?'+':'')+money(v);
function decimalsFrom(strs){let m=0;for(const s of strs){const t=String(s);const i=t.indexOf('.');if(i<0)continue;const f=t.slice(i+1).replace(/0+$/,'');m=Math.max(m,f.length)}return clamp(m,0,8)}
const tfS=()=>TFS[S.tf].s;
/* Zeitzonen */
const TZS=[['America/New_York','New York (UTC-5/-4)'],['local','Lokal (Zürich)'],['Europe/London','London'],['UTC','UTC'],['Asia/Tokyo','Tokio']];
const tzName=z=>z==='local'?undefined:z;
const offCache=new Map();
function tzOffZ(u,z){if(!z||z==='local')return -new Date(u*1000).getTimezoneOffset()*60;const h=Math.floor(u/3600),k=z+h;let o=offCache.get(k);if(o!=null)return o;
 const u0=h*3600,p={};for(const x of new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(u0*1000)))p[x.type]=x.value;
 o=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)/1000-u0;if(offCache.size>20000)offCache.clear();offCache.set(k,o);return o}
const tzOff=u=>tzOffZ(u,S.tz);
// Zeitumstellung (Herbst): die doppelte Stunde wird auf 2 Stunden gestaucht, damit die Zeiten streng steigend bleiben
function fbNear(u,r){for(let h=Math.floor((u-r)/3600)*3600+3600;h<=u+r;h+=3600)if(tzOff(h)<tzOff(h-1))return h;return null}
const shift=u=>{if(tfS()>=86400)return u;if(tzOff(u-3600)>tzOff(u+3600)){const T=fbNear(u,3600);if(T!=null&&u>=T-3600&&u<T+3600){const ob=tzOff(T-1);return T-3600+ob+(u-T+3600)/2}}return u+tzOff(u)};
const unshift=t=>{if(tfS()>=86400)return t;const u0=t-tzOff(t);const T=fbNear(u0,3*3600);if(T!=null){const ob=tzOff(T-1),L=T-3600+ob;if(t>=L&&t<L+3600)return T-3600+2*(t-L)}const u1=t-tzOff(t);return t-tzOff(u1)};
function wallToUTC(date,time,z){const[y,m,d]=date.split('-').map(Number),[H,M]=(time||'00:00').split(':').map(Number);const g=Date.UTC(y,m-1,d,H||0,M||0)/1000;const u1=g-tzOffZ(g,z);return g-tzOffZ(u1,z)}
const dtf=(u,o)=>new Date(u*1000).toLocaleString('de-CH',Object.assign({timeZone:tzName(S.tz)},o));
const tzShort=()=>S.tz==='local'?'Zürich':S.tz==='America/New_York'?'New York':S.tz==='Europe/London'?'London':S.tz==='Asia/Tokyo'?'Tokio':'UTC';

/* ---------- Daten ---------- */
function useCount(){const d=new Date().toISOString().slice(0,10),u=store.get('crp.tduse',{d,n:0});if(u.d!==d){u.d=d;u.n=0}u.n++;store.set('crp.tduse',u)}
async function bnFetch(path){let err;for(const h of['https://api.binance.com','https://data-api.binance.vision']){try{const r=await fetch(h+path,{cache:'no-store'});if(r.ok)return await r.json();err=new Error('HTTP '+r.status)}catch(e){err=e}}throw err}
// Twelve Data Gratis: 8 Credits pro Minute (1 Credit pro Symbol). Warteschlange statt Fehler.
const TDQ={h:[]},tdCache=new Map();let tdToastAt=0;
async function tdWait(cr,prio){for(;;){const now=Date.now();TDQ.h=TDQ.h.filter(x=>now-x.t<61000);const used=TDQ.h.reduce((a,x)=>a+x.c,0),cap=prio?8:5;
 if(used+cr<=cap){TDQ.h.push({t:now,c:cr});return}
 const wait=61000-(now-TDQ.h[0].t)+100;if(prio&&now-tdToastAt>8000){tdToastAt=now;toast(`Twelve-Data-Limit (8 pro Minute): lade automatisch in ${Math.ceil(wait/1000)} s …`,'wa',4000)}
 await new Promise(r=>setTimeout(r,Math.min(wait,1000)))}}
async function tdFetch(path,o={}){const cr=o.cr||1,prio=!!o.prio;
 const c=tdCache.get(path);if(c&&Date.now()-c.t<300000)return JSON.parse(c.v);
 for(let k=0;k<3;k++){await tdWait(cr,prio);useCount();
  const r=await fetch('https://api.twelvedata.com/'+path+(path.includes('?')?'&':'?')+'apikey='+encodeURIComponent(tdKey),{cache:'no-store'});let j=null;try{j=await r.json()}catch(e){}
  if(r.status===429||(j&&j.code===429)){TDQ.h.push({t:Date.now(),c:8});continue}
  if(j&&j.status==='error')throw Object.assign(new Error(j.message||'Fehler'),{code:j.code});
  if(o.cache)tdCache.set(path,{t:Date.now(),v:JSON.stringify(j)});return j}
 throw Object.assign(new Error('Limit'),{code:429})}
const tdTime=s=>Date.parse(s.length<=10?s+'T00:00:00Z':s.replace(' ','T')+'Z')/1000;
function bnRows(rows){return rows.map(r=>({time:shift(r[0]/1000),u:r[0]/1000,open:+r[1],high:+r[2],low:+r[3],close:+r[4],volume:+r[5]}))}
function tdRows(vals){return vals.slice().reverse().map(v=>{const u=tdTime(v.datetime);return{time:shift(u),u,open:+v.open,high:+v.high,low:+v.low,close:+v.close,volume:+(v.volume||0)}})}
function banner(html){const b=$('#banner');if(!html){b.style.display='none';return}b.innerHTML=html;b.style.display='block'}
async function load(){
 const g=++gen,sym=S.sym,tf=S.tf;
 if(ws){try{ws.close()}catch(e){}ws=null}clearInterval(tdTimer);
 bars=[];T=[];hasMore=true;banner('');setMainData();feedInds();
 $('#symTxt').textContent=sym.s;document.title=sym.s+' · Chart Room Pro';
 renderLegendHead();loadDraws();renderRight();renderTicket();
 try{
  let rows,strs;
  if(sym.src==='bn'){const r=await bnFetch(`/api/v3/klines?symbol=${sym.s}&interval=${TFS[tf].bn}&limit=1000`);if(g!==gen)return;rows=bnRows(r);strs=r.slice(-200).map(x=>x[4]);hasMore=r.length>=1000}
  else{
   if(!tdKey){banner(`<p><b>${esc(sym.s)}</b> ist ${KLAB[sym.k]||'ein Wert'} von Twelve Data. Dafür brauchst du deinen Gratis-API-Key.</p><button class="btnp" onclick="document.getElementById('keyBtn').click()">Key eingeben</button>`);return}
   if(!TFS[tf].td){banner('<p>Diese Zeiteinheit gibt es bei Twelve Data nicht. Nimm 1m, 5m, 15m, 30m, 1h, 2h, 4h, 1D oder 1W.</p>');return}
   const j=await tdFetch(`time_series?symbol=${encodeURIComponent(sym.s)}&interval=${TFS[tf].td}&outputsize=5000&timezone=UTC${sym.ex?'&exchange='+encodeURIComponent(sym.ex):''}`,{prio:true,cache:true});if(g!==gen)return;
   rows=tdRows(j.values||[]);strs=(j.values||[]).slice(0,200).map(v=>v.close);hasMore=(j.values||[]).length>=5000;
  }
  if(!rows.length){banner('<p>Keine Daten für dieses Symbol.</p>');return}
  let want=null;bars=rows;if(R.on){want=R.ue||R.u+1;R.full=rows;R.sub=0;let i=rows.length-1;while(i>0&&rows[i].u+tfS()>want)i--;R.idx=Math.max(i,1);bars=rows.slice(0,R.idx+1)}T=bars.map(b=>b.time);
  if(want!=null&&rows[0].u>want)setTimeout(()=>replayCatchUp(want,g),50);
  dec=Math.max(decimalsFrom(strs),sym.k==='forex'?4:2);if(sym.src==='bn')dec=Math.min(dec,decOf(sym,bars[bars.length-1].close)+2);if(sym.k==='stock'||sym.k==='etf'||sym.k==='index')dec=clamp(dec,2,4);else if(sym.k==='forex')dec=Math.min(dec,5);
  mkMain();feedInds();
  ts.setVisibleLogicalRange({from:bars.length-160,to:bars.length+10});
  curBarOpenUTC=bars[bars.length-1].u;
  onPrice(sym,bars[bars.length-1].close,null,null,R.on);renderLegendHead();renderReplay();
  if(sym.src==='bn')openWS(g);else startTdPoll(g);
 }catch(e){if(g!==gen)return;console.warn(e);banner(`<p>Kursdaten konnten nicht geladen werden.<br><span class="mut">${esc(e.code===429?'Tageslimit oder Minutenlimit bei Twelve Data erreicht. Kurz warten.':e.code===401?'API-Key ungültig.':e.message)}</span></p><button class="btnp" id="retry">Nochmal versuchen</button>`);const r=$('#retry');if(r)r.onclick=load}
}
function applyBar(nb){
 if(R.on){const F=R.full,l=F[F.length-1];if(!l||nb.time<l.time)return;if(nb.time===l.time)F[F.length-1]=nb;else F.push(nb);R.live[symKey(S.sym)]=nb.close;return}
 if(!bars.length)return;const last=bars[bars.length-1];
 if(nb.time<last.time)return;
 if(nb.time===last.time){bars[bars.length-1]=nb;main.update(mainPoint(bars.length-1));tickInds()}
 else{bars.push(nb);T.push(nb.time);main.update(mainPoint(bars.length-1));feedInds();curBarOpenUTC=nb.u}
 onPrice(S.sym,nb.close,nb.high,nb.low);
}
function openWS(g){
 const urls=[`wss://stream.binance.com:9443/ws/${S.sym.s.toLowerCase()}@kline_${TFS[S.tf].bn}`,`wss://data-stream.binance.vision/ws/${S.sym.s.toLowerCase()}@kline_${TFS[S.tf].bn}`];let i=0;
 const go=()=>{if(g!==gen)return;const w=new WebSocket(urls[i%2]);ws=w;let ok=false;
  w.onmessage=e=>{ok=true;if(g!==gen)return;const k=JSON.parse(e.data).k;if(!k)return;applyBar({time:shift(k.t/1000),u:k.t/1000,open:+k.o,high:+k.h,low:+k.l,close:+k.c,volume:+k.v})};
  w.onclose=()=>{if(g!==gen||ws!==w)return;if(!ok)i++;setTimeout(go,ok?1000:2500)};w.onerror=()=>{try{w.close()}catch(e){}}};
 go();
}
function startTdPoll(g){
 const iv=tfS()>=14400?300000:60000;
 tdTimer=setInterval(async()=>{if(g!==gen||document.hidden)return;try{const j=await tdFetch(`time_series?symbol=${encodeURIComponent(S.sym.s)}&interval=${TFS[S.tf].td}&outputsize=2&timezone=UTC${S.sym.ex?'&exchange='+encodeURIComponent(S.sym.ex):''}`);if(g!==gen)return;for(const b of tdRows(j.values||[]))applyBar(b)}catch(e){}},iv);
}
let oldErr=0;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function loadOlder(){
 if(loadingOld||!hasMore||!bars.length)return;loadingOld=true;const g=gen,sym=S.sym;
 try{let rows;
  if(sym.src==='bn'){const r=await bnFetch(`/api/v3/klines?symbol=${sym.s}&interval=${TFS[S.tf].bn}&limit=1000&endTime=${bars[0].u*1000-1}`);rows=bnRows(r);hasMore=r.length>=1000}
  else{const end=new Date(bars[0].u*1000).toISOString().slice(0,19).replace('T',' ');const j=await tdFetch(`time_series?symbol=${encodeURIComponent(sym.s)}&interval=${TFS[S.tf].td}&outputsize=5000&timezone=UTC&end_date=${encodeURIComponent(end)}${sym.ex?'&exchange='+encodeURIComponent(sym.ex):''}`,{prio:true,cache:true});rows=tdRows(j.values||[]).filter(b=>b.time<bars[0].time);hasMore=rows.length>100}
  if(g!==gen||!rows.length){loadingOld=false;return}
  const r=ts.getVisibleLogicalRange();if(R.on){R.full=rows.concat(R.full);R.idx+=rows.length}bars=rows.concat(bars);T=bars.map(b=>b.time);setMainData();feedInds();
  if(r)try{ts.setVisibleLogicalRange({from:r.from+rows.length,to:r.to+rows.length})}catch(e){}
 oldErr=0}catch(e){if(++oldErr>=3)hasMore=false}
 loadingOld=false;
}
ts.subscribeVisibleLogicalRangeChange(r=>{if(r&&r.from<40)loadOlder();const sp=ts.scrollPosition();$('#goRT').style.display=sp<-5?'block':'none'});
$('#goRT').onclick=()=>ts.scrollToRealTime();

/* ---------- Watchlist-Preise ---------- */
let tickWS=null,tickSet='',quoteTimer=null,tdSet=null;
function priceSyms(){const m=new Map();for(const w of S.watch)m.set(symKey(w),w);for(const p of PT.pos.concat(PT.ord))m.set(p.key,p.sym);for(const a of ALERTS)m.set(a.key,a.sym);return[...m.values()]}
function startTickers(){
 const cr=priceSyms().filter(s=>s.src==='bn').map(s=>s.s.toLowerCase()+'@miniTicker').sort().join('/');
 if(cr!==tickSet){tickSet=cr;if(tickWS){tickWS.onclose=null;try{tickWS.close()}catch(e){}tickWS=null}
  if(cr){const open=(alt)=>{const w=new WebSocket((alt?'wss://data-stream.binance.vision':'wss://stream.binance.com:9443')+'/stream?streams='+cr);tickWS=w;let ok=false;w.onmessage=e=>{ok=true;const d=JSON.parse(e.data).data;if(!d)return;const sym=priceSyms().find(s=>s.src==='bn'&&s.s===d.s);if(!sym)return;prevPx[symKey(sym)]=+d.o;onPrice(sym,+d.c)};w.onclose=()=>{if(tickWS===w)setTimeout(()=>open(!ok?!alt:alt),2000)}};open(false)}}
 const ts2=priceSyms().filter(s=>s.src==='td').map(symKey).sort().join(',')+'|'+(tdKey?1:0);if(ts2!==tdSet){tdSet=ts2;clearTimeout(quoteTimer);quotes()}
}
async function quotes(){
 const td=priceSyms().filter(s=>s.src==='td');
 if(td.length&&tdKey&&!document.hidden){
  for(let i=0;i<td.length;i+=4){const part=td.slice(i,i+4);
   try{const j=await tdFetch('quote?symbol='+encodeURIComponent(part.map(s=>s.s).join(',')),{cr:part.length});const one=part.length===1?{[part[0].s]:j}:j;
    for(const s of part){const q=one[s.s];if(!q||q.status==='error'||q.close==null)continue;prevPx[symKey(s)]=+q.previous_close;if(symKey(s)!==symKey(S.sym)||!bars.length)onPrice(s,+q.close)}}catch(e){}

  }
 }
 quoteTimer=setTimeout(quotes,600000);
}

/* ---------- Koordinaten ---------- */
let AX={a:8,b:0};
function updAX(){const x0=ts.logicalToCoordinate(0),x1=ts.logicalToCoordinate(1000);if(x0!=null&&x1!=null&&x1!==x0)AX={a:(x1-x0)/1000,b:x0}}
const lToX=l=>AX.a*l+AX.b,xToL=x=>(x-AX.b)/AX.a;
function tToL(t){const n=T.length;if(!n)return 0;const iv=tfS();if(t<=T[0])return(t-T[0])/iv;if(t>=T[n-1])return n-1+(t-T[n-1])/iv;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(T[m]<=t)lo=m;else hi=m}return lo+(t-T[lo])/(T[hi]-T[lo])}
function lToT(l){const n=T.length;const iv=tfS();if(!n)return 0;if(l<=0)return T[0]+l*iv;if(l>=n-1)return T[n-1]+(l-n+1)*iv;const i=Math.floor(l);return T[i]+(l-i)*(T[i+1]-T[i])}
const pToY=p=>main?main.priceToCoordinate(p):null,yToP=y=>main?main.coordinateToPrice(y):null;
const xy=pt=>({x:lToX(tToL(pt.t)),y:pToY(pt.p)});
function toPt(x,y,free){let l=xToL(x);if(!free)l=Math.round(l);let p=yToP(y);
 if(S.magnet&&!free&&bars.length){const i=clamp(Math.round(l),0,bars.length-1);if(Math.abs(i-l)<1){const b=bars[i];let best=p,bd=Infinity;for(const v of[b.open,b.high,b.low,b.close]){const d=Math.abs(pToY(v)-y);if(d<bd){bd=d;best=v}}if(bd<40)p=best}}
 return{t:lToT(l),p}}
let PW=0,PH=0,FW=0;
function sizeOv(){let ps;try{ps=chart.paneSize(0)}catch(e){return}PW=ps.width;PH=ps.height;FW=cw.clientWidth;const dpr=devicePixelRatio||1;if(ov.width!==Math.round(FW*dpr)||ov.height!==Math.round(PH*dpr)){ov.width=Math.round(FW*dpr);ov.height=Math.round(PH*dpr);ov.style.width=FW+'px';ov.style.height=PH+'px'}cx.setTransform(dpr,0,0,dpr,0,0)}

/* ---------- Zeichnungen: Speicher & Verlauf ---------- */
const dKey=()=>'crp.d.'+symKey(S.sym);
function loadDraws(){draws=store.get(dKey(),[]).map(d=>{const old=d.v!==2;d.pts=d.pts.map(p=>{const u=old?p.t+new Date(p.t*1000).getTimezoneOffset()*60:p.t;return{t:shift(u),p:p.p}});delete d.v;return d});sel=null;hist=[];redo=[];renderFtb();renderRight()}
function saveDraws(){store.set(dKey(),draws.map(d=>{const c=Object.assign({},d,{v:2,pts:d.pts.map(p=>({t:unshift(p.t),p:p.p}))});delete c._bb;return c}))}
function snap(){hist.push(JSON.stringify(draws));if(hist.length>100)hist.shift();redo=[]}
function undo(){if(!hist.length)return;redo.push(JSON.stringify(draws));draws=JSON.parse(hist.pop());sel=null;saveDraws();renderFtb();renderRight()}
function redoF(){if(!redo.length)return;hist.push(JSON.stringify(draws));draws=JSON.parse(redo.pop());sel=null;saveDraws();renderFtb();renderRight()}
const getSel=()=>draws.find(d=>d.id===sel);

/* ---------- Zeichnungen: Rendering ---------- */
const FONT='12px -apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,Ubuntu,sans-serif';
function hexA(h,a){if(!h||h[0]!=='#')return h;const n=parseInt(h.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`}
function dashOf(s){return s==='dash'?[6,4]:s==='dot'?[2,3]:[]}
function lineThrough(a,b,mode){// mode: seg|ray|ext → endpoints clipped to viewport
 const dx=b.x-a.x,dy=b.y-a.y;if(mode==='seg')return[a,b];const big=1e5/Math.max(1e-6,Math.hypot(dx,dy));
 const B={x:b.x+dx*big,y:b.y+dy*big};if(mode==='ray')return[a,B];return[{x:a.x-dx*big,y:a.y-dy*big},B]}
function lbl(txt,x,y,bg,fg='#fff',al='center',bl='middle'){cx.font=FONT;const w=cx.measureText(txt).width+12,h=20;let lx=al==='center'?x-w/2:al==='right'?x-w:x;let ly=bl==='middle'?y-h/2:bl==='bottom'?y-h:y;cx.fillStyle=bg;rr(lx,ly,w,h,3);cx.fill();cx.fillStyle=fg;cx.textAlign='left';cx.textBaseline='middle';cx.fillText(txt,lx+6,ly+h/2+.5);return{x:lx,y:ly,w,h}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
const pctTxt=(a,b)=>((b-a)/a*100).toFixed(2).replace('.',',')+'%';
function durTxt(s){s=Math.abs(s);const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return(d?d+'T ':'')+(h?h+'h ':'')+(!d&&m?m+'m':'')||'0m'}
function posGeom(d){const e=xy(d.pts[0]),t=xy(d.pts[1]),s=xy(d.pts[2]);return{x0:e.x,x1:t.x,ye:e.y,yt:t.y,ys:s.y}}
function drawOne(d,isSel){
 if(d.hidden)return;const col=d.style.color,w=d.style.width||2;const P2=d.pts.map(xy);if(P2.some(p=>p.y==null||isNaN(p.x)))return;
 cx.save();cx.strokeStyle=col;cx.fillStyle=col;cx.lineWidth=w;cx.setLineDash(dashOf(d.style.dash));cx.lineCap='round';cx.lineJoin='round';
 const seg=(a,b)=>{cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()};
 const [a,b,c]=P2;
 switch(d.type){
  case 'trend':seg(a,b||a);break;
  case 'ray':{const[p,q]=lineThrough(a,b,'ray');seg(p,q);break}
  case 'ext':{const[p,q]=lineThrough(a,b,'ext');seg(p,q);break}
  case 'arrowline':{seg(a,b);const an=Math.atan2(b.y-a.y,b.x-a.x),L1=10+w*2;cx.setLineDash([]);cx.beginPath();cx.moveTo(b.x,b.y);cx.lineTo(b.x-L1*Math.cos(an-.45),b.y-L1*Math.sin(an-.45));cx.moveTo(b.x,b.y);cx.lineTo(b.x-L1*Math.cos(an+.45),b.y-L1*Math.sin(an+.45));cx.stroke();break}
  case 'hline':seg({x:0,y:a.y},{x:PW,y:a.y});cx.setLineDash([]);lbl(fmt(d.pts[0].p),PW+1,a.y,col,'#fff','left');break;
  case 'hray':seg(a,{x:PW,y:a.y});cx.setLineDash([]);lbl(fmt(d.pts[0].p),PW+1,a.y,col,'#fff','left');break;
  case 'vline':seg({x:a.x,y:0},{x:a.x,y:PH});break;
  case 'crossline':seg({x:0,y:a.y},{x:PW,y:a.y});seg({x:a.x,y:0},{x:a.x,y:PH});cx.setLineDash([]);lbl(fmt(d.pts[0].p),PW+1,a.y,col,'#fff','left');break;
  case 'channel':{if(!b)break;const q=c||b;const dp=d.pts[2]?d.pts[2].p-lineP(d.pts[0],d.pts[1],d.pts[2].t):0;const a2=xy({t:d.pts[0].t,p:d.pts[0].p+dp}),b2=xy({t:d.pts[1].t,p:d.pts[1].p+dp});
   cx.fillStyle=hexA(col,.12);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.lineTo(b2.x,b2.y);cx.lineTo(a2.x,a2.y);cx.closePath();cx.fill();seg(a,b);seg(a2,b2);
   cx.setLineDash([4,4]);cx.lineWidth=1;seg({x:(a.x+a2.x)/2,y:(a.y+a2.y)/2},{x:(b.x+b2.x)/2,y:(b.y+b2.y)/2});break}
  case 'fib':{if(!b)break;const x0=Math.min(a.x,b.x),x1=d.style.extend?PW:Math.max(a.x,b.x);const pa=d.pts[0].p,pb=d.pts[1].p;let prev=null;
   cx.setLineDash([]);cx.lineWidth=1;for(const[lv,lc]of FIBL){const pr=pb+(pa-pb)*lv,y=pToY(pr);if(y==null)continue;if(prev!=null){cx.fillStyle=hexA(lc,.1);cx.fillRect(x0,Math.min(prev,y),x1-x0,Math.abs(y-prev))}cx.strokeStyle=lc;seg({x:x0,y},{x:x1,y});cx.fillStyle=lc;cx.font=FONT;cx.textAlign='right';cx.textBaseline='middle';cx.fillText(`${lv} (${fmt(pr)})`,x0-6,y);prev=y}
   cx.strokeStyle=hexA(col,.8);cx.setLineDash([4,4]);seg(a,b);break}
  case 'fibext':{if(!c){if(b){cx.setLineDash([4,4]);seg(a,b)}break}const mv=d.pts[1].p-d.pts[0].p,x0=c.x,x1=d.style.extend?PW:c.x+Math.max(40,Math.abs(b.x-a.x));let prev=null;cx.setLineDash([]);cx.lineWidth=1;
   for(const[lv,lc]of FIBX){const pr=d.pts[2].p+mv*lv,y=pToY(pr);if(y==null)continue;if(prev!=null){cx.fillStyle=hexA(lc,.1);cx.fillRect(x0,Math.min(prev,y),x1-x0,Math.abs(y-prev))}cx.strokeStyle=lc;seg({x:x0,y},{x:x1,y});cx.fillStyle=lc;cx.font=FONT;cx.textAlign='left';cx.textBaseline='bottom';cx.fillText(`${lv} (${fmt(pr)})`,x0+4,y-2);prev=y}
   cx.strokeStyle=hexA(col,.8);cx.setLineDash([4,4]);seg(a,b);seg(b,c);break}
  case 'rect':{if(!b)break;const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),W=Math.abs(b.x-a.x),H=Math.abs(b.y-a.y);cx.fillStyle=hexA(col,.18);cx.fillRect(x,y,W,H);cx.strokeRect(x,y,W,H);break}
  case 'ellipse':{if(!b)break;cx.beginPath();cx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,Math.PI*2);cx.fillStyle=hexA(col,.15);cx.fill();cx.stroke();break}
  case 'triangle':{cx.beginPath();cx.moveTo(a.x,a.y);for(const p of P2.slice(1))cx.lineTo(p.x,p.y);if(P2.length===3)cx.closePath();cx.fillStyle=hexA(col,.15);if(P2.length===3)cx.fill();cx.stroke();break}
  case 'path':case 'brush':{cx.beginPath();cx.moveTo(a.x,a.y);for(const p of P2.slice(1))cx.lineTo(p.x,p.y);cx.stroke();if(d.type==='path'&&P2.length>1){const q=P2[P2.length-1],o=P2[P2.length-2],an=Math.atan2(q.y-o.y,q.x-o.x);cx.setLineDash([]);cx.beginPath();cx.moveTo(q.x,q.y);cx.lineTo(q.x-12*Math.cos(an-.45),q.y-12*Math.sin(an-.45));cx.moveTo(q.x,q.y);cx.lineTo(q.x-12*Math.cos(an+.45),q.y-12*Math.sin(an+.45));cx.stroke()}break}
  case 'text':{const fs=d.style.fs||16;cx.font=`${fs}px -apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,sans-serif`;cx.textBaseline='top';cx.textAlign='left';const lines=(d.style.text||'Text').split('\n');let mw=0;lines.forEach((l,i)=>{cx.fillText(l,a.x,a.y+i*fs*1.25);mw=Math.max(mw,cx.measureText(l).width)});d._bb={x:a.x,y:a.y,w:mw,h:lines.length*fs*1.25};break}
  case 'note':{const fs=14;cx.font=`${fs}px -apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,sans-serif`;const lines=(d.style.text||'Notiz').split('\n');let mw=0;for(const l of lines)mw=Math.max(mw,cx.measureText(l).width);const W=mw+20,H=lines.length*fs*1.3+14,bx=a.x-14,by=a.y-H-12;
   cx.fillStyle=col;rr(bx,by,W,H,5);cx.fill();cx.beginPath();cx.moveTo(a.x-6,by+H-1);cx.lineTo(a.x,a.y);cx.lineTo(a.x+6,by+H-1);cx.fill();cx.fillStyle='#fff';cx.textBaseline='top';cx.textAlign='left';lines.forEach((l,i)=>cx.fillText(l,bx+10,by+8+i*fs*1.3));d._bb={x:bx,y:by,w:W,h:H+12};break}
  case 'prange':case 'drange':case 'dprange':{if(!b)break;const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),W=Math.abs(b.x-a.x),H=Math.abs(b.y-a.y);const upd=d.pts[1].p>=d.pts[0].p;const cc=d.type==='dprange'?(upd?'#2962ff':'#f23645'):col;
   cx.fillStyle=hexA(cc,.15);if(d.type==='prange')cx.fillRect(x,y,W,H);else if(d.type==='drange')cx.fillRect(x,y,W,H);else cx.fillRect(x,y,W,H);
   cx.strokeStyle=cc;cx.lineWidth=1.5;cx.setLineDash([]);
   if(d.type!=='drange'){seg({x:x,y:a.y},{x:x+W,y:a.y});seg({x:x,y:b.y},{x:x+W,y:b.y});const mx=x+W/2;seg({x:mx,y:a.y},{x:mx,y:b.y});const dir=b.y<a.y?1:-1;cx.beginPath();cx.moveTo(mx-5,b.y+dir*7);cx.lineTo(mx,b.y);cx.lineTo(mx+5,b.y+dir*7);cx.stroke()}
   if(d.type!=='prange'){seg({x:a.x,y},{x:a.x,y:y+H});seg({x:b.x,y},{x:b.x,y:y+H});const my=y+H/2;seg({x:a.x,y:my},{x:b.x,y:my});const dir=b.x>a.x?-1:1;cx.beginPath();cx.moveTo(b.x+dir*7,my-5);cx.lineTo(b.x,my);cx.lineTo(b.x+dir*7,my+5);cx.stroke()}
   const dp=d.pts[1].p-d.pts[0].p,nb=Math.round(tToL(d.pts[1].t)-tToL(d.pts[0].t)),dt=d.pts[1].t-d.pts[0].t;const parts=[];
   if(d.type!=='drange')parts.push(`${dp>=0?'+':''}${fmt(dp)} (${pctTxt(d.pts[0].p,d.pts[1].p)})`);if(d.type!=='prange')parts.push(`${nb} Balken, ${durTxt(dt)}`);
   if(d.type==='dprange'&&bars.length){const i0=clamp(Math.round(Math.min(tToL(d.pts[0].t),tToL(d.pts[1].t))),0,bars.length-1),i1=clamp(Math.round(Math.max(tToL(d.pts[0].t),tToL(d.pts[1].t))),0,bars.length-1);let v=0;for(let i=i0;i<=i1;i++)v+=bars[i].volume||0;if(v)parts.push('Vol '+(v>=1e6?(v/1e6).toFixed(2)+' Mio':v>=1e3?(v/1e3).toFixed(1)+' K':v.toFixed(0)))}
   const ly=b.y<a.y?Math.min(a.y,b.y)-14:Math.max(a.y,b.y)+14;cx.font=FONT;const tw=Math.max(...parts.map(p=>cx.measureText(p).width))+16,th=parts.length*16+8;const lx=x+W/2-tw/2,lyy=b.y<a.y?ly-th+10:ly-10;
   cx.fillStyle=cc;rr(lx,lyy,tw,th,4);cx.fill();cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='top';parts.forEach((p,i)=>cx.fillText(p,x+W/2,lyy+5+i*16));break}
  case 'long':case 'short':{const g=posGeom(d),x=Math.min(g.x0,g.x1),W=Math.abs(g.x1-g.x0);cx.setLineDash([]);
   cx.fillStyle='rgba(8,153,129,.22)';cx.fillRect(x,Math.min(g.ye,g.yt),W,Math.abs(g.yt-g.ye));cx.fillStyle='rgba(242,54,69,.22)';cx.fillRect(x,Math.min(g.ye,g.ys),W,Math.abs(g.ys-g.ye));
   cx.strokeStyle='#787b86';cx.lineWidth=1;seg({x,y:g.ye},{x:x+W,y:g.ye});
   const e=d.pts[0].p,tp=d.pts[1].p,sl=d.pts[2].p,rw=Math.abs(tp-e),rk=Math.abs(e-sl),rr2=rk?rw/rk:0;
   const eq=equity(),riskAmt=eq*(PT.risk/100),qty=rk?riskAmt/rk:0;
   if(isSel||hover===d.id){
    lbl(`Ziel: ${fmt(tp)} (${pctTxt(e,tp)}) ${sgnMoney(qty*rw)}`,x+W/2,Math.min(g.yt,g.ye)===g.yt?g.yt-12:g.yt+12,'#089981');
    lbl(`Stop: ${fmt(sl)} (${pctTxt(e,sl)}) ${sgnMoney(-qty*rk)}`,x+W/2,g.ys>g.ye?g.ys+12:g.ys-12,'#f23645');
    lbl(`${d.type==='long'?'Long':'Short'} · Menge ${+qty.toPrecision(4)} · Risiko ${PT.risk}% · R:R ${rr2.toFixed(2)}`,x+W/2,g.ye,'#787b86');
   }else lbl(`R:R ${rr2.toFixed(2)}`,x+W/2,g.ye,hexA('#787b86',.9));
   break}
 }
 cx.restore();
 if(isSel&&!d.locked)for(const h of handles(d)){cx.beginPath();cx.arc(h.x,h.y,5,0,Math.PI*2);cx.fillStyle=css('--bg');cx.fill();cx.lineWidth=1.5;cx.strokeStyle='#2962ff';cx.stroke()}
}
function lineP(p0,p1,t){const l0=tToL(p0.t),l1=tToL(p1.t),l=tToL(t);if(l1===l0)return p0.p;return p0.p+(p1.p-p0.p)*(l-l0)/(l1-l0)}
function handles(d){
 if(d.type==='brush')return[];
 if(d.type==='long'||d.type==='short'){const g=posGeom(d);return[{x:g.x0,y:g.ye,i:'e'},{x:g.x0,y:g.yt,i:'t'},{x:g.x0,y:g.ys,i:'s'},{x:g.x1,y:g.ye,i:'r'}]}
 if(d.type==='hline')return[{x:PW/2,y:pToY(d.pts[0].p),i:0}];
 if(d.type==='vline')return[{x:xy(d.pts[0]).x,y:PH/2,i:0}];
 return d.pts.map((p,i)=>{const q=xy(p);return{x:q.x,y:q.y,i}});
}
function setHandle(d,i,pt,orig){
 if(d.type==='long'||d.type==='short'){if(i==='e'){d.pts[0]={t:pt.t,p:pt.p}}else if(i==='t'){d.pts[1].p=pt.p}else if(i==='s'){d.pts[2].p=pt.p}else{d.pts[1].t=pt.t;d.pts[2].t=pt.t}return}
 if(d.type==='hline'){d.pts[0].p=pt.p;return}if(d.type==='vline'){d.pts[0].t=pt.t;return}
 d.pts[i]=pt;
}

/* ---------- Hit-Test ---------- */
function dSeg(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;t=clamp(t,0,1);return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function inPoly(p,ps){let c=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){if((ps[i].y>p.y)!==(ps[j].y>p.y)&&p.x<(ps[j].x-ps[i].x)*(p.y-ps[i].y)/(ps[j].y-ps[i].y)+ps[i].x)c=!c}return c}
function hitD(d,p){
 if(d.hidden)return false;const P2=d.pts.map(xy),[a,b,c]=P2,tol=6;if(P2.some(q=>q.y==null))return false;
 switch(d.type){
  case 'trend':case 'arrowline':return dSeg(p,a,b)<tol;case 'ray':{const[q,r]=lineThrough(a,b,'ray');return dSeg(p,q,r)<tol}case 'ext':{const[q,r]=lineThrough(a,b,'ext');return dSeg(p,q,r)<tol}
  case 'hline':return Math.abs(p.y-a.y)<tol;case 'hray':return p.x>=a.x-tol&&Math.abs(p.y-a.y)<tol;case 'vline':return Math.abs(p.x-a.x)<tol;case 'crossline':return Math.abs(p.y-a.y)<tol||Math.abs(p.x-a.x)<tol;
  case 'channel':{const dp=d.pts[2].p-lineP(d.pts[0],d.pts[1],d.pts[2].t);const a2=xy({t:d.pts[0].t,p:d.pts[0].p+dp}),b2=xy({t:d.pts[1].t,p:d.pts[1].p+dp});return inPoly(p,[a,b,b2,a2])||dSeg(p,a,b)<tol||dSeg(p,a2,b2)<tol}
  case 'fib':{const x0=Math.min(a.x,b.x),x1=d.style.extend?PW:Math.max(a.x,b.x);const ys=FIBL.map(([l])=>pToY(d.pts[1].p+(d.pts[0].p-d.pts[1].p)*l));return p.x>=x0-tol&&p.x<=x1+tol&&p.y>=Math.min(...ys)-tol&&p.y<=Math.max(...ys)+tol}
  case 'fibext':{const mv=d.pts[1].p-d.pts[0].p,x0=c.x,x1=d.style.extend?PW:c.x+Math.max(40,Math.abs(b.x-a.x));const ys=FIBX.map(([l])=>pToY(d.pts[2].p+mv*l));return(p.x>=x0-tol&&p.x<=x1+tol&&p.y>=Math.min(...ys)-tol&&p.y<=Math.max(...ys)+tol)||dSeg(p,a,b)<tol||dSeg(p,b,c)<tol}
  case 'rect':case 'prange':case 'drange':case 'dprange':return p.x>=Math.min(a.x,b.x)-tol&&p.x<=Math.max(a.x,b.x)+tol&&p.y>=Math.min(a.y,b.y)-tol&&p.y<=Math.max(a.y,b.y)+tol;
  case 'ellipse':{const rx=Math.abs(b.x-a.x)/2+tol,ry=Math.abs(b.y-a.y)/2+tol;return((p.x-(a.x+b.x)/2)/rx)**2+((p.y-(a.y+b.y)/2)/ry)**2<=1}
  case 'triangle':return inPoly(p,P2)||dSeg(p,a,b)<tol||dSeg(p,b,c)<tol||dSeg(p,c,a)<tol;
  case 'path':case 'brush':for(let i=1;i<P2.length;i++)if(dSeg(p,P2[i-1],P2[i])<tol)return true;return false;
  case 'text':case 'note':{const bb=d._bb;return bb&&p.x>=bb.x-4&&p.x<=bb.x+bb.w+4&&p.y>=bb.y-4&&p.y<=bb.y+bb.h+4}
  case 'long':case 'short':{const g=posGeom(d);const y0=Math.min(g.ye,g.yt,g.ys),y1=Math.max(g.ye,g.yt,g.ys);return p.x>=Math.min(g.x0,g.x1)-tol&&p.x<=Math.max(g.x0,g.x1)+tol&&p.y>=y0-tol&&p.y<=y1+tol}
 }return false;
}
function hitAny(p){for(let i=draws.length-1;i>=0;i--)if(hitD(draws[i],p))return draws[i];return null}
function hitHandle(d,p){if(!d||d.locked||lockAll)return null;for(const h of handles(d))if(Math.hypot(h.x-p.x,h.y-p.y)<8)return h;return null}

/* ---------- Papertrading ---------- */
const MYACC={start:40,bal:40,lev:5,risk:2,fee:0.05};
function ptDefaults(){return store.get('crp.myacc',false)?MYACC:{start:10000,bal:10000,lev:10,risk:1,fee:0.05}}
const PT=Object.assign({start:10000,bal:10000,lev:10,risk:1,fee:0.05},ptDefaults(),{pos:[],ord:[],hist:[],seq:1},store.get('crp.paper',{}));
const savePT=()=>{store.set(R.on?'crp.paper.replay':'crp.paper',PT);renderAcct();renderBottom();startTickers()};
const pnlOf=(p,px)=>(px-p.entry)*p.qty*(p.side==='buy'?1:-1);
const pxOf=key=>lastPx[key];
function equity(){let e=PT.bal;for(const p of PT.pos){const px=pxOf(p.key);if(px!=null)e+=pnlOf(p,px)}return e}
function marginUsed(){return PT.pos.reduce((s,p)=>s+p.entry*p.qty/PT.lev,0)}
function openPos(sym,side,qty,price,sl,tp,why){
 const fee=price*qty*PT.fee/100;PT.bal-=fee;
 const p={id:PT.seq++,key:symKey(sym),sym,side,qty,entry:price,sl:sl||null,sl0:sl||null,tp:tp||null,time:Date.now(),fee};PT.pos.push(p);
 toast(`${side==='buy'?'Gekauft':'Verkauft'}: ${+qty.toPrecision(6)} ${sym.s} @ ${fmtS(price,sym)}${why?' ('+why+')':''}`,side==='buy'?'up':'dn');beep(side==='buy'?660:440);savePT();
}
function closePos(id,price,why){const i=PT.pos.findIndex(p=>p.id===id);if(i<0)return;const p=PT.pos[i];if(price==null)price=pxOf(p.key);if(price==null)return toast('Kein aktueller Kurs für '+p.sym.s,'wa');
 const fee=price*p.qty*PT.fee/100,pnl=pnlOf(p,price);PT.bal+=pnl-fee;PT.pos.splice(i,1);
 PT.hist.unshift({id:p.id,sym:p.sym,side:p.side,qty:p.qty,entry:p.entry,exit:price,pnl:pnl-fee-p.fee,gross:pnl,open:p.time,close:Date.now(),why:why||'Manuell',sl0:p.sl0??p.sl});if(PT.hist.length>1000)PT.hist.pop();
 toast(`${p.sym.s} geschlossen (${why||'Manuell'}): ${sgnMoney(pnl-fee-p.fee)} USD`,pnl>=0?'up':'dn');beep(pnl>=0?880:300);savePT()}
function placeOrder(sym,side,type,qty,price,sl,tp){
 if(!(qty>0))return toast('Menge fehlt','wa');
 if(type==='market'){const px=pxOf(symKey(sym));if(px==null)return toast('Noch kein Kurs','wa');const p=openPos(sym,side,qty,px,sl,tp);return}
 if(!(price>0))return toast('Preis fehlt','wa');
 PT.ord.push({id:PT.seq++,key:symKey(sym),sym,side,type,qty,price,sl:sl||null,tp:tp||null,time:Date.now()});toast(`${type==='limit'?'Limit':'Stop'}-Order: ${side==='buy'?'Kauf':'Verkauf'} ${+qty.toPrecision(6)} ${sym.s} @ ${fmtS(price,sym)}`);savePT();
}
function checkFills(key,px,hi,lo){
 let ch=false;hi=hi??px;lo=lo??px;
 for(const o of PT.ord.slice()){if(o.key!==key)continue;let f=false;
  if(o.type==='limit')f=o.side==='buy'?lo<=o.price:hi>=o.price;else f=o.side==='buy'?hi>=o.price:lo<=o.price;
  if(f){PT.ord=PT.ord.filter(x=>x!==o);openPos(o.sym,o.side,o.qty,o.type==='limit'?o.price:(o.side==='buy'?Math.max(o.price,px):Math.min(o.price,px)),o.sl,o.tp,o.type==='limit'?'Limit ausgeführt':'Stop ausgeführt');ch=true}}
 for(const p of PT.pos.slice()){if(p.key!==key)continue;
  if(p.sl!=null&&(p.side==='buy'?lo<=p.sl:hi>=p.sl)){closePos(p.id,p.sl,'Stop-Loss');ch=true;continue}
  if(p.tp!=null&&(p.side==='buy'?hi>=p.tp:lo<=p.tp)){closePos(p.id,p.tp,'Take-Profit');ch=true}}
 return ch;
}

/* ---------- Alarme ---------- */
let ALERTS=store.get('crp.alerts',[]);
const saveAl=()=>{store.set('crp.alerts',ALERTS);renderRight();startTickers()};
function checkAlerts(key,px,prev){if(prev==null)return;for(const a of ALERTS.slice()){if(a.key!==key)continue;if((prev<a.price&&px>=a.price)||(prev>a.price&&px<=a.price)){ALERTS=ALERTS.filter(x=>x!==a);saveAl();
 const m=`Alarm ${a.sym.s}: Preis ${px>=a.price?'über':'unter'} ${fmtS(a.price,a.sym)}${a.note?' · '+a.note:''}`;toast(m,'wa',9000);beep(988,.25);setTimeout(()=>beep(1318,.25),260);
 try{if(Notification.permission==='granted')new Notification('Chart Room Pro',{body:m})}catch(e){}}}}

/* ---------- Preis-Ereignis ---------- */
let renderQ=0;
function onPrice(sym,px,hi,lo,fromReplay){
 const key=symKey(sym);if(R.on&&key===symKey(S.sym)&&!fromReplay){R.live[key]=px;return}const prev=lastPx[key];lastPx[key]=px;
 checkFills(key,px,hi,lo);checkAlerts(key,px,prev);
 if(!renderQ)renderQ=setTimeout(()=>{renderQ=0;renderWatchPrices();renderAcct();if(S.btab==='pos')renderBottomLive();renderTicketPrices()},250);
}

/* ---------- Overlay: Handels-Linien ---------- */
let tradeTargets=[],posBtns=[];
const TPC='#089981',SLC='#ff9800',DARKB='#131722';
const inBox=(p,b)=>b&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;
function circBtn(x,y,r,fill,stroke,glyph,gc){cx.beginPath();cx.arc(x,y,r,0,Math.PI*2);cx.fillStyle=fill;cx.fill();cx.lineWidth=1.2;cx.strokeStyle=stroke;cx.stroke();cx.fillStyle=gc||'#fff';cx.strokeStyle=gc||'#fff';cx.lineWidth=1.6;
 if(glyph==='x'){cx.beginPath();cx.moveTo(x-3.5,y-3.5);cx.lineTo(x+3.5,y+3.5);cx.moveTo(x+3.5,y-3.5);cx.lineTo(x-3.5,y+3.5);cx.stroke()}
 else if(glyph==='-'){cx.beginPath();cx.moveTo(x-4,y);cx.lineTo(x+4,y);cx.stroke()}
 else if(glyph==='rev'){cx.lineWidth=1.3;cx.beginPath();cx.moveTo(x-2.5,y+4);cx.lineTo(x-2.5,y-4);cx.lineTo(x-4.5,y-2);cx.moveTo(x+2.5,y-4);cx.lineTo(x+2.5,y+4);cx.lineTo(x+4.5,y+2);cx.stroke()}
 return{x:x-r,y:y-r,w:2*r,h:2*r}}
function segLabel(xr,y,parts,border){cx.font=FONT;const h=22;const ws=parts.map(q=>q.w||cx.measureText(q.t).width+14);const W=ws.reduce((a,b)=>a+b,0);let x=xr-W;const x0=x;
 cx.save();rr(x0,y-h/2,W,h,4);cx.clip();parts.forEach((q,i)=>{cx.fillStyle=q.bg;cx.fillRect(x,y-h/2,ws[i],h);cx.fillStyle=q.fg;cx.textAlign='left';cx.textBaseline='middle';
  if(q.grip){for(const dx of[-2.5,2.5])for(const dy of[-4,0,4]){cx.beginPath();cx.arc(x+ws[i]/2+dx,y+dy,1.2,0,7);cx.fill()}}else cx.fillText(q.t,x+7,y+.5);x+=ws[i]});cx.restore();
 cx.lineWidth=1.2;cx.strokeStyle=border;rr(x0+.5,y-h/2+.5,W-1,h-1,4);cx.stroke();return{x:x0,y:y-h/2,w:W,h}}
function drawPosTV(p,px){
 const L=p.side==='buy',col=L?'#2962ff':'#f23645',ey=pToY(p.entry);const xr=Math.max(260,PW-90);const pl=px!=null?pnlOf(p,px):0;const q=String(+p.qty.toPrecision(6));
 const dr=drag&&drag.trade&&drag.trade.ref===p?drag.trade.f:null;
 // Zone beim Ziehen
 for(const f of['tp','sl'])if(p[f]!=null&&(dr===f)){const y2=pToY(p[f]);if(ey!=null&&y2!=null){cx.fillStyle=hexA(f==='tp'?TPC:SLC,.16);cx.fillRect(0,Math.min(ey,y2),PW,Math.abs(y2-ey))}}
 const hl=(price,color,dash,w)=>{const y=pToY(price);if(y==null||y<-10||y>PH+10)return null;cx.save();cx.strokeStyle=color;cx.lineWidth=w||1;cx.setLineDash(dash);cx.beginPath();cx.moveTo(0,y);cx.lineTo(PW,y);cx.stroke();cx.restore();lbl(fmt(price),PW+1,y,color,'#fff','left');return y};
 // TP / SL Linien
 for(const f of['tp','sl']){if(p[f]==null)continue;const c=f==='tp'?TPC:SLC;const y=hl(p[f],c,f==='tp'?[8,3,2,3]:[5,4]);if(y==null)continue;const v=pnlOf(p,p[f]);
  const b=segLabel(xr,y,[{grip:1,w:16,bg:c,fg:'#fff'},{t:q,bg:DARKB,fg:c},{t:'|',w:12,bg:DARKB,fg:hexA(c,.6)},{t:sgnMoney(v)+' USD',bg:DARKB,fg:c}],c);
  tradeTargets.push({y,box:b,k:'pos',ref:p,f,drag:true});
  const cb=circBtn(b.x-16,y,9,DARKB,c,'-',c);posBtns.push({box:cb,act:'rm'+f,ref:p})}
 // Positionslinie
 if(ey==null||ey<-10||ey>PH+10)return;
 hl(p.entry,col,[],1.2);
 const b=segLabel(xr,ey,[{t:q,bg:col,fg:'#fff'},{t:sgnMoney(pl)+' USD',bg:DARKB,fg:pl>=0?TPC:'#f23645'}],col);
 const c1=circBtn(b.x-16,ey,10,col,col,'rev');posBtns.push({box:c1,act:'rev',ref:p});
 const c0=circBtn(b.x-40,ey,10,col,col,'x');posBtns.push({box:c0,act:'close',ref:p});
 // TP/SL Knöpfe zum Herausziehen
 const pill=(f,dy)=>{const t=f.toUpperCase();cx.font='10px -apple-system,BlinkMacSystemFont,sans-serif';const w=26,h=16,x=b.x+6,y=ey+dy-h/2;cx.fillStyle=DARKB;rr(x,y,w,h,3);cx.fill();cx.strokeStyle='#5d606b';cx.lineWidth=1;cx.stroke();cx.fillStyle='#d1d4dc';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t,x+w/2,y+h/2+.5);
  posBtns.push({box:{x,y,w,h},act:'new'+f,ref:p})};
 if(p.tp==null)pill('tp',L?-22:22);if(p.sl==null)pill('sl',L?22:-22);
}
function tradeLines(){
 tradeTargets=[];posBtns=[];const key=symKey(S.sym);const R=FW;
 const line=(price,color,text,dashed,target,closeId)=>{const y=pToY(price);if(y==null||y<-10||y>PH+10)return;cx.save();cx.strokeStyle=color;cx.lineWidth=1;cx.setLineDash(dashed?[5,4]:[]);cx.beginPath();cx.moveTo(0,y);cx.lineTo(PW,y);cx.stroke();cx.setLineDash([]);
  const r=lbl(text,PW-80,y,color,'#fff','right');let cr=null;if(closeId!=null){cx.fillStyle=css('--panel');cx.strokeStyle=color;rr(r.x+r.w+2,r.y,20,20,3);cx.fill();cx.stroke();cx.fillStyle=color;cx.textAlign='center';cx.fillText('✕',r.x+r.w+12,r.y+10.5);cr={x:r.x+r.w+2,y:r.y,w:20,h:20}}
  lbl(fmt(price),PW+1,y,color,'#fff','left');cx.restore();if(target)tradeTargets.push(Object.assign({y,box:r,cbox:cr},target))};
 const px=pxOf(key);
 for(const p of PT.pos){if(p.key!==key)continue;drawPosTV(p,px)}
 for(const o of PT.ord){if(o.key!==key)continue;line(o.price,'#ff9800',`${o.type==='limit'?'LIMIT':'STOP'} ${o.side==='buy'?'KAUF':'VERKAUF'} ${+o.qty.toPrecision(5)}`,true,{k:'ord',ref:o,f:'price',drag:true},'o'+o.id);
  if(o.sl!=null)line(o.sl,hexA('#f23645',.7),'SL',true,{k:'ord',ref:o,f:'sl',drag:true});if(o.tp!=null)line(o.tp,hexA('#089981',.7),'TP',true,{k:'ord',ref:o,f:'tp',drag:true})}
 for(const a of ALERTS){if(a.key!==key)continue;line(a.price,'#ff9800',`🔔 ${a.note||'Alarm'}`,true,{k:'al',ref:a,f:'price',drag:true},'a'+a.id)}
 if(TK.open&&bars.length){const ep=TK.type==='market'?px:TK.price;if(TK.type!=='market'&&ep)line(ep,'#787b86','Einstieg',true,{k:'tk',f:'price',drag:true});
  if(TK.slOn&&TK.sl)line(TK.sl,'#f23645','Stop-Loss',true,{k:'tk',f:'sl',drag:true});if(TK.tpOn&&TK.tp)line(TK.tp,'#089981','Take-Profit',true,{k:'tk',f:'tp',drag:true})}
}
function countdown(){
 if(R.on||!bars.length||tfS()>=86400||!main)return;const last=bars[bars.length-1];const y=pToY(last.close);if(y==null)return;
 let left=Math.max(0,Math.round(curBarOpenUTC+tfS()-Date.now()/1000));if(left>tfS())return;const h=Math.floor(left/3600),m=Math.floor(left%3600/60),s=left%60;
 const t=(h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
 const up=last.close>=last.open;cx.font='11px -apple-system,BlinkMacSystemFont,sans-serif';cx.fillStyle=up?'#089981':'#f23645';const w=FW-PW;cx.fillRect(PW,y+10,w,16);cx.fillStyle='#fff';cx.textAlign='left';cx.textBaseline='middle';cx.fillText(t,PW+6,y+18.5);
}
function frame(){
 requestAnimationFrame(frame);if(!main)return;
 sizeOv();updAX();cx.clearRect(0,0,FW,PH);
 cx.save();cx.beginPath();cx.rect(0,0,FW,PH);cx.clip();
 drawLuxFvg();
 if(!hideAll){cx.save();cx.beginPath();cx.rect(0,0,PW,PH);cx.clip();for(const d of draws)if(d.id!==sel)drawOne(d,false);const s=getSel();if(s)drawOne(s,true);if(creating)drawOne(creating.d,true);cx.restore();
  for(const d of draws)if(!d.hidden&&['hline','hray','crossline'].includes(d.type)){const y=pToY(d.pts[0].p);if(y!=null)lbl(fmt(d.pts[0].p),PW+1,y,d.style.color,'#fff','left')}}
 countdown();tradeLines();replayOverlay();
 cx.restore();
}

/* ---------- Maus / Touch ---------- */
const isDrawTool=t=>TOOLS[t]&&TOOLS[t].g!=='cur';
function local(e){const r=cw.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
let blockChart=false;
function lockChart(on){blockChart=on;chart.applyOptions({handleScroll:!on,handleScale:!on})}
function newDraw(type,pt){const d={id:uid(),type,pts:[pt],style:{color:DEFCOL[type]||'#2962ff',width:type==='brush'?3:2,dash:'solid'}};
 if(type==='long'||type==='short'){const r=ts.getVisibleLogicalRange();const pr=visPriceRange();const k=(pr.hi-pr.lo)*.08;const t1=lToT(tToL(pt.t)+Math.max(15,Math.round(((r?r.to-r.from:100))*.15)));const up=type==='long';d.pts=[pt,{t:t1,p:pt.p+(up?2*k:-2*k)},{t:t1,p:pt.p+(up?-k:k)}];d.style.width=1}
 if(type==='text'||type==='note')d.style.text='';
 return d}
function visPriceRange(){const a=yToP(0),b=yToP(PH);return{hi:Math.max(a,b),lo:Math.min(a,b)}}
cw.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.pointerType==='mouse')return;
 if(e.target.closest('#legend .ir,#qt,#ftb,.pop,#banner,#goRT,.pl,#txtEd,#rbar'))return;
 const p=local(e);if(p.y>PH)return;
 const block=()=>{e.preventDefault();e.stopPropagation();lockChart(true);try{cw.setPointerCapture(e.pointerId)}catch(_){}};
 hideTxt(true);
 // Handels-Linien
 if(!isDrawTool(tool)&&tool!=='eraser')for(const t of posBtns){if(!inBox(p,t.box))continue;block();const r=t.ref;
  if(t.act==='close'){blockChart=false;lockChart(false);closePos(r.id,null,'Manuell')}
  else if(t.act==='rev'){blockChart=false;lockChart(false);const sym=r.sym,q=r.qty,sd=r.side==='buy'?'sell':'buy';closePos(r.id,null,'Umgekehrt');placeOrder(sym,sd,'market',q)}
  else if(t.act==='rmtp'||t.act==='rmsl'){blockChart=false;lockChart(false);r[t.act.slice(2)]=null;savePT()}
  else{const f=t.act.slice(3);r[f]=+yToP(clamp(p.y,0,PH)).toFixed(dec);drag={trade:{k:'pos',ref:r,f}}}
  return}
 for(const t of tradeTargets){if(t.cbox&&p.x>=t.cbox.x&&p.x<=t.cbox.x+t.cbox.w&&p.y>=t.cbox.y&&p.y<=t.cbox.y+t.cbox.h){block();blockChart=false;lockChart(false);
   if(t.k==='pos')closePos(t.ref.id,null,'Manuell');else if(t.k==='ord'){PT.ord=PT.ord.filter(o=>o!==t.ref);savePT();toast('Order storniert')}else if(t.k==='al'){ALERTS=ALERTS.filter(a=>a!==t.ref);saveAl()}return}}
 if(!isDrawTool(tool)&&tool!=='eraser')for(const t of tradeTargets){if(t.drag&&(Math.abs(p.y-t.y)<5||inBox(p,t.box))&&p.x<FW){block();drag={trade:t};return}}
 if(p.x>PW)return;
 if(R.pick){block();setStart(Math.round(xToL(p.x)));lockChart(false);return}
 if(isDrawTool(tool)){
  block();const free=tool==='brush';const pt=toPt(p.x,p.y,free);
  if(!creating){const d=newDraw(tool,pt);const np=TOOLS[tool].np;
   if(np===1){snap();draws.push(d);finishCreate(d);return}
   if(np===-1){creating={d,brush:true};return}
   d.pts.push({...pt});creating={d,down:p,np};return}
  else{const c=creating;c.down=p;
   if(c.np===99){c.d.pts.push({...pt});return}
   if(c.d.pts.length<c.np){c.d.pts.push({...pt});return}
   snap();draws.push(c.d);finishCreate(c.d);return}
 }
 if(tool==='eraser'){const h=hitAny(p);block();if(h&&!h.locked){snap();draws=draws.filter(x=>x!==h);saveDraws();renderRight()}lockChart(false);return}
 const s=getSel(),h=hitHandle(s,p);
 if(h){block();snap();drag={d:s,h:h.i,orig:JSON.stringify(s.pts)};return}
 const d=hitAny(p);
 if(d){block();sel=d.id;renderFtb();renderRight();if(!d.locked&&!lockAll){snap();drag={d,move:true,start:toPt(p.x,p.y,true),orig:JSON.parse(JSON.stringify(d.pts)),moved:false}}return}
 if(sel){sel=null;renderFtb();renderRight()}
},true);
for(const ev of['mousedown','touchstart'])cw.addEventListener(ev,e=>{if(blockChart){e.stopPropagation()}},true);
function finishCreate(d){
 creating=null;if(d.type==='path'&&d.pts.length>2){const a=d.pts[d.pts.length-1],b=d.pts[d.pts.length-2];if(a.t===b.t&&a.p===b.p)d.pts.pop()}
 if(d.type==='triangle'&&d.pts.length<3){draws=draws.filter(x=>x!==d);return}
 sel=d.id;saveDraws();
 if(!S.stay)setTool('cross');renderFtb();renderRight();lockChart(false);
 if(d.type==='text'||d.type==='note')editText(d);
}
window.addEventListener('pointermove',e=>{
 const p=local(e);R.mx=(p.x>=0&&p.x<=PW&&p.y>=0&&p.y<=PH)?p.x:null;if(R.pick&&R.mx!=null){cw.style.cursor='crosshair';return}
 if(creating){const pt=toPt(clamp(p.x,0,PW),clamp(p.y,0,PH),creating.brush);
  if(creating.brush){const L1=creating.d.pts[creating.d.pts.length-1],q=xy(L1);if(Math.hypot(q.x-p.x,q.y-p.y)>3)creating.d.pts.push(pt)}
  else{creating.d.pts[creating.d.pts.length-1]=pt;if(creating.d.type==='channel'&&creating.d.pts.length===3){}}return}
 if(drag){
  if(drag.trade){const pr=yToP(clamp(p.y,0,PH));const t=drag.trade;if(t.k==='tk'){TK[t.f]=+pr.toFixed(dec);renderTicket()}else t.ref[t.f]=+pr.toFixed(dec);return}
  const pt=toPt(clamp(p.x,-50,PW+50),clamp(p.y,0,PH),drag.d&&drag.d.type==='brush');
  if(drag.move){const s=drag.start,dl=xToL(p.x)-tToL(s.t),dlr=Math.round(dl),dp=yToP(p.y)-s.p;drag.moved=true;drag.d.pts=drag.orig.map(o=>({t:lToT(tToL(o.t)+(drag.d.type==='brush'?dl:dlr)),p:o.p+dp}));return}
  setHandle(drag.d,drag.h,pt);return}
 if(p.x<0||p.y<0||p.x>FW||p.y>PH){hover=null;return}
 let cur='';const pb=posBtns.find(t=>inBox(p,t.box));const tt=pb?{cbox:pb.box}:tradeTargets.find(t=>t.drag&&(Math.abs(p.y-t.y)<5||inBox(p,t.box)))||tradeTargets.find(t=>t.cbox&&p.x>=t.cbox.x&&p.x<=t.cbox.x+t.cbox.w&&p.y>=t.cbox.y&&p.y<=t.cbox.y+t.cbox.h);
 if(isDrawTool(tool))cur='crosshair';else if(tool==='eraser')cur=hitAny(p)?'pointer':'cell';else if(tt&&!isDrawTool(tool))cur=tt.cbox&&!tt.drag?'pointer':'ns-resize';
 else if(p.x<=PW){const s=getSel();if(hitHandle(s,p))cur='pointer';else{const d=hitAny(p);hover=d?d.id:null;if(d)cur=d.locked||lockAll?'pointer':'move'}}
 cw.style.cursor=cur||(tool==='dot'?'none':tool==='arrow'?'default':'');
});
window.addEventListener('pointerup',e=>{
 const p=local(e);
 if(creating){if(creating.brush){const d=creating.d;if(d.pts.length>1){snap();draws.push(d);finishCreate(d)}else{creating=null;lockChart(false)}return}
  const c=creating;if(c.np===2&&c.down&&Math.hypot(p.x-c.down.x,p.y-c.down.y)>8&&c.d.pts.length===2){snap();draws.push(c.d);finishCreate(c.d)}return}
 if(drag){if(drag.trade){const t=drag.trade;if(t.k==='pos'||t.k==='ord')savePT();else if(t.k==='al')saveAl();}
  else{if(drag.move&&!drag.moved)hist.pop();saveDraws()}
  drag=null;lockChart(false);return}
 if(blockChart)lockChart(false);
});
cw.addEventListener('dblclick',e=>{const p=local(e);if(creating&&creating.np===99){const d=creating.d;d.pts.pop();snap();draws.push(d);finishCreate(d);return}const d=hitAny(p);if(d&&(d.type==='text'||d.type==='note'))editText(d)});
cw.addEventListener('contextmenu',e=>{if(creating){e.preventDefault();if(creating.np===99&&creating.d.pts.length>2){const d=creating.d;d.pts.pop();snap();draws.push(d);finishCreate(d)}else{creating=null;lockChart(false)}}});

/* Text-Editor */
const txtEd=$('#txtEd');let txtFor=null;
function editText(d){txtFor=d;const q=xy(d.pts[0]);txtEd.value=d.style.text||'';txtEd.style.left=clamp(q.x,0,PW-170)+'px';txtEd.style.top=clamp(d.type==='note'?q.y-70:q.y,0,PH-40)+'px';txtEd.style.display='block';setTimeout(()=>txtEd.focus(),20)}
function hideTxt(save){if(!txtFor)return;const d=txtFor;txtFor=null;txtEd.style.display='none';if(save){const v=txtEd.value.trim();if(!v){draws=draws.filter(x=>x!==d);sel=null}else{if(v!==d.style.text)snap();d.style.text=v}saveDraws();renderFtb();renderRight()}}
txtEd.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();hideTxt(true)}if(e.key==='Escape')hideTxt(true)});
txtEd.addEventListener('blur',()=>hideTxt(true));

/* ---------- Linke Werkzeugleiste ---------- */
let fly=null;
function closeFly(){if(fly){fly.remove();fly=null}}
document.addEventListener('pointerdown',e=>{if(fly&&!fly.contains(e.target)&&!e.target.closest('.lgrp'))closeFly();const pp=$('.pop');if(pp&&!pp.contains(e.target)&&!e.target.closest('[data-pop]'))pp.remove()},true);
function setTool(t){tool=t;if(TOOLS[t])S.lastTool[TOOLS[t].g]=t;creating=null;saveS();renderLeft();if(isDrawTool(t)){sel=null;renderFtb()}cw.style.cursor=isDrawTool(t)?'crosshair':'';chart.applyOptions({crosshair:{mode:t==='arrow'?L.CrosshairMode.Hidden:L.CrosshairMode.Normal}})}
function renderLeft(){
 const el=$('#left');el.innerHTML='';
 for(const[g,gn]of GROUPS){const cur=S.lastTool[g]&&TOOLS[S.lastTool[g]]?S.lastTool[g]:Object.keys(TOOLS).find(k=>TOOLS[k].g===g);
  const b=document.createElement('button');b.className='lt lgrp'+(TOOLS[tool]&&TOOLS[tool].g===g?' on':'');b.title=TOOLS[cur].n;b.innerHTML=ic(cur)+'<span class="ar"></span>';
  let lp;b.onpointerdown=e=>{lp=setTimeout(()=>{lp=null;openFly(g,gn,b)},400)};
  b.onclick=e=>{const r=b.getBoundingClientRect();if(lp===null)return;clearTimeout(lp);if(e.clientX>r.right-12){openFly(g,gn,b);return}setTool(tool===cur&&g!=='cur'?'cross':cur)};
  b.oncontextmenu=e=>{e.preventDefault();openFly(g,gn,b)};
  el.appendChild(b);if(g==='cur')el.insertAdjacentHTML('beforeend','<div class="lsep"></div>')}
 el.insertAdjacentHTML('beforeend','<div class="lsep"></div>');
 const tg=(n,on,title,fn)=>{const b=document.createElement('button');b.className='lt'+(on?' on':'');b.title=title;b.innerHTML=ic(n);b.onclick=fn;el.appendChild(b)};
 tg('magnet',S.magnet,'Magnet-Modus (rastet an Hoch/Tief/Open/Close)',()=>{S.magnet=!S.magnet;saveS();renderLeft()});
 tg('stay',S.stay,'Im Zeichenmodus bleiben',()=>{S.stay=!S.stay;saveS();renderLeft()});
 tg(lockAll?'lock':'unlock',lockAll,'Alle Zeichnungen sperren',()=>{lockAll=!lockAll;renderLeft()});
 tg(hideAll?'eyeoff':'eye',hideAll,'Alle Zeichnungen ausblenden',()=>{hideAll=!hideAll;renderLeft()});
 el.insertAdjacentHTML('beforeend','<div class="lsep"></div>');
 tg('trash',false,'Alle Zeichnungen entfernen',()=>confirmBox('Alle Zeichnungen löschen?',`Alle Zeichnungen auf ${S.sym.s} werden entfernt.`,()=>{snap();draws=[];sel=null;saveDraws();renderFtb();renderRight()}));
}
function openFly(g,gn,btn){closeFly();const r=btn.getBoundingClientRect();fly=document.createElement('div');fly.className='fly';fly.style.left=(r.right+6)+'px';fly.style.top=Math.min(r.top,innerHeight-360)+'px';
 fly.innerHTML=`<div class="hd">${gn}</div>`+Object.entries(TOOLS).filter(([k,v])=>v.g===g).map(([k,v])=>`<button data-t="${k}" class="${tool===k?'on':''}">${ic(k)}<span>${v.n}</span>${v.k?`<kbd>${v.k}</kbd>`:''}</button>`).join('');
 fly.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;setTool(b.dataset.t);closeFly()};document.body.appendChild(fly)}

/* ---------- Schwebende Werkzeugleiste ---------- */
function renderFtb(){
 const el=$('#ftb'),d=getSel();if(!d){el.style.display='none';return}el.style.display='flex';
 const isPos=d.type==='long'||d.type==='short',hasFib=d.type==='fib'||d.type==='fibext';
 el.innerHTML=`<button class="tb" data-pop="col" title="Farbe"><span class="sw" style="background:${d.style.color}"></span></button>
 ${d.type!=='text'&&d.type!=='note'&&!isPos?`<select id="fW" title="Linienstärke">${[1,2,3,4].map(w=>`<option value="${w}" ${d.style.width==w?'selected':''}>${w}px</option>`).join('')}</select>
 <select id="fD" title="Linienstil"><option value="solid">───</option><option value="dash" ${d.style.dash==='dash'?'selected':''}>- - -</option><option value="dot" ${d.style.dash==='dot'?'selected':''}>·····</option></select>`:''}
 ${d.type==='text'?`<select id="fF">${[12,14,16,20,24,32].map(s=>`<option value="${s}" ${(d.style.fs||16)==s?'selected':''}>${s}</option>`).join('')}</select>`:''}
 ${d.type==='text'||d.type==='note'?`<button class="tb" id="fT" title="Text bearbeiten">${ic('text')}</button>`:''}
 ${hasFib?`<button class="tb ${d.style.extend?'on':''}" id="fE" title="Linien nach rechts verlängern">→|</button>`:''}
 ${isPos?`<button class="tb" id="fO" title="Als Paper-Order platzieren" style="color:var(--acc);font-weight:600">${ic('order')} Order platzieren</button>`:''}
 ${['hline','hray','crossline'].includes(d.type)?`<button class="tb" id="fA" title="Alarm auf diesem Preis">${ic('bell')}</button>`:''}
 <div class="sep" style="height:20px"></div>
 <button class="tb ${d.locked?'on':''}" id="fL" title="Sperren">${ic(d.locked?'lock':'unlock')}</button>
 <button class="tb" id="fC" title="Klonen (Strg+D)">${ic('clone')}</button>
 <button class="tb" id="fX" title="Löschen (Entf)">${ic('trash')}</button>`;
 const up=f=>{snap();f();saveDraws();renderFtb();renderRight()};
 el.querySelector('[data-pop=col]').onclick=e=>colorPop(e.currentTarget,d.style.color,c=>up(()=>d.style.color=c));
 const w=$('#fW');if(w)w.onchange=()=>up(()=>d.style.width=+w.value);const ds=$('#fD');if(ds)ds.onchange=()=>up(()=>d.style.dash=ds.value);
 const ff=$('#fF');if(ff)ff.onchange=()=>up(()=>d.style.fs=+ff.value);const ft=$('#fT');if(ft)ft.onclick=()=>editText(d);
 const fe=$('#fE');if(fe)fe.onclick=()=>up(()=>d.style.extend=!d.style.extend);
 const fo=$('#fO');if(fo)fo.onclick=()=>posToOrder(d);const fa=$('#fA');if(fa)fa.onclick=()=>openAlert(d.pts[0].p);
 $('#fL').onclick=()=>up(()=>d.locked=!d.locked);$('#fC').onclick=()=>cloneSel();$('#fX').onclick=()=>delSel();
}
function colorPop(anchor,cur,cb){$$('.pop').forEach(p=>p.remove());const p=document.createElement('div');p.className='pop';const r=anchor.getBoundingClientRect(),cr=cw.getBoundingClientRect();
 p.style.left=(r.left-cr.left)+'px';p.style.top=(r.bottom-cr.top+6)+'px';p.innerHTML=`<div class="pal">${PALETTE.map(c=>`<button style="background:${c}" data-c="${c}"></button>`).join('')}</div><div style="margin-top:8px;display:flex;align-items:center;gap:8px" class="hint">Eigene <input type="color" value="${cur}" style="padding:0;width:40px;height:24px"></div>`;
 p.onclick=e=>{const b=e.target.closest('[data-c]');if(b){cb(b.dataset.c);p.remove()}};p.querySelector('input').onchange=e=>{cb(e.target.value);p.remove()};cw.appendChild(p)}
function delSel(){const d=getSel();if(!d||d.locked)return;snap();draws=draws.filter(x=>x!==d);sel=null;saveDraws();renderFtb();renderRight()}
function cloneSel(){const d=getSel();if(!d)return;snap();const c=JSON.parse(JSON.stringify(d));c.id=uid();c.locked=false;c.pts=c.pts.map(p=>({t:lToT(tToL(p.t)+5),p:p.p}));draws.push(c);sel=c.id;saveDraws();renderFtb();renderRight()}
function posToOrder(d){const sym=S.sym,side=d.type==='long'?'buy':'sell',e=d.pts[0].p,tp=d.pts[1].p,sl=d.pts[2].p,rk=Math.abs(e-sl);if(!rk)return;
 const qty=+(equity()*PT.risk/100/rk).toPrecision(4);const px=pxOf(symKey(sym));
 TK.open=true;TK.side=side;TK.qty=qty;TK.slOn=true;TK.sl=+sl.toFixed(dec);TK.tpOn=true;TK.tp=+tp.toFixed(dec);TK.price=+e.toFixed(dec);
 TK.type=px==null?'limit':Math.abs(px-e)/e<0.0005?'market':((side==='buy')===(e<px)?'limit':'stop');renderTicket();toast('Order-Ticket mit deinem Setup gefüllt. Prüfen und abschicken.')}

/* ---------- Kopfzeile ---------- */
function renderTop(){
 $('#tfs').innerHTML=TF_MAIN.map(t=>`<button class="tb tfb ${S.tf===t?'on':''}" data-tf="${t}">${TFS[t].l}</button>`).join('')+`<button class="tb" id="tfMore" data-pop="tf" title="Mehr Zeiteinheiten">▾</button>`;
 $('#tfs').onclick=e=>{const b=e.target.closest('[data-tf]');if(b)setTf(b.dataset.tf);else if(e.target.closest('#tfMore'))menu(e.target.closest('#tfMore'),Object.keys(TFS).map(k=>[k,TFS[k].l+(k===S.tf?' ✓':'')]),setTf)};
 const ct=CTYPES.find(c=>c[0]===S.ct);$('#ctBtn').innerHTML=ic(S.ct);$('#ctBtn').title='Chart-Typ: '+ct[1];
 $('#rpBtn').classList.toggle('on',S.right);$('#right').classList.toggle('hide',!S.right);
}
function menu(anchor,items,cb){closeFly();const r=anchor.getBoundingClientRect();fly=document.createElement('div');fly.className='fly';fly.style.left=Math.min(r.left,innerWidth-250)+'px';fly.style.top=(r.bottom+4)+'px';
 fly.innerHTML=items.map(([k,l,i])=>`<button data-k="${k}">${i?ic(i):''}<span>${l}</span></button>`).join('');fly.onclick=e=>{const b=e.target.closest('[data-k]');if(b){cb(b.dataset.k);closeFly()}};document.body.appendChild(fly)}
function setTf(t){if(S.sym.src==='td'&&!TFS[t].td){toast('Diese Zeiteinheit gibt es für Aktien nicht','wa');return}S.tf=t;saveS();renderTop();load()}
$('#ctBtn').onclick=e=>menu(e.currentTarget,CTYPES.map(([k,l])=>[k,l+(S.ct===k?' ✓':''),k]),k=>{S.ct=k;saveS();renderTop();mkMain();buildInds()});
$('#rpBtn').onclick=()=>{S.right=!S.right;saveS();renderTop()};
$('#thBtn').onclick=()=>{S.theme=S.theme==='dark'?'light':'dark';saveS();applyTheme()};
$('#fsBtn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})};
$('#undoB').onclick=undo;$('#redoB').onclick=redoF;
$('#shotBtn').onclick=()=>{try{const c=chart.takeScreenshot();const g=c.getContext('2d');const sc=c.width/cw.clientWidth;g.drawImage(ov,0,0,ov.width,ov.height,0,0,FW*sc,PH*sc);const a=document.createElement('a');a.download=`${S.sym.s.replace('/','')}_${S.tf}_${new Date().toISOString().slice(0,16).replace(':','-')}.png`;a.href=c.toDataURL('image/png');a.click();toast('Screenshot gespeichert')}catch(e){toast('Screenshot nicht möglich','wa')}};

/* ---------- Legende ---------- */
function renderLegendHead(){$('#lgNm').textContent=S.sym.s+' · '+TFS[S.tf].l;$('#lgSrc').textContent=(S.sym.n||'')+' · '+(S.sym.src==='bn'?'Binance':'Twelve Data');legendValues(null)}
function legendValues(i){
 if(!bars.length){$('#lgO').innerHTML='';return}if(i==null||i<0||i>=bars.length)i=bars.length-1;const b=bars[i],pb=bars[i-1],ch=pb?b.close-pb.close:0,cl=ch>=0?'pos':'neg';
 $('#lgO').innerHTML=`<span><em>O</em><b class="${cl}">${fmt(b.open)}</b></span><span><em>H</em><b class="${cl}">${fmt(b.high)}</b></span><span><em>T</em><b class="${cl}">${fmt(b.low)}</b></span><span><em>S</em><b class="${cl}">${fmt(b.close)}</b></span><span class="${cl}">${ch>=0?'+':''}${fmt(ch)} (${pb?pctTxt(pb.close,b.close):'0%'})</span>`;
 $$('.ir[data-id]').forEach(r=>{const x=indSeries.find(s=>s.ind.id===r.dataset.id);if(!x)return;const vals=calcCache(x,i);r.querySelector('.v').innerHTML=vals})}
const ccache=new Map();
function calcCache(x,i){const key=x.ind.id+':'+bars.length+':'+(bars.length?bars[bars.length-1].close:0);let d=ccache.get(x.ind.id);if(!d||d.k!==key){d={k:key,v:calc(x.ind)};ccache.set(x.ind.id,d)}
 const col=x.ind.c||IND[x.ind.t].c||[];return d.v.map((a,j)=>{const v=a[i]&&a[i].value;if(v==null)return'';const c=x.ind.t==='vol'?(bars[i].close>=bars[i].open?'#089981':'#f23645'):x.ind.t==='macd'?(j===0?(v>=0?'#26a69a':'#ff5252'):col[j-1]):col[j]||col[0];
  return`<b style="color:${c};font-weight:500">${x.ind.t==='vol'?(v>=1e6?(v/1e6).toFixed(2)+' Mio':v>=1e3?(v/1e3).toFixed(2)+' K':v.toFixed(2)):fmt(v,['rsi','stoch'].includes(x.ind.t)?2:dec)}</b>`}).join(' ')}
function renderLegendInds(){
 $('#lgInd').innerHTML=indSeries.filter(x=>x.pane===0).map(x=>`<div class="ir ${x.ind.on===false?'off':''}" data-id="${x.ind.id}"><span>${indLabel(x.ind)}</span><span class="v"></span><span class="ic"><button data-a="eye" title="Ein/Aus">${ic(x.ind.on===false?'eyeoff':'eye')}</button><button data-a="set" title="Einstellungen" data-pop="1">${ic('gear')}</button><button data-a="del" title="Entfernen">${ic('x')}</button></span></div>`).join('');
 // Indikatoren in eigenen Panes: Legende in einem schwebenden Label pro Pane
 $$('.pl').forEach(e=>e.remove());
 indSeries.filter(x=>x.pane>0).forEach(x=>{const d=document.createElement('div');d.className='pl';d.dataset.id=x.ind.id;d.style.cssText='position:absolute;left:10px;z-index:6;font-size:12px';d.innerHTML=`<div class="ir ${x.ind.on===false?'off':''}" data-id="${x.ind.id}" style="display:flex;gap:6px;align-items:center"><span>${indLabel(x.ind)}</span><span class="v"></span><span class="ic"><button data-a="eye">${ic(x.ind.on===false?'eyeoff':'eye')}</button><button data-a="set" data-pop="1">${ic('gear')}</button><button data-a="del">${ic('x')}</button></span></div>`;cw.appendChild(d)});
 placePaneLegends();legendValues(null);
}
function placePaneLegends(){let sizes;try{sizes=chart.panes().map(p=>p.getHeight())}catch(e){return}$$('.pl').forEach(el=>{const x=indSeries.find(s=>s.ind.id===el.dataset.id);if(!x)return;let top=0;for(let i=0;i<x.pane;i++)top+=sizes[i]+1;el.style.top=(top+4)+'px'})}
setInterval(placePaneLegends,500);
document.addEventListener('click',e=>{const b=e.target.closest('.ir [data-a]');if(!b)return;const id=b.closest('.ir').dataset.id,ind=S.inds.find(i=>i.id===id);if(!ind)return;
 if(b.dataset.a==='del'){S.inds=S.inds.filter(i=>i!==ind);saveS();buildInds()}else if(b.dataset.a==='eye'){ind.on=ind.on===false;saveS();buildInds()}else indSettings(ind,b)});
function indSettings(ind,anchor){$$('.pop').forEach(p=>p.remove());const p=document.createElement('div');p.className='pop';const r=anchor.getBoundingClientRect(),cr=cw.getBoundingClientRect();p.style.left=(r.left-cr.left)+'px';p.style.top=(r.bottom-cr.top+6)+'px';
 const names={len:'Länge',mult:'Faktor',fast:'Schnell',slow:'Langsam',sig:'Signal',k:'%K',d:'%D',thr:'Threshold %',auto:'Auto-Threshold',lvls:'Unmitigated Levels',mit:'Mitigation Levels',ext:'Extend',dyn:'Dynamic',dash:'Dashboard'};const BK=['auto','mit','dyn','dash'];const col=ind.c||IND[ind.t].c||[];
 p.innerHTML=`<div style="font-weight:600;margin-bottom:8px">${IND[ind.t].n}</div>`+Object.keys(ind.p).map(k=>`<div class="frow" style="margin-bottom:6px"><span>${names[k]||k}</span>${BK.includes(k)?`<input data-b="${k}" type="checkbox" ${ind.p[k]?'checked':''} style="width:auto;justify-self:start">`:`<input data-k="${k}" type="number" step="any" value="${ind.p[k]}">`}</div>`).join('')+col.map((c,i)=>`<div class="frow" style="margin-bottom:6px"><span>${ind.t==='luxfvg'?(i?'Bearish FVG':'Bullish FVG'):'Farbe '+(col.length>1?i+1:'')}</span><input data-c="${i}" type="color" value="${c}" style="padding:0;height:26px"></div>`).join('')+`<div style="text-align:right"><button class="btnp" style="height:28px">OK</button></div>`;
 p.querySelector('.btnp').onclick=()=>{p.querySelectorAll('[data-k]').forEach(i=>{const v=+i.value,k=i.dataset.k;if(v>0||(ind.t==='luxfvg'&&v>=0))ind.p[k]=(k==='mult'||k==='thr')?v:Math.round(v)});p.querySelectorAll('[data-b]').forEach(i=>ind.p[i.dataset.b]=i.checked?1:0);const cs=[...p.querySelectorAll('[data-c]')].map(i=>i.value);if(cs.length)ind.c=cs;saveS();ccache.clear();buildInds();p.remove()};cw.appendChild(p)}
chart.subscribeCrosshairMove(prm=>{legendValues(prm&&prm.logical!=null?Math.round(prm.logical):null)});

/* ---------- Schnellhandel & Ticket ---------- */
const TK={open:false,side:'buy',type:'market',price:0,qty:0,slOn:false,sl:0,tpOn:false,tp:0};
$('#qQty').value=store.get('crp.qqty','1');$('#qQty').onchange=()=>store.set('crp.qqty',$('#qQty').value);
$('#qQty').onkeydown=e=>e.stopPropagation();
$('#qBuy').onclick=()=>placeOrder(S.sym,'buy','market',+String($('#qQty').value).replace(',','.'));
$('#qSell').onclick=()=>placeOrder(S.sym,'sell','market',+String($('#qQty').value).replace(',','.'));
function renderTicketPrices(){const px=pxOf(symKey(S.sym));const t=px==null?'–':fmt(px);$('#qbP').textContent=t;$('#qsP').textContent=t;$('#tbP').textContent=t;$('#tsP').textContent=t;if(TK.open)tSummary()}
$('#tradeBtn').onclick=()=>{TK.open=!TK.open;if(TK.open){const px=pxOf(symKey(S.sym));if(px){TK.price=+px.toFixed(dec);const k=px*0.01;TK.sl=+(TK.side==='buy'?px-k:px+k).toFixed(dec);TK.tp=+(TK.side==='buy'?px+2*k:px-2*k).toFixed(dec)}if(!TK.qty)TK.qty=+$('#qQty').value||1}renderTicket()};
$('#tClose').onclick=()=>{TK.open=false;renderTicket()};
function renderTicket(){
 const el=$('#ticket');el.classList.toggle('on',TK.open);if(!TK.open)return;
 $('#tTitle').textContent=S.sym.s+' · Paper-Order';$('#tBuy').classList.toggle('on',TK.side==='buy');$('#tSell').classList.toggle('on',TK.side==='sell');
 $$('#tType button').forEach(b=>b.classList.toggle('on',b.dataset.v===TK.type));$('#tPriceRow').style.display=TK.type==='market'?'none':'grid';
 const setv=(id,v)=>{const e=$(id);if(document.activeElement!==e)e.value=v==null||v===0&&id!=='#tQty'?'':v};
 setv('#tPrice',TK.price);setv('#tQty',TK.qty);$('#tSlOn').checked=TK.slOn;$('#tTpOn').checked=TK.tpOn;setv('#tSl',TK.sl);setv('#tTp',TK.tp);$('#tSl').disabled=!TK.slOn;$('#tTp').disabled=!TK.tpOn;
 if(document.activeElement!==$('#tRisk'))$('#tRisk').value=PT.risk;
 $('#tSubmit').style.background=TK.side==='buy'?'var(--up)':'var(--dn)';renderTicketPrices();tSummary();
}
function tSummary(){const px=pxOf(symKey(S.sym)),e=TK.type==='market'?px:TK.price,q=TK.qty||0;if(e==null){$('#tSum').innerHTML='<span>Warte auf Kurs…</span>';return}
 const dir=TK.side==='buy'?1:-1,val=e*q,risk=TK.slOn&&TK.sl?(TK.sl-e)*q*dir:null,rew=TK.tpOn&&TK.tp?(TK.tp-e)*q*dir:null;
 $('#tSum').innerHTML=`<span>Positionswert</span><b>${money(val)} USD</b><span>Margin (Hebel ${PT.lev}×)</span><b>${money(val/PT.lev)} USD</b>`+(risk!=null?`<span>Risiko</span><b class="neg">${sgnMoney(risk)} (${(Math.abs(risk)/equity()*100).toFixed(2)}%)</b>`:'')+(rew!=null?`<span>Gewinnziel</span><b class="pos">${sgnMoney(rew)}</b>`:'')+(risk&&rew?`<span>Chance-Risiko</span><b>${(Math.abs(rew/risk)).toFixed(2)} : 1</b>`:'');
 $('#tSubmit').textContent=`${TK.side==='buy'?'Kaufen':'Verkaufen'} ${q?+q.toPrecision(6):''} ${S.sym.s} ${TK.type==='market'?'Markt':TK.type==='limit'?'Limit':'Stop'}`;
 const bad=(TK.slOn&&TK.sl&&((TK.side==='buy'&&TK.sl>=e)||(TK.side==='sell'&&TK.sl<=e)))||(TK.tpOn&&TK.tp&&((TK.side==='buy'&&TK.tp<=e)||(TK.side==='sell'&&TK.tp>=e)));$('#tSubmit').disabled=bad;$('#tSubmit').style.opacity=bad?.5:1;$('#tSubmit').title=bad?'Stop oder Ziel liegt auf der falschen Seite':''}
$('#tBuy').onclick=()=>{if(TK.side!=='buy'){TK.side='buy';flipTk()}renderTicket()};$('#tSell').onclick=()=>{if(TK.side!=='sell'){TK.side='sell';flipTk()}renderTicket()};
function flipTk(){const e=TK.type==='market'?pxOf(symKey(S.sym)):TK.price;if(!e)return;if(TK.sl)TK.sl=+(2*e-TK.sl).toFixed(dec);if(TK.tp)TK.tp=+(2*e-TK.tp).toFixed(dec)}
$('#tType').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;TK.type=b.dataset.v;if(TK.type!=='market'&&!TK.price){const px=pxOf(symKey(S.sym));if(px)TK.price=+px.toFixed(dec)}renderTicket()};
const num=v=>{v=String(v).replace(',','.');return v===''?0:+v};
$('#tPrice').oninput=e=>{TK.price=num(e.target.value);tSummary()};$('#tQty').oninput=e=>{TK.qty=num(e.target.value);tSummary()};
$('#tSl').oninput=e=>{TK.sl=num(e.target.value);tSummary()};$('#tTp').oninput=e=>{TK.tp=num(e.target.value);tSummary()};
$('#tSlOn').onchange=e=>{TK.slOn=e.target.checked;const px=pxOf(symKey(S.sym));if(TK.slOn&&!TK.sl&&px)TK.sl=+(px*(TK.side==='buy'?.99:1.01)).toFixed(dec);renderTicket()};
$('#tTpOn').onchange=e=>{TK.tpOn=e.target.checked;const px=pxOf(symKey(S.sym));if(TK.tpOn&&!TK.tp&&px)TK.tp=+(px*(TK.side==='buy'?1.02:.98)).toFixed(dec);renderTicket()};
$('#tRisk').onchange=e=>{const v=num(e.target.value);if(v>0){PT.risk=v;savePT()}};
$('#tCalc').onclick=()=>{const e=TK.type==='market'?pxOf(symKey(S.sym)):TK.price;if(!TK.slOn||!TK.sl||!e)return toast('Zuerst Stop-Loss setzen','wa');const rk=Math.abs(e-TK.sl);TK.qty=+(equity()*PT.risk/100/rk).toPrecision(4);renderTicket()};
$('#tSubmit').onclick=()=>{placeOrder(S.sym,TK.side,TK.type,TK.qty,TK.price,TK.slOn?TK.sl:null,TK.tpOn?TK.tp:null);TK.open=false;renderTicket()};
$$('#ticket input').forEach(i=>i.addEventListener('keydown',e=>e.stopPropagation()));
(()=>{const h=$('#tHead'),t=$('#ticket');let o=null;h.onpointerdown=e=>{if(e.target.closest('button'))return;const r=t.getBoundingClientRect(),pr=t.parentElement.getBoundingClientRect();o={x:e.clientX-r.left+pr.left,y:e.clientY-r.top+pr.top};h.setPointerCapture(e.pointerId)};h.onpointermove=e=>{if(!o)return;t.style.left=(e.clientX-o.x)+'px';t.style.top=(e.clientY-o.y)+'px';t.style.right='auto'};h.onpointerup=()=>o=null})();

/* ---------- Konto-Anzeige ---------- */
function renderAcct(){const eq=equity(),un=eq-PT.bal;$('#acct').innerHTML=`${R.on?'<span style="color:var(--warn)">Replay-Konto</span>':'Paper-Konto'}<br><b>${money(eq)} USD</b> <span class="${un>=0?'pos':'neg'}">${un?sgnMoney(un):''}</span>`;
 const real=PT.hist.reduce((s,h)=>s+h.pnl,0);
 $('#bsum').innerHTML=`<span>Kontostand<b>${money(PT.bal)}</b></span><span>Equity<b>${money(eq)}</b></span><span>Offen G/V<b class="${un>=0?'pos':'neg'}">${sgnMoney(un)}</b></span><span>Realisiert<b class="${real>=0?'pos':'neg'}">${sgnMoney(real)}</b></span><span>Margin<b>${money(marginUsed())}</b></span><span>Frei<b>${money(eq-marginUsed())}</b></span>`}

/* ---------- Unteres Panel ---------- */
$('#bhead').onclick=e=>{const t=e.target.closest('.tab');if(t){S.btab=t.dataset.t;S.bcol=false;saveS();renderBottom()}};
$('#bCol').onclick=()=>{S.bcol=!S.bcol;saveS();renderBottom()};
const dt=ms=>new Date(ms).toLocaleString('de-CH',{timeZone:tzName(S.tz),day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
function renderBottom(){
 $('#bottom').classList.toggle('col',S.bcol);$('#bColI').innerHTML=S.bcol?'<path d="M9 16l5-5 5 5"/>':'<path d="M9 11l5 5 5-5"/>';
 $$('#bhead .tab').forEach(t=>{t.classList.toggle('on',t.dataset.t===S.btab);const n={pos:PT.pos.length,ord:PT.ord.length}[t.dataset.t];t.textContent=({pos:'Positionen',ord:'Orders',hist:'Verlauf',acc:'Konto & Statistik'})[t.dataset.t]+(n?` (${n})`:'')});
 const b=$('#bbody');
 if(S.btab==='pos'){if(!PT.pos.length){b.innerHTML='<div class="empty">Keine offenen Positionen. Klick oben auf „Handeln“ oder auf Kaufen/Verkaufen im Chart.</div>';return}
  b.innerHTML=`<table><tr><th>Symbol</th><th>Seite</th><th>Menge</th><th>Einstieg</th><th>Aktuell</th><th>Stop-Loss</th><th>Take-Profit</th><th>G/V USD</th><th>G/V %</th><th>Eröffnet</th><th></th></tr>${PT.pos.map(p=>`<tr data-id="${p.id}"><td><a href="#" data-go="${esc(p.key)}">${esc(p.sym.s)}</a></td><td class="${p.side==='buy'?'pos':'neg'}">${p.side==='buy'?'Long':'Short'}</td><td>${+p.qty.toPrecision(6)}</td><td>${fmtS(p.entry,p.sym)}</td><td data-c="px"></td><td><input data-f="sl" value="${p.sl??''}" placeholder="–"></td><td><input data-f="tp" value="${p.tp??''}" placeholder="–"></td><td data-c="pl"></td><td data-c="pp"></td><td class="mut">${dt(p.time)}</td><td><button class="xb" data-close="${p.id}">Schliessen</button></td></tr>`).join('')}</table>`;
  if(PT.pos.length>1)b.insertAdjacentHTML('beforeend','<div style="padding:8px 10px"><button class="xb" id="closeAll">Alle schliessen</button></div>');
  renderBottomLive();
  b.querySelectorAll('input[data-f]').forEach(i=>{i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')i.blur()};i.onchange=()=>{const p=PT.pos.find(x=>x.id==i.closest('tr').dataset.id);if(!p)return;const v=num(i.value);p[i.dataset.f]=v>0?v:null;savePT()}});
  b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>closePos(+x.dataset.close,null,'Manuell'));const ca=$('#closeAll');if(ca)ca.onclick=()=>confirmBox('Alle Positionen schliessen?','Alle offenen Positionen werden zum aktuellen Kurs geschlossen.',()=>PT.pos.slice().forEach(p=>closePos(p.id,null,'Manuell')));
 }else if(S.btab==='ord'){if(!PT.ord.length){b.innerHTML='<div class="empty">Keine offenen Orders.</div>';return}
  b.innerHTML=`<table><tr><th>Symbol</th><th>Seite</th><th>Typ</th><th>Preis</th><th>Menge</th><th>Stop-Loss</th><th>Take-Profit</th><th>Aktuell</th><th>Erstellt</th><th></th></tr>${PT.ord.map(o=>`<tr data-id="${o.id}"><td>${esc(o.sym.s)}</td><td class="${o.side==='buy'?'pos':'neg'}">${o.side==='buy'?'Kauf':'Verkauf'}</td><td>${o.type==='limit'?'Limit':'Stop'}</td><td><input data-f="price" value="${o.price}"></td><td>${+o.qty.toPrecision(6)}</td><td><input data-f="sl" value="${o.sl??''}" placeholder="–"></td><td><input data-f="tp" value="${o.tp??''}" placeholder="–"></td><td>${fmtS(pxOf(o.key),o.sym)}</td><td class="mut">${dt(o.time)}</td><td><button class="xb" data-cx="${o.id}">Stornieren</button></td></tr>`).join('')}</table>`;
  b.querySelectorAll('input[data-f]').forEach(i=>{i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')i.blur()};i.onchange=()=>{const o=PT.ord.find(x=>x.id==i.closest('tr').dataset.id);if(!o)return;const v=num(i.value);if(i.dataset.f==='price'){if(v>0)o.price=v}else o[i.dataset.f]=v>0?v:null;savePT()}});
  b.querySelectorAll('[data-cx]').forEach(x=>x.onclick=()=>{PT.ord=PT.ord.filter(o=>o.id!=x.dataset.cx);savePT();toast('Order storniert')});
 }else if(S.btab==='hist'){if(!PT.hist.length){b.innerHTML='<div class="empty">Noch keine abgeschlossenen Trades.</div>';return}
  b.innerHTML=`<div style="padding:6px 10px"><button class="xb" id="csv">Als CSV exportieren (Trading-Journal)</button></div><table><tr><th>Geschlossen</th><th>Symbol</th><th>Seite</th><th>Menge</th><th>Einstieg</th><th>Ausstieg</th><th>G/V USD</th><th>R</th><th>Grund</th><th>Dauer</th></tr>${PT.hist.slice(0,300).map(h=>{const R=h.sl0?h.gross/Math.abs((h.entry-h.sl0)*h.qty):null;return`<tr><td class="mut">${dt(h.close)}</td><td>${esc(h.sym.s)}</td><td class="${h.side==='buy'?'pos':'neg'}">${h.side==='buy'?'Long':'Short'}</td><td>${+h.qty.toPrecision(6)}</td><td>${fmtS(h.entry,h.sym)}</td><td>${fmtS(h.exit,h.sym)}</td><td class="${h.pnl>=0?'pos':'neg'}">${sgnMoney(h.pnl)}</td><td>${R==null?'–':R.toFixed(2)}</td><td>${esc(h.why)}</td><td class="mut">${durTxt((h.close-h.open)/1000)}</td></tr>`}).join('')}</table>`;
  $('#csv').onclick=()=>{const rows=[['Eroeffnet','Geschlossen','Symbol','Seite','Menge','Einstieg','Ausstieg','GV_USD','Grund']].concat(PT.hist.map(h=>[new Date(h.open).toISOString(),new Date(h.close).toISOString(),h.sym.s,h.side,h.qty,h.entry,h.exit,h.pnl.toFixed(2),h.why]));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.join(';')).join('\n')],{type:'text/csv'}));a.download='paper-trading-journal.csv';a.click()};
 }else{const H=PT.hist,w=H.filter(h=>h.pnl>0),l=H.filter(h=>h.pnl<=0),gw=w.reduce((s,h)=>s+h.pnl,0),gl=-l.reduce((s,h)=>s+h.pnl,0);
  let peak=PT.start,eq=PT.start,dd=0;for(const h of H.slice().reverse()){eq+=h.pnl;peak=Math.max(peak,eq);dd=Math.max(dd,(peak-eq)/peak)}
  const Rs=H.filter(h=>h.sl0).map(h=>h.gross/Math.abs((h.entry-h.sl0)*h.qty));
  b.innerHTML=`<div class="kgrid"><label>Startkapital (USD)<input id="kStart" type="number" value="${PT.start}"></label><label>Hebel<select id="kLev">${[1,2,5,10,20,30,50,100].map(v=>`<option ${PT.lev==v?'selected':''}>${v}</option>`).join('')}</select></label><label>Risiko pro Trade (%)<input id="kRisk" type="number" step="0.1" value="${PT.risk}"></label><label>Gebühr pro Seite (%)<input id="kFee" type="number" step="0.01" value="${PT.fee}"></label><label>&nbsp;<button class="btnp" id="kMine" style="height:31px;white-space:nowrap" title="40 USD · Hebel 5 · 2 % Risiko · 0,05 % Gebühr pro Seite">⭐ Wie mein Capital.com-Konto</button></label><label>&nbsp;<button class="xb" id="kReset" style="height:31px;color:var(--dn);border-color:var(--dn)">Konto zurücksetzen</button></label></div>
  <div class="stat"><div>Trades<b>${H.length}</b></div><div>Trefferquote<b>${H.length?(w.length/H.length*100).toFixed(1)+'%':'–'}</b></div><div>Gewinn gesamt<b class="${gw-gl>=0?'pos':'neg'}">${sgnMoney(gw-gl)}</b></div><div>Profit-Faktor<b>${gl?(gw/gl).toFixed(2):w.length?'∞':'–'}</b></div><div>Ø Gewinner<b class="pos">${w.length?sgnMoney(gw/w.length):'–'}</b></div><div>Ø Verlierer<b class="neg">${l.length?sgnMoney(-gl/l.length):'–'}</b></div><div>Ø R pro Trade<b>${Rs.length?(Rs.reduce((a,b)=>a+b,0)/Rs.length).toFixed(2):'–'}</b></div><div>Max. Drawdown<b class="neg">${(dd*100).toFixed(1)}%</b></div><div>Rendite<b class="${PT.bal>=PT.start?'pos':'neg'}">${((PT.bal/PT.start-1)*100).toFixed(2)}%</b></div></div>
  <div class="hint" style="padding:0 16px 16px">Tipp: Teste ein Setup mit mindestens 30 bis 50 Trades. Erst wenn Trefferquote, Profit-Faktor und Ø R positiv sind, hat es einen Vorteil.</div>`;
  b.querySelectorAll('input').forEach(i=>i.onkeydown=e=>e.stopPropagation());
  $('#kLev').onchange=e=>{PT.lev=+e.target.value;savePT()};$('#kRisk').onchange=e=>{const v=num(e.target.value);if(v>0)PT.risk=v;savePT()};$('#kFee').onchange=e=>{const v=num(e.target.value);if(v>=0)PT.fee=v;savePT()};
  $('#kStart').onchange=e=>{const v=num(e.target.value);if(v>0){confirmBox('Startkapital ändern?',`Das Konto wird mit ${money(v)} USD neu gestartet. Positionen, Orders und Verlauf werden gelöscht.`,()=>{Object.assign(PT,{start:v,bal:v,pos:[],ord:[],hist:[]});savePT()},()=>renderBottom())}};
  $('#kMine').onclick=()=>confirmBox('Wie dein Capital.com-Konto einstellen?','Startkapital 40 USD, Hebel 5, Risiko 2 % pro Trade, Gebühr 0,05 % pro Seite. Gilt für das normale und das Replay-Konto. Positionen, Orders und Verlauf werden gelöscht.',()=>{
   store.set('crp.myacc',true);const fresh=()=>Object.assign({},MYACC,{pos:[],ord:[],hist:[],seq:1});
   store.set(R.on?'crp.paper':'crp.paper.replay',fresh());Object.assign(PT,fresh());savePT();
   $('#qQty').value='1';store.set('crp.qqty','1');toast('Konto steht jetzt wie dein Capital.com-Konto: 40 USD, Hebel 5, 2 % Risiko. Wird gespeichert.','up',5000)});
  $('#kReset').onclick=()=>confirmBox('Konto zurücksetzen?','Positionen, Orders und Verlauf werden gelöscht. Der Kontostand geht zurück aufs Startkapital.',()=>{Object.assign(PT,{bal:PT.start,pos:[],ord:[],hist:[]});savePT()});
 }
 b.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();const p=PT.pos.find(x=>x.key===a.dataset.go);if(p)setSym(p.sym)});
}
function renderBottomLive(){if(S.btab!=='pos')return;$$('#bbody tr[data-id]').forEach(r=>{const p=PT.pos.find(x=>x.id==r.dataset.id);if(!p)return;const px=pxOf(p.key);const c=k=>r.querySelector(`[data-c=${k}]`);if(px==null){c('px').textContent='–';return}const pl=pnlOf(p,px);c('px').textContent=fmtS(px,p.sym);c('pl').innerHTML=`<b class="${pl>=0?'pos':'neg'}">${sgnMoney(pl)}</b>`;c('pp').innerHTML=`<span class="${pl>=0?'pos':'neg'}">${(pl/(p.entry*p.qty)*100).toFixed(2)}%</span>`;
 for(const f of['sl','tp']){const i=r.querySelector(`input[data-f=${f}]`);if(document.activeElement!==i)i.value=p[f]??''}})}

/* ---------- Rechte Seitenleiste ---------- */
$('#rtabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;S.rtab=b.dataset.t;saveS();renderRight()};
function renderRight(){
 $$('#rtabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.rtab));const el=$('#rbody');
 if(S.rtab==='watch'){
  el.innerHTML=`<div class="rh"><span>Symbol</span><span style="display:flex;gap:4px;align-items:center"><span style="margin-right:44px">Letzter</span><span style="margin-right:24px">Änd. %</span><button id="wAdd" title="Symbol hinzufügen">＋</button></span></div>`+S.watch.map((w,i)=>`<div class="wl ${symKey(w)===symKey(S.sym)?'on':''}" data-i="${i}" draggable="true"><span><span class="s">${esc(w.s)}</span><span class="n">${esc(w.n||KLAB[w.k]||'')}</span></span><span class="p" data-px="${esc(symKey(w))}">–</span><span class="c" data-ch="${esc(symKey(w))}">–</span><button class="x" data-rm="${i}" title="Entfernen">✕</button></div>`).join('');
  el.onclick=e=>{const rm=e.target.closest('[data-rm]');if(rm){e.stopPropagation();S.watch.splice(+rm.dataset.rm,1);saveS();renderRight();startTickers();return}const r=e.target.closest('.wl');if(r)setSym(S.watch[+r.dataset.i]);if(e.target.closest('#wAdd'))openSearch(true)};
  let dragI=null;el.ondragstart=e=>{const r=e.target.closest('.wl');if(r)dragI=+r.dataset.i};el.ondragover=e=>e.preventDefault();el.ondrop=e=>{const r=e.target.closest('.wl');if(r&&dragI!=null){const [m]=S.watch.splice(dragI,1);S.watch.splice(+r.dataset.i,0,m);saveS();renderRight()}dragI=null};
  renderWatchPrices();
 }else if(S.rtab==='obj'){
  el.onclick=null;el.innerHTML=`<div class="rh"><span>Zeichnungen auf ${esc(S.sym.s)} (${draws.length})</span></div>`+(draws.length?draws.slice().reverse().map(d=>`<div class="ob ${d.id===sel?'on':''}" data-id="${d.id}"><span class="dot" style="background:${d.style.color}"></span><span class="nm">${TOOLS[d.type].n}${d.style.text?': '+esc(d.style.text.slice(0,18)):''}</span><button data-a="h" title="Ein/Aus">${ic(d.hidden?'eyeoff':'eye')}</button><button data-a="l" title="Sperren">${ic(d.locked?'lock':'unlock')}</button><button data-a="d" title="Löschen">${ic('trash')}</button></div>`).join(''):'<div class="empty">Noch keine Zeichnungen.<br>Wähl links ein Werkzeug.</div>');
  el.onclick=e=>{const r=e.target.closest('.ob');if(!r)return;const d=draws.find(x=>x.id===r.dataset.id);if(!d)return;const a=e.target.closest('[data-a]');
   if(a){snap();if(a.dataset.a==='h')d.hidden=!d.hidden;else if(a.dataset.a==='l')d.locked=!d.locked;else{draws=draws.filter(x=>x!==d);if(sel===d.id)sel=null}saveDraws()}else{sel=d.id;const l=tToL(d.pts[0].t),r2=ts.getVisibleLogicalRange();if(r2&&(l<r2.from||l>r2.to)){const w=r2.to-r2.from;ts.setVisibleLogicalRange({from:l-w/2,to:l+w/2})}}renderFtb();renderRight()};
 }else{
  el.innerHTML=`<div class="rh"><span>Preisalarme (${ALERTS.length})</span><button id="alNew">＋ Neu</button></div>`+(ALERTS.length?ALERTS.map(a=>`<div class="ob" data-id="${a.id}"><span style="color:var(--warn)">${ic('bell')}</span><span class="nm"><b>${esc(a.sym.s)}</b> kreuzt ${fmtS(a.price,a.sym)}<br><span class="mut" style="font-size:11px">${esc(a.note||'')} aktuell ${fmtS(pxOf(a.key),a.sym)}</span></span><button data-a="d" title="Löschen">${ic('trash')}</button></div>`).join(''):'<div class="empty">Keine Alarme. Ein Alarm meldet sich mit Ton und Hinweis, wenn der Preis die Linie kreuzt. Die Seite muss dafür offen sein.</div>');
  el.onclick=e=>{if(e.target.closest('#alNew'))return openAlert();const r=e.target.closest('.ob');if(!r)return;const a=ALERTS.find(x=>x.id===r.dataset.id);if(!a)return;if(e.target.closest('[data-a]')){ALERTS=ALERTS.filter(x=>x!==a);saveAl()}else setSym(a.sym)};
 }
}
function renderWatchPrices(){if(S.rtab!=='watch')return;$$('#rbody [data-px]').forEach(e=>{const k=e.dataset.px,w=S.watch.find(x=>symKey(x)===k);const px=lastPx[k];e.textContent=px==null?'–':fmtS(px,w||{k:'crypto'});const c=$(`#rbody [data-ch="${CSS.escape(k)}"]`);const pv=prevPx[k];if(c&&px!=null&&pv){const ch=(px-pv)/pv*100;c.textContent=(ch>=0?'+':'')+ch.toFixed(2)+'%';c.className='c '+(ch>=0?'pos':'neg')}})}
function setSym(s){if(!s)return;if(R.on)exitReplay(true);if(s.src==='td'&&!TFS[S.tf].td)S.tf='1h';S.sym=s;saveS();TK.open=false;renderTop();load();renderBottom()}

/* ---------- Symbolsuche ---------- */
let sAdd=false,sCat='all',sRes=[],sAct=0,bnList=null,sTimer=null;
function modal(id,on){$(id).classList.toggle('on',on)}
$$('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))m.classList.remove('on')}));
$('#symBtn').onclick=()=>openSearch(false);$('#cmpAdd').onclick=()=>{if(!S.watch.some(w=>symKey(w)===symKey(S.sym))){S.watch.push(S.sym);saveS();renderRight();startTickers();toast(S.sym.s+' zur Watchlist hinzugefügt')}else openSearch(true)};
function openSearch(add,init=''){sAdd=add;$('#sTitle').textContent=add?'Zur Watchlist hinzufügen':'Symbolsuche';modal('#mSearch',true);$('#sq').value=init;setTimeout(()=>$('#sq').focus(),30);doSearch()}
$('#sCats').innerHTML=[['all','Alle'],['crypto','Krypto'],['stock','Aktien'],['etf','ETFs'],['forex','Forex & Rohstoffe'],['index','Indizes']].map(([k,l])=>`<button data-c="${k}" class="${k==='all'?'on':''}">${l}</button>`).join('');
$('#sCats').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;sCat=b.dataset.c;$$('#sCats button').forEach(x=>x.classList.toggle('on',x===b));doSearch()};
$('#sq').oninput=()=>{clearTimeout(sTimer);sTimer=setTimeout(doSearch,250)};
$('#sq').onkeydown=e=>{e.stopPropagation();if(e.key==='ArrowDown'){sAct=Math.min(sAct+1,sRes.length-1);paintRes()}else if(e.key==='ArrowUp'){sAct=Math.max(sAct-1,0);paintRes()}else if(e.key==='Enter'){if(sRes[sAct])pick(sRes[sAct])}else if(e.key==='Escape')modal('#mSearch',false)};
const tdKind=t=>/etf/i.test(t)?'etf':/currency|physical/i.test(t)?'forex':/digital/i.test(t)?'crypto':/index/i.test(t)?'index':/stock|share|reit|adr|depositary/i.test(t)?'stock':'other';
async function doSearch(){
 const q=$('#sq').value.trim().toUpperCase().replace(/\s+/g,'');const my=Symbol();doSearch.cur=my;let out=[];
 if(!q){out=DEF_WATCH.concat([{s:'BNBUSDT',src:'bn',k:'crypto',n:'BNB / TetherUS'},{s:'DOGEUSDT',src:'bn',k:'crypto',n:'Dogecoin / TetherUS'},{s:'MSFT',src:'td',k:'stock',n:'Microsoft'},{s:'AMZN',src:'td',k:'stock',n:'Amazon'},{s:'META',src:'td',k:'stock',n:'Meta Platforms'},{s:'GOOGL',src:'td',k:'stock',n:'Alphabet'},{s:'GBP/USD',src:'td',k:'forex',n:'Britisches Pfund / US-Dollar'},{s:'USD/CHF',src:'td',k:'forex',n:'US-Dollar / Franken'},{s:'XAG/USD',src:'td',k:'forex',n:'Silber / US-Dollar'}])}
 else{
  if(sCat==='all'||sCat==='crypto'){try{if(!bnList){const r=await bnFetch('/api/v3/ticker/price');bnList=r.map(x=>x.symbol)}}catch(e){bnList=bnList||[]}
   const qq=q.replace('/','');out=out.concat(bnList.filter(s=>s.startsWith(qq)&&/(USDT|USDC|BTC|EUR|FDUSD)$/.test(s)).sort((a,b)=>(b.endsWith('USDT')-a.endsWith('USDT'))||a.length-b.length).slice(0,12).map(s=>({s,src:'bn',k:'crypto',n:s.replace(/(USDT|USDC|BTC|EUR|FDUSD)$/,' / $1')})))}
  if(sCat!=='crypto'){try{const r=await fetch('https://api.twelvedata.com/symbol_search?symbol='+encodeURIComponent($('#sq').value.trim())+'&outputsize=30');const j=await r.json();
   const seen=new Set();for(const d of j.data||[]){const k=tdKind(d.instrument_type);if(k==='crypto')continue;const us=/united states/i.test(d.country||'')||k==='forex';const id=d.symbol+(us?'':':'+d.exchange);if(seen.has(id))continue;seen.add(id);out.push({s:d.symbol,src:'td',k,n:d.instrument_name,ex:us?undefined:d.exchange,c:d.country})}}catch(e){}}
 }
 if(doSearch.cur!==my)return;
 if(sCat!=='all')out=out.filter(s=>s.k===sCat||(sCat==='forex'&&s.k==='forex'));
 sRes=out.slice(0,40);sAct=0;paintRes();
}
function paintRes(){$('#sRes').innerHTML=sRes.length?sRes.map((s,i)=>`<div class="sr ${i===sAct?'act':''}" data-i="${i}"><b>${esc(s.s)}</b><span class="d">${esc(s.n||'')}</span><span class="badge">${KLAB[s.k]||''}${s.ex?' · '+esc(s.ex):''}</span><span class="badge">${s.src==='bn'?'Binance':'Twelve Data'+(tdKey?'':' · Key nötig')}</span></div>`).join(''):'<div class="empty">Nichts gefunden</div>';
 $$('#sRes .sr').forEach(r=>r.onclick=()=>pick(sRes[+r.dataset.i]));const a=$('#sRes .act');if(a)a.scrollIntoView({block:'nearest'})}
function pick(s){const c={s:s.s,src:s.src,k:s.k,n:s.n};if(s.ex)c.ex=s.ex;modal('#mSearch',false);if(sAdd){if(!S.watch.some(w=>symKey(w)===symKey(c))){S.watch.push(c);saveS();renderRight();startTickers()}}else setSym(c)}

/* ---------- Indikator-Dialog ---------- */
$('#indBtn').onclick=()=>{modal('#mInd',true);$('#iq').value='';paintInd();setTimeout(()=>$('#iq').focus(),30)};
$('#iq').oninput=paintInd;$('#iq').onkeydown=e=>e.stopPropagation();
function paintInd(){const q=$('#iq').value.toLowerCase();$('#iList').innerHTML=Object.entries(IND).filter(([k,v])=>v.n.toLowerCase().includes(q)||k.includes(q)).map(([k,v])=>`<div class="il" data-k="${k}"><span>${v.n}</span><small>${v.pane?'eigenes Fenster':'im Chart'}</small></div>`).join('');
 $$('#iList .il').forEach(r=>r.onclick=()=>{const k=r.dataset.k;S.inds.push({id:uid(),t:k,p:{...IND[k].p},c:IND[k].c?[...IND[k].c]:undefined,on:true});saveS();buildInds();toast(IND[k].n+' hinzugefügt')})}

/* ---------- Alarm-Dialog ---------- */
function openAlert(price){const px=price??pxOf(symKey(S.sym));$('#aSym').textContent=S.sym.s;$('#aPrice').value=px!=null?(+px).toFixed(dec):'';$('#aNote').value='';modal('#mAlert',true);setTimeout(()=>$('#aPrice').focus(),30);try{if(Notification.permission==='default')Notification.requestPermission()}catch(e){}}
$('#alBtn').onclick=()=>openAlert();
$('#aSave').onclick=()=>{const v=num($('#aPrice').value);if(!(v>0))return;ALERTS.push({id:uid(),key:symKey(S.sym),sym:S.sym,price:v,note:$('#aNote').value.trim().slice(0,40)});saveAl();modal('#mAlert',false);toast('Alarm erstellt bei '+fmt(v))};
$$('#mAlert input').forEach(i=>i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('#aSave').click()});

/* ---------- API-Key ---------- */
$('#keyBtn').onclick=()=>{$('#kIn').value=tdKey;const u=store.get('crp.tduse',{d:'',n:0});$('#kUse').textContent=u.d===new Date().toISOString().slice(0,10)?`Heute von dieser Seite verbraucht: ca. ${u.n} von 800 Abfragen.`:'';modal('#mKey',true)};
$('#kIn').onkeydown=e=>e.stopPropagation();
$('#kSave').onclick=()=>{tdKey=$('#kIn').value.trim().replace(/[^A-Za-z0-9_-]/g,'').slice(0,64);store.rawSet('cr.tdkey',tdKey);modal('#mKey',false);toast(tdKey?'Key gespeichert':'Key entfernt');load();startTickers()};

/* ---------- Bestätigung, Toasts, Ton ---------- */
function confirmBox(t,m,ok,cancel){$('#cT').textContent=t;$('#cM').textContent=m;modal('#mConf',true);$('#cOk').onclick=()=>{modal('#mConf',false);ok()};$$('#mConf [data-close]').forEach(b=>b.onclick=()=>{modal('#mConf',false);cancel&&cancel()})}
function toast(m,k='',ms=3500){const t=document.createElement('div');t.className='toast '+k;t.textContent=m;$('#toasts').appendChild(t);setTimeout(()=>t.remove(),ms)}
let actx=null;function beep(f=660,d=.12){try{actx=actx||new AudioContext();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;g.gain.value=.06;o.connect(g);g.connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+d);o.stop(actx.currentTime+d)}catch(e){}}

/* ---------- Tastatur ---------- */
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select'))return;const k=e.key,mod=e.ctrlKey||e.metaKey;
 if(mod&&k.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redoF():undo();return}if(mod&&k.toLowerCase()==='y'){e.preventDefault();redoF();return}
 if(mod&&k.toLowerCase()==='d'){e.preventDefault();cloneSel();return}
 if(k==='Delete'||k==='Backspace'){if(sel){e.preventDefault();delSel()}return}
 if(R.on&&!e.altKey&&!mod){if(k===' '&&!R.pick){e.preventDefault();togglePlay();return}if(e.shiftKey&&k==='ArrowRight'){e.preventDefault();stepBar();return}if(e.shiftKey&&k==='ArrowLeft'){e.preventDefault();stepBack();return}if(e.shiftKey&&k==='ArrowDown'){e.preventDefault();togglePlay();return}if(k==='Escape'&&R.pick&&!creating){if(R.idx)cancelPick();else exitReplay();return}}
 if(k==='Escape'){if(creating){if(creating.np===99&&creating.d.pts.length>2){const d=creating.d;d.pts.pop();snap();draws.push(d);finishCreate(d)}else{creating=null;lockChart(false)}}else if(sel){sel=null;renderFtb();renderRight()}else setTool('cross');closeFly();return}
 if(k==='Enter'&&creating&&creating.np===99){const d=creating.d;d.pts.pop();snap();draws.push(d);finishCreate(d);return}
 if(e.altKey){const c=e.code;const m={KeyT:'trend',KeyH:'hline',KeyJ:'hray',KeyV:'vline',KeyC:'crossline',KeyF:'fib'};if(e.shiftKey&&c==='KeyR'){e.preventDefault();setTool('rect');return}if(m[c]){e.preventDefault();setTool(m[c]);return}if(c==='KeyA'){e.preventDefault();openAlert();return}if(c==='KeyR'){e.preventDefault();ts.resetTimeScale();chart.priceScale('right').applyOptions({autoScale:true});return}}
 if(!mod&&!e.altKey&&/^[a-zA-Z0-9]$/.test(k)&&!$('.modal.on')){e.preventDefault();openSearch(false,k)}
});

/* ---------- Fair Value Gap [LuxAlgo] – Nachbau der Original-Logik (CC BY-NC-SA 4.0, LuxAlgo) ---------- */
let luxCache={k:'',r:null};
function luxCalc(p){
 const key=JSON.stringify(p)+bars.length+':'+(bars.length?bars[bars.length-1].close+':'+bars[0].time:'');if(luxCache.k===key)return luxCache.r;
 const F=[];let cum=0,active=[];const st={bull:0,bear:0,bullM:0,bearM:0,bullBars:0,bearBars:0};
 for(let n=0;n<bars.length;n++){const b=bars[n];cum+=(b.high-b.low)/b.low;
  if(n>=2){const thr=p.auto?cum/n:p.thr/100,h2=bars[n-2],c1=bars[n-1].close;
   if(b.low>h2.high&&c1>h2.high&&(b.low-h2.high)/h2.high>thr){const f={max:b.low,min:h2.high,bull:true,n,end:null,dmax:b.low,dmin:h2.high};F.push(f);active.push(f);st.bull++}
   else if(b.high<h2.low&&c1<h2.low&&(h2.low-b.high)/b.high>thr){const f={max:h2.low,min:b.high,bull:false,n,end:null,dmax:h2.low,dmin:b.high};F.push(f);active.push(f);st.bear++}}
  for(const f of active){if(f.n===n)continue;
   if(f.bull){if(b.close<f.min){f.end=n;st.bullM++;st.bullBars+=n-f.n}else if(p.dyn)f.dmax=Math.max(Math.min(b.close,f.dmax),f.min)}
   else{if(b.close>f.max){f.end=n;st.bearM++;st.bearBars+=n-f.n}else if(p.dyn)f.dmin=Math.min(Math.max(b.close,f.dmin),f.max)}}
  active=active.filter(f=>f.end===null)}
 luxCache={k:key,r:{F,st}};return luxCache.r}
function drawLuxFvg(){
 const ind=S.inds.find(i=>i.t==='luxfvg'&&i.on!==false);if(!ind||!bars.length||!main)return;const p=Object.assign({},IND.luxfvg.p,ind.p),col=ind.c||IND.luxfvg.c;
 const {F,st}=luxCalc(p);const r=ts.getVisibleLogicalRange();if(!r)return;
 cx.save();cx.beginPath();cx.rect(0,0,PW,PH);cx.clip();
 for(const f of F){const x0=lToX(f.n-2),x1=lToX(f.n+p.ext);if(x1<0||x0>PW)continue;
  const top=pToY(p.dyn&&f.bull&&f.end===null?f.dmax:f.max),bot=pToY(p.dyn&&!f.bull&&f.end===null?f.dmin:f.min);if(top==null||bot==null)continue;
  cx.fillStyle=hexA(f.bull?col[0]:col[1],.3);cx.fillRect(x0,Math.min(top,bot),x1-x0,Math.abs(bot-top));
  if(p.mit&&f.end!==null){const y=pToY(f.bull?f.min:f.max);cx.strokeStyle=f.bull?col[0]:col[1];cx.setLineDash([4,3]);cx.lineWidth=1;cx.beginPath();cx.moveTo(x0,y);cx.lineTo(lToX(f.end),y);cx.stroke();cx.setLineDash([])}}
 if(p.lvls>0){const un=F.filter(f=>f.end===null).slice(-p.lvls);for(const f of un){const y=pToY(f.bull?f.min:f.max);if(y==null)continue;cx.strokeStyle=f.bull?col[0]:col[1];cx.setLineDash([4,3]);cx.lineWidth=1.5;cx.beginPath();cx.moveTo(lToX(f.n-2),y);cx.lineTo(PW,y);cx.stroke();cx.setLineDash([])}}
 cx.restore();
 if(p.dash){const rows=[['','Bullish','Bearish'],['Anzahl',String(st.bull),String(st.bear)],['Gefüllt',st.bull?Math.round(st.bullM/st.bull*100)+'%':'–',st.bear?Math.round(st.bearM/st.bear*100)+'%':'–'],['Ø Kerzen bis gefüllt',st.bullM?Math.round(st.bullBars/st.bullM)+'':'–',st.bearM?Math.round(st.bearBars/st.bearM)+'':'–']];
  cx.save();cx.font='11px -apple-system,BlinkMacSystemFont,sans-serif';const cw0=118,cw1=56,rh=19,W=cw0+2*cw1,H=rows.length*rh,x=PW-W-10,y=10;cx.fillStyle=S.theme==='dark'?'rgba(30,34,45,.92)':'rgba(255,255,255,.92)';cx.fillRect(x,y,W,H);cx.strokeStyle=css('--line2');cx.strokeRect(x,y,W,H);
  rows.forEach((rw,i)=>{rw.forEach((t,j)=>{cx.fillStyle=i===0&&j>0?(j===1?col[0]:col[1]):css('--tx');cx.textAlign=j?'center':'left';cx.textBaseline='middle';cx.fillText(t,j?x+cw0+(j-1)*cw1+cw1/2:x+8,y+i*rh+rh/2)})});cx.restore()}
}

/* ---------- Replay ---------- */
const RSP=[0.5,1,2,3,5,10,20];
function swapPT(rep){const keep={lev:PT.lev,risk:PT.risk,fee:PT.fee};store.set(rep?'crp.paper':'crp.paper.replay',PT);for(const k of Object.keys(PT))delete PT[k];
 Object.assign(PT,ptDefaults(),{pos:[],ord:[],hist:[],seq:1},rep?keep:{},store.get(rep?'crp.paper.replay':'crp.paper',{}));renderAcct();renderBottom();startTickers()}
function enterReplay(){
 if(R.on){startPick();return}if(!bars.length)return toast('Noch keine Kursdaten','wa');
 R.on=true;R.full=bars.slice();R.live={[symKey(S.sym)]:lastPx[symKey(S.sym)]};R.idx=0;swapPT(true);TK.open=false;renderTicket();startPick();
}
function startPick(){pause();R.pick=true;if(bars.length!==R.full.length){R.sub=0;bars=R.full.slice();T=bars.map(b=>b.time);setMainData();feedInds();ccache.clear()}renderReplay();toast('Klick in den Chart, wo das Replay starten soll. Oder nimm „Zufällig“.')}
function cancelPick(){R.pick=false;showUpTo(R.idx);renderReplay()}
function showUpTo(i){bars=R.full.slice(0,i+1);T=bars.map(b=>b.time);setMainData();feedInds();ccache.clear();const b=bars[bars.length-1];R.u=b.u;R.ue=b.u+tfS();lastPx[symKey(S.sym)]=b.close;legendValues(null);renderReplay()}
function setStart(i){
 const n=R.full.length;if(n<30)return toast('Zu wenig Kursdaten für ein Replay','wa');i=clamp(i,20,n-2);R.pick=false;R.nyU=null;R.idx=i;R.sub=0;
 if(PT.pos.length||PT.ord.length){PT.pos=[];PT.ord=[];savePT()}
 showUpTo(i);onPrice(S.sym,bars[bars.length-1].close,null,null,true);ts.setVisibleLogicalRange({from:i-130,to:i+35});
}
async function nyOpenRandom(){
 const days=Math.max(3,Math.min(45,Math.floor(14000*tfS()/86400)));const now=Date.now(),c=[];
 for(let k=2;k<=days;k++){const d=new Date(now-k*86400000),wd=d.getUTCDay(),m=d.getUTCMonth()+1,dd=d.getUTCDate();
  if(wd===0||wd===6)continue;if((m===12&&dd>=22)||(m===1&&dd<=2)||(m===7&&dd===4))continue;
  if(m===11&&wd>=4&&wd<=5&&dd>=22&&dd<=29)continue;c.push(d.toISOString().slice(0,10))}
 if(!c.length)return toast('Kein passender Tag gefunden','wa');
 R.seen=R.seen||[];let pool=c.filter(d=>!R.seen.includes(d));if(!pool.length){R.seen=[];pool=c}
 const ds=pool[Math.floor(Math.random()*pool.length)];R.seen.push(ds);
 if(R.jumping)return;R.jumping=true;$('#nyB').disabled=true;const nb=$('#rNy');if(nb)nb.disabled=true;
 try{const ok=await jumpTo(ds,'09:30','America/New_York');if(ok!==false)R.nyU=wallToUTC(ds,'09:30','America/New_York');
  if(ok===false&&R.full.length){const lo=R.full[0].u+86400,inr=c.filter(d=>Date.parse(d+'T14:30:00Z')/1000>lo);if(inr.length){const d2=inr[Math.floor(Math.random()*inr.length)];if(await jumpTo(d2,'09:30','America/New_York')!==false)R.nyU=wallToUTC(d2,'09:30','America/New_York')}}}
 finally{R.jumping=false;$('#nyB').disabled=false;const nb2=$('#rNy');if(nb2)nb2.disabled=false}}
function randomStart(){const rr=S.rr||{};
 if(rr.from&&rr.to){const a=Date.parse(rr.from+'T00:00:00Z'),b=Date.parse(rr.to+'T00:00:00Z');if(b>=a){let d,t=0;do{d=new Date(a+Math.floor(Math.random()*((b-a)/86400000+1))*86400000);t++}while((d.getUTCDay()===0||d.getUTCDay()===6)&&rr.wd&&t<30);const ds=d.toISOString().slice(0,10);
  if(rr.ny)return jumpTo(ds,rr.time||'09:30','America/New_York');const hh=String(Math.floor(Math.random()*24)).padStart(2,'0'),mm=String(Math.floor(Math.random()*12)*5).padStart(2,'0');return jumpTo(ds,hh+':'+mm,S.tz)}}
 const n=R.full.length;const lo=Math.min(Math.max(150,Math.round(n*.2)),n-80),hi=Math.max(lo+1,n-60);if(!R.on)enterReplay();setStart(lo+Math.floor(Math.random()*(hi-lo)))}
function rEnd(){pause();toast('Replay am Ende: Du bist wieder in der Gegenwart angekommen.','wa',5000);renderReplay();return false}
function pushBar(b,isNew,hi,lo){
 if(isNew){bars.push(b);T.push(b.time);main.update(mainPoint(bars.length-1));feedInds()}else{bars[bars.length-1]=b;main.update(mainPoint(bars.length-1));tickInds()}
 R.u=b.u;R.ue=b.u+tfS();onPrice(S.sym,b.close,hi??b.high,lo??b.low,true);
}
function stepBar(){
 if(R.pick||!R.on)return false;const nb=R.full[R.idx+1];if(!nb)return rEnd();
 if(R.sub){const path=nb.close>=nb.open?[nb.open,nb.low,nb.high,nb.close]:[nb.open,nb.high,nb.low,nb.close];const seg=path.slice(R.sub-1);pushBar({...nb},false,Math.max(...seg),Math.min(...seg))}else pushBar({...nb},true);
 R.sub=0;R.idx++;renderReplay();return true;
}
function tick(){
 if(!R.build)return stepBar();
 const nb=R.full[R.idx+1];if(!nb)return rEnd();
 const path=nb.close>=nb.open?[nb.open,nb.low,nb.high,nb.close]:[nb.open,nb.high,nb.low,nb.close];const k=++R.sub,seen=path.slice(0,k);
 const pb={time:nb.time,u:nb.u,open:nb.open,high:Math.max(...seen),low:Math.min(...seen),close:path[k-1],volume:(nb.volume||0)*k/4};
 const a=path[Math.max(0,k-2)],c=path[k-1];pushBar(pb,k===1,Math.max(a,c),Math.min(a,c));
 if(k===4){R.sub=0;R.idx++}renderReplay();return true;
}
function stepBack(){if(R.pick||!R.on)return;pause();if(!R.sub)R.idx=Math.max(20,R.idx-1);R.sub=0;showUpTo(R.idx)}
function pause(){R.play=false;clearInterval(R.timer);R.timer=null;renderReplay()}
function play(){if(R.pick||!R.on)return;if(!R.full[R.idx+1])return rEnd();R.play=true;clearInterval(R.timer);R.timer=setInterval(()=>{if(!tick())pause()},1000/R.speed/(R.build?4:1));renderReplay()}
function togglePlay(){R.play?pause():play()}
function exitReplay(silent){
 if(!R.on)return;pause();R.on=false;R.pick=false;R.sub=0;swapPT(false);
 bars=R.full;T=bars.map(b=>b.time);setMainData();feedInds();ccache.clear();const k=symKey(S.sym);lastPx[k]=R.live[k]??(bars.length?bars[bars.length-1].close:undefined);
 if(bars.length)curBarOpenUTC=bars[bars.length-1].u;ts.scrollToRealTime();renderReplay();renderAcct();if(!silent)toast('Zurück im Live-Chart')}
function replayOverlay(){
 if(!R.on)return;
 if(R.pick){cx.save();cx.fillStyle='rgba(41,98,255,.06)';cx.fillRect(0,0,PW,PH);if(R.mx!=null){const l=Math.round(xToL(R.mx)),x=lToX(l);cx.fillStyle='rgba(19,23,34,.55)';cx.fillRect(x,0,PW-x,PH);cx.strokeStyle='#2962ff';cx.lineWidth=2;cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,PH);cx.stroke();
  const b=R.full[clamp(l,0,R.full.length-1)];lbl('▶ Replay ab hier'+(b?' · '+dtf(b.u,{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):''),x+6,PH-80,'#2962ff','#fff','left')}cx.restore();return}
 if(R.nyU){let j=R.full.findIndex(b=>b.u>=R.nyU);if(j>=0){const xo=lToX(j)-AX.a*.5;if(xo>0&&xo<PW){cx.save();cx.strokeStyle='#f0b90b';cx.lineWidth=1.5;cx.setLineDash([6,4]);cx.beginPath();cx.moveTo(xo,0);cx.lineTo(xo,PH);cx.stroke();cx.restore();
  const ch=new Intl.DateTimeFormat('de-CH',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit'}).format(new Date(R.nyU*1000));lbl('🗽 NY-Börse öffnet 09:30 NY = '+ch+' Uhr CH',xo>PW-320?xo-6:xo+6,PH-60,'#f0b90b','#000',xo>PW-320?'right':'left')}}}
 const x=lToX(bars.length-1)+AX.a*.5+2;if(x<PW){cx.save();cx.strokeStyle='rgba(41,98,255,.55)';cx.setLineDash([4,4]);cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,PH);cx.stroke();cx.restore()}
}
function renderReplay(){
 const el=$('#rbar');$('#rpB').classList.toggle('on',R.on);el.style.display=R.on?'flex':'none';if(!R.on)return;
 if(!el.dataset.built){el.dataset.built=1;
  el.innerHTML=`<span class="rl">REPLAY</span>
  <button class="tb" id="rPick" title="Startpunkt im Chart wählen">${ic('crossline')}<span>Start wählen</span></button>
  <button class="btnp" id="rNy" title="Zufälliger Werktag, startet genau vor der NY-Börseneröffnung 09:30" style="height:30px;padding:0 12px;white-space:nowrap">🗽 NY-Open zufällig</button><button class="tb" id="rRand" title="Zufälliger Startpunkt irgendwann">🎲<span>Zufällig</span></button><button class="tb" id="rRange" title="Zeitraum für Zufällig festlegen" data-pop="1">${ic('gear')}</button><div class="sep"></div>
  <input type="date" id="rDate" title="Datum"><input type="time" id="rTime" value="09:30" title="Uhrzeit (in der gewählten Zeitzone)">
  <select id="rPre" title="Schnellwahl"><option value="">Uhrzeit …</option><option value="America/New_York|08:00">NY-Session 08:00 NY</option><option value="America/New_York|09:30">NY-Börse 09:30 NY</option><option value="America/New_York|07:00">NY Killzone 07:00 NY</option><option value="Europe/London|08:00">London 08:00 London</option><option value="Asia/Tokyo|09:00">Asien 09:00 Tokio</option></select>
  <button class="tb" id="rGo" title="Replay genau ab diesem Zeitpunkt">Springen</button><div class="sep"></div>
  <button class="tb" id="rBack" title="Eine Kerze zurück (Shift+←)"><svg viewBox="0 0 28 28" fill="currentColor"><path d="M8 7h2.5v14H8zM21 7v14L11.5 14z"/></svg></button>
  <button class="tb rplay" id="rPlay" title="Play / Pause (Leertaste)"></button>
  <button class="tb" id="rStep" title="Eine Kerze vor (Shift+→)"><svg viewBox="0 0 28 28" fill="currentColor"><path d="M7 7v14l9.5-7zM18 7h2.5v14H18z"/></svg></button>
  <select id="rSpd" title="Geschwindigkeit">${RSP.map(v=>`<option value="${v}">${String(v).replace('.',',')} Kerzen/s</option>`).join('')}</select>
  <label class="rchk" title="Jede Kerze baut sich auf: Open, Hoch/Tief, Close"><input type="checkbox" id="rBuild"> Kerzen aufbauen</label><div class="sep"></div>
  <span class="rd" id="rInfo"></span>
  <button class="tb" id="rExit" title="Replay beenden">${ic('x')}</button>`;
  $('#rPick').onclick=startPick;$('#rRand').onclick=randomStart;$('#rNy').onclick=nyOpenRandom;$('#rRange').onclick=e=>rangePop(e.currentTarget);$('#rBack').onclick=stepBack;$('#rPlay').onclick=togglePlay;$('#rStep').onclick=()=>{pause();stepBar()};$('#rExit').onclick=()=>exitReplay();
  $('#rSpd').value=String(R.speed);$('#rBuild').checked=R.build;
  $('#rSpd').onchange=e=>{R.speed=+e.target.value;store.set('crp.rspeed',R.speed);if(R.play)play()};$('#rBuild').onchange=e=>{R.build=e.target.checked;store.set('crp.rbuild',R.build);if(R.play)play()};
  $('#rGo').onclick=()=>jumpTo($('#rDate').value,$('#rTime').value,S.tz);
  $('#rPre').onchange=e=>{const v=e.target.value;if(!v)return;const[z,t]=v.split('|');e.target.value='';if(z!==S.tz){setTz(z)}$('#rTime').value=t;jumpTo($('#rDate').value,t,z)};
  el.querySelectorAll('input,select').forEach(i=>i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&i.id!=='rPre')$('#rGo').click()}));
 }
 if(!$('#rDate').value){const b=bars[bars.length-1]||R.full[R.full.length-1];if(b)$('#rDate').value=ymd(b.u)}
 const b=bars[bars.length-1],left=R.full.length-1-R.idx;
 $('#rPick').classList.toggle('on',R.pick);['rBack','rPlay','rStep'].forEach(id=>$('#'+id).disabled=R.pick);
 $('#rPlay').innerHTML=R.play?'<svg viewBox="0 0 28 28" fill="currentColor"><path d="M9 7h3.5v14H9zM15.5 7H19v14h-3.5z"/></svg>':'<svg viewBox="0 0 28 28" fill="currentColor"><path d="M9 6l13 8-13 8z"/></svg>';
 $('#rInfo').textContent=R.pick?'Klick in den Chart …':b?(tfS()>=86400?new Date(b.u*1000).toLocaleDateString('de-CH',{timeZone:'UTC',weekday:'short',day:'2-digit',month:'2-digit',year:'2-digit'})+` · noch ${left} Kerzen`:dtf(b.u,{weekday:'short',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})+` ${tzShort()} · noch ${left} Kerzen`):'';
}
function rangePop(anchor){$$('.pop').forEach(p=>p.remove());const rr=Object.assign({from:'',to:'',ny:true,wd:true,time:'09:30'},S.rr||{});const p=document.createElement('div');p.className='pop';const r=anchor.getBoundingClientRect(),cr=cw.getBoundingClientRect();
 p.style.left=Math.max(8,r.left-cr.left-120)+'px';p.style.bottom=(cr.bottom-r.top+8)+'px';p.style.width='280px';
 p.innerHTML=`<div style="font-weight:600;margin-bottom:8px">Zufällig: Zeitraum</div>
 <div class="frow" style="margin-bottom:6px"><span>Von</span><input type="date" id="rrF" value="${rr.from}"></div>
 <div class="frow" style="margin-bottom:6px"><span>Bis</span><input type="date" id="rrT" value="${rr.to}"></div>
 <label class="hint" style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" id="rrW" ${rr.wd?'checked':''}> nur Werktage (Mo–Fr)</label>
 <label class="hint" style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" id="rrN" ${rr.ny?'checked':''}> immer zur gleichen NY-Uhrzeit starten</label>
 <div class="frow" style="margin-bottom:10px"><span>NY-Uhrzeit</span><input type="time" id="rrH" value="${rr.time}"></div>
 <div class="hint" style="margin-bottom:10px">Ohne Datum wählt „Zufällig“ irgendwo in den geladenen Kursen. Ältere Kurse werden bei Bedarf nachgeladen.</div>
 <div style="display:flex;justify-content:space-between;gap:8px"><button class="xb" id="rrX">Zurücksetzen</button><button class="btnp" id="rrS" style="height:30px">Speichern</button></div>`;
 cw.appendChild(p);p.querySelectorAll('input').forEach(i=>i.addEventListener('keydown',e=>e.stopPropagation()));
 p.querySelector('#rrS').onclick=()=>{const f=p.querySelector('#rrF').value,t=p.querySelector('#rrT').value;if(f&&t&&t<f)return toast('„Bis“ liegt vor „Von“','wa');S.rr={from:f,to:t,wd:p.querySelector('#rrW').checked,ny:p.querySelector('#rrN').checked,time:p.querySelector('#rrH').value||'09:30'};saveS();p.remove();toast(f&&t?`Zufällig wählt jetzt zwischen ${f} und ${t}`:'Zufällig wählt wieder in allen geladenen Kursen')};
 p.querySelector('#rrX').onclick=()=>{S.rr=null;saveS();p.remove();toast('Zeitraum zurückgesetzt')}}
function ymd(u){const p={};for(const x of new Intl.DateTimeFormat('en-CA',{timeZone:tzName(S.tz),year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(u*1000)))p[x.type]=x.value;return`${p.year}-${p.month}-${p.day}`}
// Replay-Zeitpunkt beim Wechsel des Timeframes halten: ältere Kurse nachladen, sonst klar melden
async function replayCatchUp(target,g){if(!R.on||g!==gen)return;const fmtD=u=>dtf(u,{day:'2-digit',month:'2-digit',year:'numeric'});
 toast('Lade ältere Kurse für '+fmtD(target)+' …','',4000);let n=0;if(!hasMore&&oldErr>=3){hasMore=true;oldErr=0}
 while(R.on&&g===gen&&R.full[0].u>target&&hasMore&&n<12){while(loadingOld)await sleep(80);n++;const b0=R.full[0].u;await loadOlder();if(R.full[0].u===b0)await sleep(400)}
 if(!R.on||g!==gen)return;
 if(R.full[0].u>target){toast(`Auf diesem Timeframe gibt es Kurse erst ab ${fmtD(R.full[0].u)}. Das Replay steht deshalb dort (nicht am ${fmtD(target)}). Zeichnungen von ${fmtD(target)} siehst du hier nicht.`,'wa',9000);return}
 let i=R.full.length-1;while(i>0&&R.full[i].u+tfS()>target)i--;R.idx=i;R.sub=0;showUpTo(i);try{ts.setVisibleLogicalRange({from:i-130,to:i+35})}catch(e){}renderReplay();toast('Replay steht wieder am '+fmtD(R.full[i].u),'',3000)}
async function jumpTo(date,time,z){
 if(!date)return toast('Bitte zuerst ein Datum wählen','wa');
 if(!R.on){enterReplay();if(!R.on)return}
 pause();let target=tfS()>=86400?Date.UTC(...date.split('-').map((v,i)=>i===1?v-1:+v))/1000:wallToUTC(date,time,z);
 if(target>R.full[R.full.length-1].u)return toast('Dieser Zeitpunkt liegt in der Zukunft oder ist noch nicht geladen','wa');
 if(!hasMore&&oldErr>=3){hasMore=true;oldErr=0}
 let n=0;if(R.full[0].u>=target)toast('Lade ältere Kurse …');
 while(R.full[0].u>=target&&hasMore&&n<60){while(loadingOld)await sleep(80);if(R.full[0].u<target)break;n++;const b0=R.full[0].u;await loadOlder();if(R.full[0].u===b0)await sleep(400)}
 if(R.full[0].u>=target){toast('So weit zurück gibt es keine Kursdaten. Ältester Kurs: '+dtf(R.full[0].u,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}),'wa',6000);return false}
 let i=R.full.length-1;while(i>0&&R.full[i].u>=target)i--;
 setStart(i);R.lastJump=date;const nb=R.full[i+1];
 toast(nb?`Replay steht kurz vor ${dtf(nb.u,{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} ${tzShort()}. Drück Play.`:'Bereit');
}
function setTz(z){saveDraws();S.tz=z;saveS();offCache.clear();
 // Zeichnungen in UTC sichern, dann mit neuer Zeitzone neu laden
 if(R.on){R.u=bars.length?bars[bars.length-1].u:R.u}
 renderTz();load()}
function renderTz(){const now=Date.now()/1000;$('#tzBtn').innerHTML=`<span style="font-variant-numeric:tabular-nums">${dtf(now,{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span><span class="mut">${tzShort()}</span>`}
setInterval(renderTz,1000);
$('#tzBtn').onclick=e=>menu(e.currentTarget,TZS.map(([k,l])=>[k,l+(S.tz===k?' ✓':'')]),z=>{if(z!==S.tz){setTz(z);toast('Zeitzone: '+tzShort())}});
$('#rpB').onclick=()=>R.on?exitReplay():enterReplay();$('#nyB').onclick=nyOpenRandom;

/* ---------- Start ---------- */
renderTz();renderTop();renderLeft();renderRight();renderBottom();renderAcct();
mkMain();buildInds();
load().then(()=>startTickers());
requestAnimationFrame(frame);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.sym.src==='td'&&bars.length){/* sofort nachladen */}});
window.CRP={chart,get bars(){return bars},get draws(){return draws},PT,S};
})();
