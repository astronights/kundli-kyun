import { EMPTY, type Details } from './details.ts';

const DRAFT = 'kundli-kyun:draft';
/** Earlier versions kept birth details in the browser. Nothing does now, so whatever they left is removed. */
const OLD = ['kundli-kyun:couple:1', 'kundli-kyun:couple:2', 'kundli-kyun:one:1'];
export function forgetOldDetails(): void {
  try { for (const key of OLD) localStorage.removeItem(key); } catch { /* storage is off, so nothing was kept */ }
}

/** "Match with someone" is a new page, so one person's details are handed to it here. They are removed as soon as it opens. */
export function leaveDraft(form: Details): void {
  try { sessionStorage.setItem(DRAFT, JSON.stringify(form)); } catch { /* the form opens empty */ }
}

/** Fills one side of the couple form at /match?as=bride or /match?as=groom, and tidies the address. */
export function takeDraft(): [Details, Details] | null {
  const as = new URLSearchParams(window.location.search).get('as');
  if (as !== null) window.history.replaceState(null, '', window.location.pathname);
  try {
    const left = sessionStorage.getItem(DRAFT);
    sessionStorage.removeItem(DRAFT);
    if (as === null || left === null) return null;
    const me = { ...EMPTY, ...(JSON.parse(left) as Details) };
    return as === 'groom' ? [EMPTY, me] : [me, EMPTY];
  } catch { return null; }
}
