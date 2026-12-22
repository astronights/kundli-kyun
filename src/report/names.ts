import type { Reading } from './reading.ts';

/** The PDF's fonts cover Latin letters and Devanagari. A name in another script would print as empty boxes. */
export const printable = (name: string): boolean => /^[\p{Script=Latin}\p{Script=Devanagari}\p{Mn}\p{Mc}\d\s.,'’()&/\-]*$/u.test(name);

const file = (name: string) => name.replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim();
export const fileName = ([a, b]: Reading['names']): string => `Kundli match - ${file(a)} and ${file(b)}.pdf`;
