# Birth places

`src/places/places.txt` lists every town GeoNames has in South Asia, usually those with 500 people or more, and places elsewhere with at least 15,000. The browser downloads the whole list and searches it there, so what someone types is never sent anywhere.

The data is from [GeoNames](https://www.geonames.org), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The credit on the form must stay.

## Updating it

The two source files are republished on PyPI and npm:

```bash
pip download geonamescache --no-deps && unzip geonamescache-*.whl
npm pack cities.json && tar xzf cities.json-*.tgz
node tools/places/build.ts geonamescache/data/cities500.json package/admin1.json
```

## Adding or fixing a place

Don't edit `places.txt` by hand, because the next update would undo it. Use `EXTRA_NAMES` and `WRONG_POPULATION` in `tools/places/build.ts`. If a town is missing altogether, add it to GeoNames.
