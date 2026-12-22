const fs=require('fs');globalThis.Astronomy=require('astronomy-engine');
for(const f of ['engine','readings'])(0,eval)(fs.readFileSync('site/'+f+'.js','utf8'));
const K=Kundli,R=Readings;for(let i=0;i<14;i++)for(let j=0;j<14;j++)if(K.YPTS[i][j]!==K.YPTS[j][i])console.log('asym',i,j);
for(let n=0;n<=31;n++)process.stdout.write(R.ord(n)+' ');console.log();
let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,N=6000,cal={full:{},moon:{}},ps=[];
for(let i=0;i<N;i++){const y=1970+Math.floor(rnd()*36),d=`${y}-${String(1+Math.floor(rnd()*12)).padStart(2,0)}-${String(1+Math.floor(rnd()*28)).padStart(2,0)}`,t=`${String(Math.floor(rnd()*24)).padStart(2,0)}:${String(Math.floor(rnd()*60)).padStart(2,0)}`;
 for(const m of ['full','moon']){const c=K.chart({name:'x',date:d,time:t,noTime:m==='moon',lat:10+rnd()*20,lon:72+rnd()*16,tz:'Asia/Kolkata'});
 R.person(c);if(m==='full'&&i<400)ps.push(c);
 for(const T of R.TEND){const q=R.score(c,T),o=cal[m][T.id]??={};o[q]=(o[q]||0)+1;T.rules.forEach(r=>{if(r[1](c)){const w=r[2](c);if(/undefined|NaN/.test(w))console.log('BAD',T.id,w);}});}}}
for(const m in cal)for(const t in cal[m])for(const k in cal[m][t])cal[m][t][k]=+(cal[m][t][k]/N).toFixed(4);
fs.writeFileSync('site/calibration.js','// Share of 6,000 random births (India, 1970-2005) at each rule score. Used for the percentiles.\nReadings.setCal('+JSON.stringify(cal)+');\n');
R.setCal(cal);const lv={};ps.forEach(c=>R.tendencies(c).forEach(t=>{(lv[t.id]??=[0,0,0])[t.level]++}));console.log(lv);
let tot=[];for(let i=0;i<399;i++){const a=K.ashtakoot(ps[i],ps[i+1]);tot.push(a.total)}console.log('mean',tot.reduce((a,b)=>a+b)/399,Math.min(...tot),Math.max(...tot),'>=18',tot.filter(x=>x>=18).length/399);
console.log(ps.map(c=>K.mangal(c).level).reduce((o,x)=>(o[x]=(o[x]||0)+1,o),{}));
