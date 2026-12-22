import { useCallback, useEffect, useState } from 'react';
import type { RulesResponse } from '../rules/types.ts';

type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: RulesResponse };

/** Fetches the rules. Nothing about the person is sent. */
export function useRules(): State & { retry: () => void } {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/rules', { signal: abort.signal })
      .then((r) => (r.ok ? (r.json() as Promise<RulesResponse>) : Promise.reject(new Error(String(r.status)))))
      .then((data) => setState({ status: 'ready', data }))
      .catch(() => { if (!abort.signal.aborted) setState({ status: 'failed' }); });
    return () => abort.abort();
  }, [attempt]);
  const retry = useCallback(() => { setState({ status: 'loading' }); setAttempt((n) => n + 1); }, []);
  return { ...state, retry };
}
