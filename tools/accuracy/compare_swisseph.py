"""Compares charts.json with Swiss Ephemeris. Exits with an error if a limit is broken.

Development only. pyswisseph is AGPL or commercial, so it must never be bundled,
shipped or added to package.json. Install it yourself: pip install pyswisseph
"""
import json
import pathlib
import sys

import swisseph as swe

PLANET_LIMIT, ASCENDANT_LIMIT = 30, 5  # arcseconds
BODIES = dict(Su=swe.SUN, Mo=swe.MOON, Ma=swe.MARS, Me=swe.MERCURY, Ju=swe.JUPITER, Ve=swe.VENUS, Sa=swe.SATURN, Ra=swe.MEAN_NODE)

swe.set_sid_mode(swe.SIDM_LAHIRI)
charts = json.loads(pathlib.Path(__file__).with_name('charts.json').read_text())
errors = {}


def record(name, ours, theirs):
    errors.setdefault(name, []).append(((ours - theirs + 180) % 360 - 180) * 3600)


for c in charts:
    day = c['ms'] / 864e5 + 2440587.5
    for name, body in BODIES.items():
        record(name, c['planets'][name], swe.calc_ut(day, body, swe.FLG_SIDEREAL | swe.FLG_MOSEPH)[0][0])
    record('Ke', c['planets']['Ke'], swe.calc_ut(day, swe.MEAN_NODE, swe.FLG_SIDEREAL | swe.FLG_MOSEPH)[0][0] + 180)
    record('Asc', c['ascendant'], swe.houses_ex(day, c['latitude'], c['longitude'], b'W', swe.FLG_SIDEREAL)[1][0])

failed = False
print(f'{len(charts)} charts, difference in arcseconds')
for name, e in errors.items():
    worst, limit = max(map(abs, e)), ASCENDANT_LIMIT if name == 'Asc' else PLANET_LIMIT
    failed |= worst > limit
    print(f'{name:4} max {worst:5.1f}  mean {sum(e) / len(e):5.1f}  limit {limit:2}  {"ok" if worst <= limit else "TOO FAR"}')
sys.exit(failed)
