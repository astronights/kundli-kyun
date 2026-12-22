import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { exactPlace, searchPlaces, type Place, type PlaceList } from '../places/search.ts';

interface Props {
  id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined;
  places: PlaceList | null; failed: boolean; value: string;
  /** The value was chosen from the list. */
  listed: boolean;
  /** A position was typed by hand, which a guess must not replace. */
  positioned: boolean;
  onType: (typed: string) => void; onPick: (place: Place) => void; onFocus: () => void; onLeave: () => void;
}

/** A search box for birth places, following the ARIA combobox pattern. */
export function PlaceField({ places, failed, value, listed, positioned, onType, onPick, onFocus, onLeave, ...input }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const found = useMemo(() => (places && open && !listed ? searchPlaces(places, value) : []), [places, open, listed, value]);
  const showing = found.length > 0;
  const listId = `${input.id}-options`;
  useEffect(() => { document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' }); }, [listId, active]);

  const box = useRef<HTMLInputElement>(null);
  const settle = () => {
    const meant = places && !listed && !positioned ? exactPlace(places, value) : null;
    if (meant) onPick(meant);
  };
  // On a slow connection the name may be typed before the list arrives.
  useEffect(() => { if (document.activeElement !== box.current) settle(); }, [places]);

  const pick = (place: Place) => { onPick(place); setOpen(false); setActive(-1); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (showing) setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % found.length : (a <= 0 ? found.length : a) - 1));
    } else if (e.key === 'Enter' && showing) {
      e.preventDefault(); // Choose, rather than submit the form.
      pick(found[Math.max(active, 0)]!);
    } else if (e.key === 'Escape') { setOpen(false); setActive(-1); }
  };
  const leave = () => {
    setOpen(false);
    setActive(-1);
    settle();
    onLeave();
  };
  return (
    <div className="combo">
      <input {...input} ref={box} role="combobox" aria-expanded={showing} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off" spellCheck={false} placeholder="Start typing a town or city" value={value}
        onChange={(e) => { onType(e.target.value); setOpen(true); setActive(-1); }} onKeyDown={keys} onFocus={onFocus} onBlur={leave} />
      {showing && (
        <ul className="options" id={listId} role="listbox" aria-label="Places">
          {found.map((p, i) => {
            const comma = p.label.indexOf(',');
            return (
              // Keep the focus in the box while an option is pressed, so leaving it does not close the list first.
              <li key={`${p.label}${p.latitude}${p.longitude}`} id={`${listId}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)}>
                {comma < 0 ? p.label : <>{p.label.slice(0, comma)}<span>{p.label.slice(comma + 2)}</span></>}
              </li>
            );
          })}
        </ul>
      )}
      {open && !listed && !showing && !failed && value.trim().length > 2 && <p className="none" role="status">{places ? 'Nothing found. Try another spelling, or the nearest town.' : 'Loading the list of places…'}</p>}
    </div>
  );
}
