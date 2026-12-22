import type { BirthDetails } from '../../src/engine/index.ts';

/** Repeatable random numbers in [0, 1), so a failing chart can be found again. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const two = (n: number): string => String(n).padStart(2, '0');
const ZONES = ['Asia/Kolkata', 'America/New_York', 'Asia/Singapore', 'Europe/London', 'Australia/Sydney'];

export function randomBirth(rnd: () => number): BirthDetails & { time: string } {
  return {
    date: `${1950 + Math.floor(rnd() * 60)}-${two(1 + Math.floor(rnd() * 12))}-${two(1 + Math.floor(rnd() * 28))}`,
    time: `${two(Math.floor(rnd() * 24))}:${two(Math.floor(rnd() * 60))}`,
    latitude: rnd() * 130 - 65,
    longitude: rnd() * 360 - 180,
    timeZone: ZONES[Math.floor(rnd() * ZONES.length)]!,
  };
}
