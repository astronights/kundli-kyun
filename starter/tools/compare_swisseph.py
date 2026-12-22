import json,swisseph as s
s.set_sid_mode(s.SIDM_LAHIRI)
P=dict(Su=0,Mo=1,Ma=4,Me=2,Ju=5,Ve=3,Sa=6,Ra=10);w={};b=0
for o in json.load(open('tools/charts.json')):
  jd=o['ms']/864e5+2440587.5
  f=s.FLG_SIDEREAL|s.FLG_MOSEPH
  for k,p in P.items():
    d=(o['L'][k]-s.calc_ut(jd,p,f)[0][0]+180)%360-180; w.setdefault(k,[]).append(d)
  a=s.houses_ex(jd,o['lat'],o['lo'],b'W',s.FLG_SIDEREAL)[1][0]
  w.setdefault('asc',[]).append((o['asc']-a+180)%360-180)
for k,v in w.items(): print(k,'max',round(max(map(abs,v))*3600,1),'arcsec mean',round(sum(v)/len(v)*3600,1))
