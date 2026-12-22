const fs=require('fs');globalThis.Astronomy=require('astronomy-engine');
// browser build exposes e_tilt? 
console.log('e_tilt',typeof Astronomy.e_tilt);
(0,eval)(fs.readFileSync('site/engine.js','utf8'));const K=Kundli;
for(let i=0;i<14;i++)for(let j=0;j<14;j++)if(K.YPTS[i][j]!==K.YPTS[j][i])console.log('asym',i,j);
const out=[];let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
for(let i=0;i<400;i++){const y=1950+Math.floor(R()*60),d=`${y}-${String(1+Math.floor(R()*12)).padStart(2,0)}-${String(1+Math.floor(R()*28)).padStart(2,0)}`,t=`${String(Math.floor(R()*24)).padStart(2,0)}:${String(Math.floor(R()*60)).padStart(2,0)}`;
const c=K.chart({date:d,time:t,lat:R()*70-15,lon:R()*200-100,tz:['Asia/Kolkata','America/New_York','Asia/Singapore'][i%3]});out.push({ms:c.utc.getTime(),lat:c.b.lat,lo:c.b.lon,asc:c.asc,L:c.lon,ay:c.ay});}
fs.writeFileSync('tools/charts.json',JSON.stringify(out));
