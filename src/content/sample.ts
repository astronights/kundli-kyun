import type { BirthDetails } from '../engine/index.ts';

export interface Person extends BirthDetails { name: string; place: string }

/** The invented couple shown before anyone enters their own details. */
export const SAMPLE: [Person, Person] = [
  { name: 'Ananya', date: '1996-03-14', time: '07:25', place: 'Jaipur, Rajasthan, India', latitude: 26.91, longitude: 75.79, timeZone: 'Asia/Kolkata' },
  { name: 'Rohan', date: '1994-07-09', time: '21:10', place: 'Pune, Maharashtra, India', latitude: 18.52, longitude: 73.86, timeZone: 'Asia/Kolkata' },
];
