import { useEffect, useState } from 'react';

const editingIn = (state: unknown): boolean => !(state as { results?: boolean } | null)?.results;

/**
 * The form, then the results. Both live only in this page: reloading or leaving it starts again with an empty form.
 * Moving between them adds a history entry but never changes the address.
 */
export function useForm<T>() {
  const [entered, setEntered] = useState<T | null>(null);
  const [editing, setEditing] = useState(true);
  useEffect(() => {
    const back = (e: PopStateEvent) => setEditing(editingIn(e.state));
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const go = (edit: boolean) => { window.history.pushState({ results: !edit }, ''); setEditing(edit); window.scrollTo(0, 0); };
  return { entered, editing, edit: () => go(true), done: (x: T) => { setEntered(x); go(false); } };
}
