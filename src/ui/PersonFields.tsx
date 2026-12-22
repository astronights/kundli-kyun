import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { EARLIEST, timeZones, type Details, type Errors, type Field } from '../form/details.ts';
import type { Place } from '../places/search.ts';
import { Arch } from './ornaments.tsx';
import { PlaceField } from './PlaceField.tsx';

/** One person's birth details under an arch. `latest` is the last birth date allowed. */
export function PersonFields({ role, latest, details: d, errors, places, failed, onChange }: { role: string; latest: string; details: Details; errors: Errors; places: ComponentProps<typeof PlaceField>['places']; failed: boolean; onChange: (edit: Partial<Details>) => void }) {
  const id = role.toLowerCase().replaceAll(' ', '-');
  const zones = useMemo(timeZones, []);
  // Half a name should not open more fields, so wait until the person has left this one.
  const [typing, setTyping] = useState(false);
  const unlisted = !d.listed && d.place.trim() !== '' && (!typing || failed || [errors.place, errors.latitude, errors.longitude].some((e) => e !== undefined));
  // Opening them while a button is being pressed would move the button and lose the click, so wait for the release.
  const pressed = useRef(false);
  useEffect(() => {
    const down = () => { pressed.current = true; };
    const up = () => { pressed.current = false; };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointerup', up, true);
    document.addEventListener('pointercancel', up, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', up, true);
    };
  }, []);
  const leavePlace = () => {
    if (!pressed.current) return setTyping(false);
    const released = () => {
      document.removeEventListener('pointerup', released);
      document.removeEventListener('pointercancel', released);
      setTimeout(() => setTyping(false));
    };
    document.addEventListener('pointerup', released);
    document.addEventListener('pointercancel', released);
  };

  const field = (name: Field, label: string, input: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode, wide = false) => {
    const error = errors[name];
    return (
      <div className={wide ? 'field wide' : 'field'}>
        <label htmlFor={`${id}-${name}`}>{label}</label>
        {input({ id: `${id}-${name}`, 'aria-invalid': error !== undefined, 'aria-describedby': error && `${id}-${name}-error` })}
        {error && <p className="error" id={`${id}-${name}-error`}>{error}</p>}
      </div>
    );
  };
  return (
    <fieldset className="panel" aria-labelledby={`${id}-title`}>
      <Arch />
      <div className="panel-body">
        <h2 id={`${id}-title`}>{role}</h2>
        {field('name', 'Name', (p) => <input {...p} autoComplete="off" maxLength={30} value={d.name} onChange={(e) => onChange({ name: e.target.value })} />, true)}
        {field('date', 'Birth date', (p) => <input {...p} type="date" min={EARLIEST} max={latest} value={d.date} onChange={(e) => onChange({ date: e.target.value })} />)}
        {field('time', 'Birth time', (p) => <input {...p} type="time" disabled={d.timeUnknown} value={d.timeUnknown ? '' : d.time} onChange={(e) => onChange({ time: e.target.value })} />)}
        <label className="check wide"><input type="checkbox" checked={d.timeUnknown} onChange={(e) => onChange({ timeUnknown: e.target.checked })} />Birth time not known</label>
        {field('place', 'Birth place', (p) => (
          <PlaceField {...p} failed={failed} places={places} value={d.place} listed={d.listed} positioned={!d.listed && (d.latitude + d.longitude).trim() !== ''} onFocus={() => setTyping(true)} onLeave={leavePlace}
            onType={(place) => onChange({ place, listed: false, ...(d.listed ? { latitude: '', longitude: '' } : {}) })}
            onPick={(x: Place) => onChange({ place: x.label, listed: true, latitude: String(x.latitude), longitude: String(x.longitude), timeZone: x.timeZone })} />
        ), true)}
        {unlisted && (
          <>
            <p className="hint wide">{failed ? 'The list of places could not be loaded. Enter the position here, or reload the page to try again.' : 'Choose a place from the list above. If yours is missing, the nearest town is close enough, or enter the position here.'}</p>
            {field('latitude', 'Latitude', (p) => <input {...p} autoComplete="off" placeholder="26.91" value={d.latitude} onChange={(e) => onChange({ latitude: e.target.value })} />)}
            {field('longitude', 'Longitude', (p) => <input {...p} autoComplete="off" placeholder="75.79" value={d.longitude} onChange={(e) => onChange({ longitude: e.target.value })} />)}
            {field('timeZone', 'Time zone', (p) => <select {...p} value={d.timeZone} onChange={(e) => onChange({ timeZone: e.target.value })}>{zones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</select>, true)}
          </>
        )}
      </div>
    </fieldset>
  );
}
