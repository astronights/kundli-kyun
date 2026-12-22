{
const $=i=>document.getElementById(i), K=Kundli, R=Readings;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s[0].toUpperCase()+s.slice(1), num=x=>x%1?x.toFixed(1):x;
const SAMPLE={g:{name:'Ananya',date:'1996-03-14',time:'07:25',noTime:false,city:'Jaipur'},b:{name:'Rohan',date:'1994-07-09',time:'21:10',noTime:false,city:'Pune'}};
const F=['name','date','time','noTime','city','lat','lon','tz'];
let S={form:SAMPLE,sample:true,open:false,who:0,style:'North Indian',div:'Birth chart'}, res=null;
const zones=(()=>{try{const z=Intl.supportedValuesOf('timeZone');return z.includes('Asia/Kolkata')?z:['Asia/Kolkata',...z.filter(x=>x!=='Asia/Calcutta')];}catch{return [...new Set(CITIES.map(c=>c.tz))];}})();
const city=n=>CITIES.find(c=>c.n.toLowerCase()===String(n||'').trim().toLowerCase());

$('cities').innerHTML=CITIES.map(c=>`<option value="${esc(c.n)}">`).join('');
$('fields').innerHTML=[['g','Bride'],['b','Groom']].map(([k,t])=>`<fieldset><legend>${t}</legend>
<label class="w">Name<input id="${k}-name" autocomplete="off" maxlength="30"></label>
<label>Birth date<input id="${k}-date" type="date" min="1900-01-01"></label><label>Birth time<input id="${k}-time" type="time"></label>
<label class="w chk"><input id="${k}-noTime" type="checkbox">Birth time not known</label>
<label class="w">Birth place<input id="${k}-city" list="cities" autocomplete="off" placeholder="Start typing a city"></label>
<div class="own" id="${k}-own" hidden><small class="w" style="grid-column:1/-1">Not in the city list. Pick the nearest listed city, or enter coordinates.</small><label>Latitude<input id="${k}-lat" inputmode="text" placeholder="26.91"></label><label>Longitude<input id="${k}-lon" inputmode="text" placeholder="75.79"></label><label class="w">Time zone<select id="${k}-tz">${zones.map(z=>`<option>${z}</option>`).join('')}</select></label></div></fieldset>`).join('');

const read=k=>Object.fromEntries(F.map(f=>{const e=$(k+'-'+f);return [f,f==='noTime'?e.checked:e.value];}));
const fill=(k,v)=>F.forEach(f=>{const e=$(k+'-'+f);if(f==='noTime')e.checked=!!v[f];else e.value=v[f]??(f==='tz'?'Asia/Kolkata':'');});
const sync=()=>['g','b'].forEach(k=>{const v=$(k+'-city').value.trim();$(k+'-own').hidden=!v||!!city(v)||CITIES.some(c=>c.n.toLowerCase().startsWith(v.toLowerCase())&&document.activeElement===$(k+'-city'));$(k+'-time').disabled=$(k+'-noTime').checked;});
const save=()=>{try{localStorage.setItem('kundli-v1',JSON.stringify(S));}catch{}};
function birth(v,who){
  const c=city(v.city);let o=c&&{lat:c.lat,lon:c.lon,tz:c.tz};
  if(!v.date)throw Error(`Add the ${who}’s birth date.`);
  if(v.date<'1900-01-01'||new Date(v.date+'T00:00')>new Date())throw Error(`Check the ${who}’s birth date.`);
  if(!v.noTime&&!v.time)throw Error(`Add the ${who}’s birth time, or tick “Birth time not known”.`);
  if(!v.city)throw Error(`Add the ${who}’s birth place.`);
  if(!o){const la=parseFloat(v.lat),lo=parseFloat(v.lon);if(!(Math.abs(la)<=66)||!(Math.abs(lo)<=180))throw Error(`Choose a listed city for the ${who}, or enter its latitude (up to 66) and longitude.`);o={lat:la,lon:lo,tz:v.tz};}
  return {name:v.name.trim()||cap(who),date:v.date,time:v.time,noTime:v.noTime,...o};
}
function compute(){
  const g=K.chart(birth(S.form.g,'bride')),b=K.chart(birth(S.form.b,'groom'));
  res={c:[g,b],m:K.ashtakoot(g,b),mg:[K.mangal(g),K.mangal(b)],t:[R.tendencies(g),R.tendencies(b)]};
}
function flower(m){
  let a=-90,h='';const rad=Math.PI/180,gap=3.2,step=(360-8*gap)/36;
  m.K.forEach(k=>{for(let i=0;i<k.max;i++){const f=Math.max(0,Math.min(1,k.pts-i)),r=i%2?186:176;
    const petal=(fill,o)=>`<path transform="rotate(${(a+step/2).toFixed(1)})" d="M74 0C100 ${-4} 130 -17 ${r-14} -13Q${r+4} -8 ${r} 0Q${r+4} 8 ${r-14} 13C130 17 100 4 74 0Z" fill="${fill}" opacity="${o}"/>`;
    h+=petal('var(--deep)',1)+(f?petal('var(--gold)',f<1?.55:1):'');a+=step;}a+=gap;});
  for(let i=0;i<18;i++)h+=`<ellipse transform="rotate(${i*20})" cx="70" rx="16" ry="11" fill="${i%2?'#f08a00':'#ff9f0a'}"/>`;
  h+=`<circle r="66" fill="#fff"/><text y="14" text-anchor="middle" style="font:400 56px 'Rozha One',serif;fill:#c30f5b">${num(m.total)}</text><text y="38" text-anchor="middle" style="font:500 17px Mukta,sans-serif;fill:#3a0720">out of 36</text>`;
  $('flower').innerHTML=h;$('flower').setAttribute('aria-label',`Marigold with 36 petals, ${num(m.total)} filled`);
}
function kundli(c){
  const nav=S.div!=='Birth chart',sg=nav?c.d9:c.sign,lg=nav?c.d9lagna:c.lagna,by=s=>K.PL.filter(p=>sg[p]===s);
  const txt=(x,y,ps,per)=>{const rows=[];for(let i=0;i<ps.length;i+=per)rows.push(ps.slice(i,i+per).join(' '));return rows.map((r,i)=>`<text x="${x}" y="${y+(i-(rows.length-1)/2)*16+5}">${r}</text>`).join('');};
  let h='';
  if(S.style==='North Indian'){
    const p=[[150,72],[75,27],[27,75],[75,147],[27,225],[75,273],[150,222],[225,273],[273,225],[225,147],[273,75],[225,27]],n=[[150,122],[75,62],[60,79],[122,154],[60,229],[75,247],[150,187],[225,247],[240,229],[178,154],[240,79],[225,62]];
    h='<rect x="2" y="2" width="296" height="296"/><path d="M2 2L298 298M298 2L2 298M150 2L298 150L150 298L2 150Z" style="fill:none"/>';
    for(let i=0;i<12;i++){const s=(lg+i)%12;h+=`<text class="n" x="${n[i][0]}" y="${n[i][1]}">${s+1}</text>`+txt(p[i][0],p[i][1],by(s),[0,3,6,9].includes(i)?4:[1,5,7,11].includes(i)?4:2);}
  }else{
    const g=[[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]];
    g.forEach(([x,y],s)=>{h+=`<rect x="${2+x*74}" y="${2+y*74}" width="74" height="74"/><text class="n" x="${39+x*74}" y="${16+y*74}">${K.SIGNS[s].slice(0,3)}${s===lg?(c.fromMoon?' · Moon':' · Asc'):''}</text>`+txt(39+x*74,44+y*74,by(s),3);});
  }
  return `<svg class="k" viewBox="0 0 300 300" role="img" aria-label="${esc(c.b.name)} ${S.div}">${h}</svg>`;
}
const seg=(id,opts,cur,fn)=>{$(id).innerHTML=opts.map((o,i)=>`<button type="button" aria-pressed="${cur===i}">${esc(o)}</button>`).join('');[...$(id).children].forEach((b,i)=>b.onclick=()=>{fn(i);save();});};
const my=t=>new Date(t).toLocaleDateString('en',{month:'short',year:'numeric'});

function drawPerson(){
  const i=S.who,c=res.c[i];
  seg('who',res.c.map(x=>x.b.name),i,n=>{S.who=n;drawPerson();$('who').children[n].focus();});
  $('traits').innerHTML=res.t[i].map(t=>`<div class="trait"><h3>${t.name}<span>${['Light','Moderate','Strong'][t.level]}</span></h3><div class="bar"><i style="width:${t.pct}%"></i></div><p>${t.text}</p><details><summary>Why</summary><ul class="why">${t.hits.length?t.hits.map(h=>`<li>${esc(cap(h.why))} (${h.w>0?'adds':'reduces'})</li>`).join(''):'<li>None of the rules for this theme are present.</li>'}</ul></details></div>`).join('');
  $('topics').innerHTML=R.person(c).map(t=>`<div class="topic"><h3>${t.h}</h3><div>${t.items.map(([x,w])=>`<p>${x}<small>${esc(w)}</small></p>`).join('')}</div></div>`).join('');
}
function drawCharts(){
  seg('style',['North Indian','South Indian'],S.style==='North Indian'?0:1,n=>{S.style=['North Indian','South Indian'][n];drawCharts();$('style').children[n].focus();});
  seg('div',['Birth chart','Navamsa'],S.div==='Birth chart'?0:1,n=>{S.div=['Birth chart','Navamsa'][n];drawCharts();$('div').children[n].focus();});
  const dg=l=>{const x=l%30;return `${Math.floor(x)}° ${String(Math.floor(x%1*60)).padStart(2,'0')}′`;};
  $('kund').innerHTML=res.c.map(c=>`<div><h3>${esc(c.b.name)}</h3><p>${c.fromMoon?'Ascendant unknown':`${K.SIGNS[c.lagna]} ascendant`}, Moon in ${K.SIGNS[c.sign.Mo]} (${K.RASHI[c.sign.Mo]}), ${K.NAK[c.nak]} quarter ${c.pada}</p>${kundli(c)}<details><summary>Planet positions</summary><table><thead><tr><th>Planet</th><th>Position</th><th>Star</th><th>House</th></tr></thead><tbody>${c.asc==null?'':`<tr><td>Ascendant</td><td>${K.SIGNS[c.lagna]} ${dg(c.asc)}</td><td>${K.NAK[K.nak(c.asc)]}</td><td>1</td></tr>`}${K.PL.map(p=>`<tr><td>${K.PNAME[p]}</td><td>${K.SIGNS[c.sign[p]]} ${dg(c.lon[p])}${c.dignity(p)?`<br><small>${c.dignity(p)}</small>`:''}</td><td>${K.NAK[K.nak(c.lon[p])]}</td><td>${c.house[p]}</td></tr>`).join('')}</tbody></table></details></div>`).join('');
}
function draw(){
  const {c:[g,b],m,mg}=res,n=[g.b.name,b.b.name],t=m.total;
  $('names').textContent=n[0]+' and '+n[1];$('sample').hidden=!S.sample;
  $('verdict').textContent=t>=33?'An exceptionally high traditional score.':t>=25?'A strong match by the traditional score.':t>=18?'Above 18, the usual minimum for a match.':'Below 18, the usual minimum. Look at where the points were lost.';
  flower(m);
  $('koots').innerHTML=m.K.map(k=>`<li><strong>${R.KOOTA[k.id][0]} (${k.id})</strong><b>${num(k.pts)} of ${k.max}</b><span>${k.a} and ${k.z}. ${R.KOOTA[k.id][1]}</span></li>`).join('');
  $('note').innerHTML=res.c.filter(c=>c.fromMoon).map(c=>{const nk=[...new Set(c.nakRange)],sg=[...new Set(c.signRange)];return `<p><strong>${esc(c.b.name)}: birth time not known.</strong> Houses are counted from the Moon.${nk.length>1?` The birth star changed that day (${nk.map(i=>K.NAK[i]).join(' to ')}), so the score may change with the real time.`:' The birth star stayed the same all day, so the score is reliable.'}${sg.length>1?' The Moon sign changed too.':''}</p>`;}).join('');
  const P=(c,x)=>`<p><strong>${esc(c.b.name)}: ${x.level==='None'?'not Manglik':x.level==='Cancelled'?'Manglik, with cancellation':x.level==='Mild'?'mild (not from the main reference)':'Manglik'}.</strong> ${x.from.length?'Mars is '+x.from.map(f=>`${R.ord(f.h)} from the ${f.n}`).join(', ')+'.':''} ${x.cancel.length?'Reduced because '+x.cancel.join(', and ')+'.':''}</p>`;
  const active=mg.map(x=>x.level==='Present'),both=mg.every(x=>x.main);
  const D=id=>{const d=m.dosha.find(x=>x.id===id);return `<div><h3>${id}</h3><p class="state">${!d?'Clear':d.cancel.length?'Present, cancelled':'Present'}</p><p>${d?cap(d.why)+'. '+(d.cancel.length?'Cancelled because '+d.cancel.join(', and ')+'.':'No standard exception applies.'):id[0]==='N'?'The two nadis are different.':'The Moon signs sit at a favourable distance.'}</p></div>`;};
  $('dosha').innerHTML=`<div><h3>Mangal dosha</h3><p class="state">${both?'Balanced, both have it':active[0]||active[1]?'One-sided':mg.every(x=>x.level==='None')?'Clear':'Minor or cancelled'}</p>${P(g,mg[0])}${P(b,mg[1])}</div>`+D('Nadi dosha')+D('Bhakoot dosha');
  drawPerson();
  $('pairs').innerHTML=R.couple(g,b,...res.t).sort((x,y)=>y.gap-x.gap).map(x=>`<div class="pair"><div><h3>${x.name}</h3><div class="duo"><span>${esc(n[0])}</span><div class="bar"><i style="width:${x.a}%"></i></div><span>${esc(n[1])}</span><div class="bar"><i style="width:${x.b}%"></i></div></div></div><div><p>${esc(x.text)}</p><p class="ask">${x.ask}</p></div></div>`).join('');
  const now=Date.now(),end=now+25*365.25*864e5;
  $('tl').innerHTML=res.c.map(c=>{const q=K.dashaAt(c,now);if(!q)return `<div class="tl"><h3>${esc(c.b.name)}</h3><p>Past the 120-year cycle.</p></div>`;
    const nx=c.dashas[c.dashas.indexOf(q.maha)+1];
    return `<div class="tl"><h3>${esc(c.b.name)}</h3><div class="row">${c.dashas.filter(d=>d.end>now&&d.start<end).map(d=>{const w=(Math.min(d.end,end)-Math.max(d.start,now))/(end-now)*100;return `<div class="${d===q.maha?'now':''}" style="width:${w}%" title="${K.PNAME[d.p]}">${w>14?`<strong>${K.PNAME[d.p]}</strong><br>${d.end>end?'from '+new Date(d.start).getFullYear():'to '+new Date(d.end).getFullYear()}`:''}</div>`;}).join('')}</div><p style="margin-top:10px">Now in ${K.PNAME[q.maha.p]}, a period of ${R.DTH[q.maha.p]}. Within it, ${K.PNAME[q.antar.p]} runs until ${my(q.antar.end)}, bringing in ${R.DTH[q.antar.p]}.${nx?` ${K.PNAME[nx.p]} starts ${my(nx.start)}: ${R.DTH[nx.p]}.`:''}</p></div>`;}).join('');
  drawCharts();
}
const toggle=o=>{S.open=o;$('panel').hidden=!o;$('edit').setAttribute('aria-expanded',o);$('edit').textContent=o?'Close':S.sample?'Enter birth details':'Edit birth details';};
$('edit').onclick=()=>{toggle(!S.open);if(S.open){$('panel').scrollIntoView({block:'start'});if(S.sample&&!S.draft){['g','b'].forEach(k=>fill(k,{}));sync();}}};
$('panel').addEventListener('input',()=>{S.draft={g:read('g'),b:read('b')};sync();save();});
$('panel').addEventListener('focusout',()=>setTimeout(sync));
$('panel').addEventListener('submit',e=>{e.preventDefault();const old=S.form;
  try{S.form={g:read('g'),b:read('b')};compute();S.sample=false;S.draft=null;$('err').textContent='';toggle(false);draw();save();scrollTo(0,0);}
  catch(x){S.form=old;$('err').textContent=x.message;}});
const start=d=>{let s=d&&d.form?d:null;try{s=s||JSON.parse(localStorage.getItem('kundli-v1'));}catch{}
  if(s&&s.form)S={...S,...s};
  try{compute();}catch{S.form=SAMPLE;S.sample=true;compute();}
  const f=S.draft||(S.sample?{g:{},b:{}}:S.form);fill('g',f.g);fill('b',f.b);sync();toggle(S.open);draw();};
const hot=window.claude?.hot;hot?.snapshot?.(()=>S);hot?.ready?hot.ready(start):start();
}
