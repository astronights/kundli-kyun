import { useEffect, useState } from 'react';
import type { Details } from '../form/details.ts';

interface Store<T> { load: () => { saved: T | null; draft?: [Details, Details] | null }; save: (x: T) => void; remove: () => void }

/** The form, then the results. Moving between them adds a history entry but never changes the address. */
export function useForm<T>(store: Store<T>) {
  const [first] = useState(store.load);
  const [saved, setSaved] = useState(first.saved);
  const [editing, setEditing] = useState(first.saved === null);
  useEffect(() => {
    window.history.replaceState({ editing }, '');
    const back = (e: PopStateEvent) => setEditing((e.state as { editing?: boolean } | null)?.editing ?? true);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
    // Only the first view needs recording; go() records the rest.
  }, []);
  const go = (next: boolean) => { window.history.pushState({ editing: next }, ''); setEditing(next); window.scrollTo(0, 0); };
  return {
    saved, editing, go, draft: first.draft ?? null,
    done: (x: T) => { store.save(x); setSaved(x); go(false); },
    remove: () => { store.remove(); setSaved(null); setEditing(true); window.scrollTo(0, 0); },
  };
}
