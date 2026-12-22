import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CITY_NAMES, findCity } from '../content/cities.ts';
import { EARLIEST, EMPTY, check, latestAdultBirth, timeZones, today, type Details, type Errors, type Field } from '../form/details.ts';
import { toCouple, type Couple } from '../form/storage.ts';
import { Arch } from './ornaments.tsx';

const ROLES = ['Bride', 'Groom'] as const;

export function CoupleForm({ initial, onDone, onDelete }: { initial: [Details, Details] | null; onDone: (c: Couple) => void; onDelete: (() => void) | null }) {
  const [form, setForm] = useState<[Details, Details]>(initial ?? [EMPTY, EMPTY]);
  const [errors, setErrors] = useState<[Errors, Errors]>([{}, {}]);
  const element = useRef<HTMLFormElement>(null);

  const change = (i: 0 | 1, edit: Partial<Details>) => {
    setForm((f) => f.map((d, n) => (n === i ? { ...d, ...edit } : d)) as [Details, Details]);
    setErrors((e) => e.map((x, n) => (n === i ? Object.fromEntries(Object.entries(x).filter(([k]) => !(k in edit) && !('timeUnknown' in edit && k === 'time') && !('place' in edit && (k === 'latitude' || k === 'longitude')))) : x)) as [Errors, Errors]);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const couple = toCouple(form);
    if (couple) return onDone(couple);
    const found = form.map((d, i) => { const r = check(d, ROLES[i]!); return 'errors' in r ? r.errors : {}; }) as [Errors, Errors];
    setErrors(found);
    // Once the messages are on the page, take the person to the first one.
    requestAnimationFrame(() => element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };
  const count = errors.reduce((n, e) => n + Object.keys(e).length, 0);

  return (
    <form ref={element} className="band couple-form" onSubmit={submit} noValidate>
      <h1>Two kundlis, one match</h1>
      <p className="lead">Use the birth time from a birth certificate or family record if you can. A few minutes can change the ascendant.</p>
      <div className="panels">
        {ROLES.map((role, i) => <PersonFields key={role} role={role} details={form[i]!} errors={errors[i]!} onChange={(edit) => change(i as 0 | 1, edit)} />)}
      </div>
      <datalist id="cities">{CITY_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
      <p className="form-status" role="alert">{count > 0 && (count === 1 ? 'One thing needs fixing above.' : `${count} things need fixing above.`)}</p>
      <div className="actions">
        <button className="button gold">Match kundlis</button>
        {onDelete && <button type="button" className="button plain" onClick={onDelete}>Delete saved details</button>}
      </div>
      <p className="privacy">Your details are saved in this browser only, so you can come back to them. You can delete them at any time.</p>
    </form>
  );
}

function PersonFields({ role, details: d, errors, onChange }: { role: (typeof ROLES)[number]; details: Details; errors: Errors; onChange: (edit: Partial<Details>) => void }) {
  const id = role.toLowerCase();
  const zones = useMemo(timeZones, []);
  // Half a city name should not open more fields, so wait until no listed city fits or the person has left the field.
  const [typing, setTyping] = useState(false);
  const typed = d.place.trim().toLowerCase();
  const couldBeListed = typing && CITY_NAMES.some((n) => n.toLowerCase().startsWith(typed));
  const unlisted = typed !== '' && !findCity(typed) && (!couldBeListed || errors.latitude !== undefined || errors.longitude !== undefined);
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
  const now = today();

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
        {field('date', 'Birth date', (p) => <input {...p} type="date" min={EARLIEST} max={latestAdultBirth(now)} value={d.date} onChange={(e) => onChange({ date: e.target.value })} />)}
        {field('time', 'Birth time', (p) => <input {...p} type="time" disabled={d.timeUnknown} value={d.timeUnknown ? '' : d.time} onChange={(e) => onChange({ time: e.target.value })} />)}
        <label className="check wide"><input type="checkbox" checked={d.timeUnknown} onChange={(e) => onChange({ timeUnknown: e.target.checked })} />Birth time not known</label>
        {field('place', 'Birth place', (p) => (
          <input {...p} list="cities" autoComplete="off" placeholder="Start typing a city" value={d.place}
            onFocus={() => setTyping(true)} onBlur={leavePlace} onChange={(e) => onChange({ place: e.target.value })} />
        ), true)}
        {unlisted && (
          <>
            <p className="hint wide">This place is not in the list. Pick the nearest listed city, or enter its position.</p>
            {field('latitude', 'Latitude', (p) => <input {...p} autoComplete="off" placeholder="26.91" value={d.latitude} onChange={(e) => onChange({ latitude: e.target.value })} />)}
            {field('longitude', 'Longitude', (p) => <input {...p} autoComplete="off" placeholder="75.79" value={d.longitude} onChange={(e) => onChange({ longitude: e.target.value })} />)}
            {field('timeZone', 'Time zone', (p) => <select {...p} value={d.timeZone} onChange={(e) => onChange({ timeZone: e.target.value })}>{zones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</select>, true)}
          </>
        )}
      </div>
    </fieldset>
  );
}
