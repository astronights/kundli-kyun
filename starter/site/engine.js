// Kundli engine: birth details -> sidereal chart -> Ashtakoot score, Mangal dosha, dashas.
// Needs astronomy.js (astronomy-engine 2.1.19, MIT) loaded first as `Astronomy`.
(function (root) {
const A = root.Astronomy;
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const RASHI = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'];
const PL = ['Su','Mo','Ma','Me','Ju','Ve','Sa','Ra','Ke'];
const PNAME = {Su:'Sun',Mo:'Moon',Ma:'Mars',Me:'Mercury',Ju:'Jupiter',Ve:'Venus',Sa:'Saturn',Ra:'Rahu',Ke:'Ketu'};
const LORD = ['Ma','Ve','Me','Mo','Su','Me','Ve','Ma','Ju','Sa','Sa','Ju'];
const NAK = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const GANA = [...'DMRMDMDDRRMMDRDRDRRMMDRRMMD'];
const GNAME = {D:'Deva',M:'Manushya',R:'Rakshasa'};
const NADI = [0,1,2,2,1,0,0,1,2,2,1,0,0,1,2,2,1,0,0,1,2,2,1,0,0,1,2];
const NADIN = ['Adi','Madhya','Antya'];
const YONI = [0,1,2,3,3,4,5,2,5,6,6,7,8,9,8,9,10,10,4,11,12,11,13,0,13,7,1];
const YNAME = ['Horse','Elephant','Sheep','Serpent','Dog','Cat','Rat','Cow','Buffalo','Tiger','Deer','Monkey','Mongoose','Lion'];
const YPTS = ['42232221013321','24332222312320','23421213312031','33242111122202','22124212210211','22212402213321','22111042222212',
              '12312224303221','03312223412221','11121120141121','32220323214221','33022322212432','22301212222342','10121121111224'].map(r=>[...r].map(Number));
// friend 1, neutral 0, enemy -1; row = planet, columns Su Mo Ma Me Ju Ve Sa
const REL = {Su:[2,1,1,0,1,-1,-1],Mo:[1,2,0,1,0,0,0],Ma:[1,1,2,-1,1,0,0],Me:[1,-1,0,2,0,1,0],Ju:[1,1,1,-1,2,-1,0],Ve:[-1,-1,0,1,0,2,1],Sa:[-1,-1,-1,1,0,1,2]};
const rel = (a,b)=>REL[a][PL.indexOf(b)];
const EXALT = {Su:0,Mo:1,Ma:9,Me:5,Ju:3,Ve:11,Sa:6};
const VARNA = [2,1,0,3,2,1,0,3,2,1,0,3], VARN = ['Shudra','Vaishya','Kshatriya','Brahmin'];
const VASN = ['Chatushpada','Manava','Jalachara','Vanachara','Keeta'];
const VASP = [[2,1,1,0,1],[1,2,.5,0,1],[1,.5,2,1,1],[0,0,1,2,0],[1,1,1,0,2]];
const DASHA = [['Ke',7],['Ve',20],['Su',6],['Mo',10],['Ma',7],['Ra',18],['Ju',16],['Sa',19],['Me',17]];
const r = Math.PI/180, n360 = x=>((x%360)+360)%360, mod=(a,b)=>((a%b)+b)%b;

// Local wall-clock time in an IANA zone -> UTC Date (uses historical offsets).
function toUTC(date, time, tz) {
  const [y,m,d]=date.split('-').map(Number), [h,mi]=time.split(':').map(Number);
  const want=Date.UTC(y,m-1,d,h,mi);
  const f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
  let t=want;
  for(let i=0;i<3;i++){const p={};f.formatToParts(new Date(t)).forEach(q=>p[q.type]=+q.value);
    t+=want-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);}
  return new Date(t);
}
// Lahiri (Chitrapaksha) ayanamsa plus nutation, matched to Swiss Ephemeris.
function ayanamsa(t){const T=t.tt/36525;return 23.857092+(5028.796195*T+1.1054348*T*T)/3600+A.e_tilt(t).dpsi/3600;}
function longitudes(t){
  const o={}, B={Su:'Sun',Mo:'Moon',Ma:'Mars',Me:'Mercury',Ju:'Jupiter',Ve:'Venus',Sa:'Saturn'};
  for(const k in B) o[k]=k==='Mo'?A.EclipticGeoMoon(t).lon:A.Ecliptic(A.GeoVector(B[k],t,true)).elon;
  const T=t.tt/36525;
  o.Ra=n360(125.0445479-1934.1362891*T+.0020754*T*T+A.e_tilt(t).dpsi/3600); o.Ke=n360(o.Ra+180);
  return o;
}
function ascendant(t,lat,lon){
  const e=A.e_tilt(t).tobl*r, th=n360(A.SiderealTime(t)*15+lon)*r;
  return n360(Math.atan2(Math.cos(th),-(Math.sin(th)*Math.cos(e)+Math.tan(lat*r)*Math.sin(e)))/r);
}
const sign=l=>Math.floor(n360(l)/30), nak=l=>Math.floor(n360(l)*27/360), pada=l=>Math.floor(n360(l)*108/360)%4+1;
const d9=l=>Math.floor(n360(l)*108/360)%12;

function chart(b){ // {name,date,time,noTime,lat,lon,tz}
  const utc=toUTC(b.date,b.noTime?'12:00':b.time,b.tz), t=A.MakeTime(utc), ay=ayanamsa(t), raw=longitudes(t);
  const c={b,utc,ay,lon:{},sign:{},house:{},d9:{},fromMoon:!!b.noTime};
  for(const p of PL){c.lon[p]=n360(raw[p]-ay);c.sign[p]=sign(c.lon[p]);c.d9[p]=d9(c.lon[p]);}
  c.asc=b.noTime?null:n360(ascendant(t,b.lat,b.lon)-ay);
  c.lagna=b.noTime?c.sign.Mo:sign(c.asc); c.d9lagna=b.noTime?c.d9.Mo:d9(c.asc);
  for(const p of PL)c.house[p]=mod(c.sign[p]-c.lagna,12)+1;
  c.nak=nak(c.lon.Mo);c.pada=pada(c.lon.Mo);c.gana=GANA[c.nak];
  c.signOf=h=>(c.lagna+h-1)%12; c.lord=h=>LORD[c.signOf(h)]; c.lordIn=h=>c.house[c.lord(h)];
  c.at=h=>PL.filter(p=>c.house[p]===h);
  c.conj=(a,q)=>a!==q&&c.sign[a]===c.sign[q];
  const seen=(p,s)=>{const d=mod(s-c.sign[p],12)+1;return d===7||(p==='Ma'&&(d===4||d===8))||(p==='Ju'&&(d===5||d===9))||(p==='Sa'&&(d===3||d===10));};
  c.aspH=(p,h)=>p!=='Ra'&&p!=='Ke'&&seen(p,c.signOf(h)); c.asp=(p,q)=>p!=='Ra'&&p!=='Ke'&&seen(p,c.sign[q]);
  c.touch=(p,h)=>c.house[p]===h||c.aspH(p,h);
  c.dignity=p=>EXALT[p]===c.sign[p]?'Exalted':EXALT[p]===(c.sign[p]+6)%12?'Debilitated':LORD[c.sign[p]]===p?'Own sign':'';
  c.waning=n360(c.lon.Mo-c.lon.Su)>180;
  if(b.noTime){ // does the Moon change star or sign during that day?
    const e=['00:00','23:59'].map(h=>{const q=A.MakeTime(toUTC(b.date,h,b.tz));return n360(A.EclipticGeoMoon(q).lon-ayanamsa(q));});
    c.nakRange=e.map(nak);c.signRange=e.map(sign);
  }
  c.dashas=dashas(c);
  return c;
}
function dashas(c){
  const Y=365.25*864e5, pos=n360(c.lon.Mo)*27/360, i0=c.nak%9, out=[];
  let s=c.utc.getTime()-(pos-c.nak)*DASHA[i0][1]*Y;
  for(let i=0;i<9;i++){const [p,y]=DASHA[(i0+i)%9], m={p,start:s,end:s+y*Y,sub:[]};let q=s;
    for(let j=0;j<9;j++){const [sp,sy]=DASHA[(i0+i+j)%9],len=y*sy/120*Y;m.sub.push({p:sp,start:q,end:q+len});q+=len;}
    out.push(m);s=m.end;}
  return out;
}
function dashaAt(c,when){const m=c.dashas.find(d=>when>=d.start&&when<d.end);return m&&{maha:m,antar:m.sub.find(d=>when>=d.start&&when<d.end)||m.sub[8]};}

function vashya(c){const s=c.sign.Mo,d=n360(c.lon.Mo)%30;
  return s===8?(d<15?1:0):s===9?(d<15?0:2):[0,0,1,2,3,1,1,4,0,0,1,2][s];}
function ashtakoot(g,b){ // g = bride, b = groom
  const gs=g.sign.Mo,bs=b.sign.Mo,gl=LORD[gs],bl=LORD[bs],K=[];
  const add=(id,max,pts,a,z)=>K.push({id,max,pts,a,z});
  add('Varna',1,VARNA[bs]>=VARNA[gs]?1:0,VARN[VARNA[gs]],VARN[VARNA[bs]]);
  add('Vashya',2,VASP[vashya(g)][vashya(b)],VASN[vashya(g)],VASN[vashya(b)]);
  const ta=mod(b.nak-g.nak,27)%9+1, tb=mod(g.nak-b.nak,27)%9+1, ok=x=>[3,5,7].includes(x)?0:1.5;
  add('Tara',3,ok(ta)+ok(tb),NAK[g.nak],NAK[b.nak]);
  add('Yoni',4,YPTS[YONI[g.nak]][YONI[b.nak]],YNAME[YONI[g.nak]],YNAME[YONI[b.nak]]);
  const x=rel(gl,bl),y=rel(bl,gl),lo=Math.min(x,y),hi=Math.max(x,y);
  add('Graha Maitri',5,gl===bl||lo===1?5:lo===0&&hi===1?4:lo===0?3:hi===1?1:hi===0?.5:0,PNAME[gl],PNAME[bl]);
  const GP={D:{D:6,M:5,R:1},M:{D:6,M:6,R:0},R:{D:1,M:0,R:6}}; // [bride][groom]
  add('Gana',6,GP[g.gana][b.gana],GNAME[g.gana],GNAME[b.gana]);
  const d=mod(bs-gs,12)+1, bad=[2,12,5,9,6,8].includes(d);
  add('Bhakoot',7,bad?0:7,SIGNS[gs],SIGNS[bs]);
  const same=NADI[g.nak]===NADI[b.nak];
  add('Nadi',8,same?0:8,NADIN[NADI[g.nak]],NADIN[NADI[b.nak]]);
  const dosha=[];
  if(bad){const c=[];if(gl===bl)c.push(`both Moon signs are ruled by ${PNAME[gl]}`);else if(x===1&&y===1)c.push(`the Moon-sign rulers, ${PNAME[gl]} and ${PNAME[bl]}, are mutual friends`);
    dosha.push({id:'Bhakoot dosha',why:`Moon signs fall ${[2,12].includes(d)?'2nd and 12th':[5,9].includes(d)?'5th and 9th':'6th and 8th'} from each other`,cancel:c});}
  if(same){const c=[];if(g.nak===b.nak&&g.pada!==b.pada)c.push('same birth star, but different quarters of it');
    if(gs===bs&&g.nak!==b.nak)c.push('same Moon sign, but different birth stars');if(g.nak===b.nak&&gs!==bs)c.push('same birth star, but different Moon signs');
    dosha.push({id:'Nadi dosha',why:`both have ${NADIN[NADI[g.nak]]} nadi`,cancel:c});}
  return {K,total:K.reduce((s,k)=>s+k.pts,0),dosha,dist:d};
}
function mangal(c){
  const H=[1,2,4,7,8,12],from=[];
  const chk=(n,s)=>{const h=mod(c.sign.Ma-s,12)+1;if(H.includes(h))from.push({n,h});};
  if(!c.fromMoon)chk('ascendant',c.lagna);chk('Moon',c.sign.Mo);chk('Venus',c.sign.Ve);
  const cancel=[];
  if(from.length){const d=c.dignity('Ma');
    if(d==='Own sign'||d==='Exalted')cancel.push(`Mars is ${d==='Exalted'?'exalted':'in its own sign'} (${SIGNS[c.sign.Ma]})`);
    if(c.conj('Ju','Ma')||c.asp('Ju','Ma'))cancel.push(`Jupiter ${c.conj('Ju','Ma')?'sits with':'aspects'} Mars`);
    if([8,11].includes(c.sign.Ma))cancel.push('Mars is in a sign of Jupiter');
    if(!c.fromMoon&&[3,4].includes(c.lagna))cancel.push(`${SIGNS[c.lagna]} ascendant, for which Mars is a benefic`);}
  const main=c.fromMoon?from.some(f=>f.n==='Moon'):from.some(f=>f.n==='ascendant');
  return {from,cancel,main,level:!from.length?'None':cancel.length?'Cancelled':main?'Present':'Mild'};
}
root.Kundli={SIGNS,RASHI,PL,PNAME,LORD,NAK,GNAME,YNAME,YPTS,YONI,rel,chart,ashtakoot,mangal,dashaAt,toUTC,sign,nak,pada,mod};
})(typeof window!=='undefined'?window:globalThis);
