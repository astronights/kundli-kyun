import { useEffect, useState } from 'react';
import url from './places.txt?url';
import { parsePlaces, type PlaceList } from './search.ts';

let loading: Promise<PlaceList> | undefined;

/** Loads the whole list once, so searching it never tells a server what was typed. Null until ready. */
export function usePlaces(): PlaceList | 'failed' | null {
  const [places, setPlaces] = useState<PlaceList | 'failed' | null>(null);
  useEffect(() => {
    let current = true;
    loading ??= fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).then(parsePlaces);
    loading.then((p) => { if (current) setPlaces(p); }, () => { loading = undefined; if (current) setPlaces('failed'); });
    return () => { current = false; };
  }, []);
  return places;
}
