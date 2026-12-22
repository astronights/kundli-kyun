import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Person } from '../content/sample.ts';
import { EMPTY, check, latestAdultBirth, today, type Details, type Errors } from '../form/details.ts';
import { ME } from '../form/storage.ts';
import { usePlaces } from '../places/usePlaces.ts';
import { PersonFields } from './PersonFields.tsx';

interface Props {
  title: string; button: string; adults: boolean; initial: readonly Details[] | null;
  /** One panel each. */
  roles: readonly string[];
  onDone: (form: Details[], people: Person[]) => void; onDelete: (() => void) | null;
}

export function DetailsForm({ title, button, roles, adults, initial, onDone, onDelete }: Props) {
  const [form, setForm] = useState<readonly Details[]>(initial ?? roles.map(() => EMPTY));
  const [errors, setErrors] = useState<Errors[]>(roles.map(() => ({})));
  const loaded = usePlaces();
  const failed = loaded === 'failed';
  const places = failed ? null : loaded;
  const element = useRef<HTMLFormElement>(null);

  // Pressed before the list of places arrived: carry on once it has, and the fields have looked up what was typed.
  const [waiting, setWaiting] = useState<false | 'list' | 'fields'>(false);
  useEffect(() => {
    // The fields look themselves up in this same pass, so what they found is there by the next one.
    if (waiting === 'list' && loaded !== null) setWaiting('fields');
    if (waiting === 'fields') { setWaiting(false); element.current?.requestSubmit(); }
  }, [waiting, loaded]);

  const change = (i: number, edit: Partial<Details>) => {
    setForm((f) => f.map((d, n) => (n === i ? { ...d, ...edit } : d)));
    setErrors((e) => e.map((x, n) => (n === i ? Object.fromEntries(Object.entries(x).filter(([k]) => !(k in edit) && !('timeUnknown' in edit && k === 'time') && !('place' in edit && (k === 'latitude' || k === 'longitude')))) : x)));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (loaded === null && form.some((d) => !d.listed && d.place.trim() !== '' && (d.latitude + d.longitude).trim() === '')) {
      (document.activeElement as HTMLElement | null)?.blur(); // A field being typed in does not look itself up.
      return setWaiting('list');
    }
    const checked = form.map((d, i) => check(d, roles.length > 1 ? roles[i]! : ME, undefined, adults));
    const people = checked.flatMap((r) => ('person' in r ? [r.person] : []));
    if (people.length === form.length) return onDone([...form], people);
    setErrors(checked.map((r) => ('errors' in r ? r.errors : {})));
    // Once the messages are on the page, take the person to the first one.
    requestAnimationFrame(() => element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };
  const count = errors.reduce((n, e) => n + Object.keys(e).length, 0);

  return (
    <form ref={element} className="band couple-form" onSubmit={submit} noValidate>
      <h1>{title}</h1>
      <p className="lead">Use the birth time from a birth certificate or family record if you can. A few minutes can change the ascendant.</p>
      <div className={roles.length > 1 ? 'panels' : 'panels one'}>
        {roles.map((role, i) => <PersonFields key={role} role={role} latest={adults ? latestAdultBirth(today()) : today()} details={form[i]!} errors={errors[i]!} places={places} failed={failed} onChange={(edit) => change(i, edit)} />)}
      </div>
      <p className="form-status" role="alert">{waiting ? 'Looking up the birth place…' : count > 0 && (count === 1 ? 'One thing needs fixing above.' : `${count} things need fixing above.`)}</p>
      <div className="actions">
        <button className="button gold">{button}</button>
        {onDelete && <button type="button" className="button plain" onClick={onDelete}>Delete saved details</button>}
      </div>
      <p className="privacy">Your details are saved in this browser only, so you can come back to them. You can delete them at any time. Place names are from <a href="https://www.geonames.org">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), and the search happens in your browser.</p>
    </form>
  );
}
