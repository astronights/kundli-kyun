import type { Dignity, Gana, Planet, SIGNS } from '../engine/index.ts';

export type SignName = (typeof SIGNS)[number];
export type SignType = 'movable' | 'fixed' | 'dual' | 'fire' | 'earth' | 'air' | 'water';
/** Either named planets, meaning any one of them, or whichever planet rules a house. */
export type Subject = { planet: Planet[] } | { lordOf: number };
export type Target = Planet | { lordOf: number };

/** What must be true of the subject. Lists mean "any of these". */
export type Test =
  | { inHouse: number[] }
  | { inSign: SignName[] }
  | { inSignType: SignType }
  | { dignity: Dignity[] }
  | { conjunct: Target[] }
  | { aspects: Target[] }
  | { aspectsHouse: number[] }
  /** Sits in the house or aspects it. */
  | { influencesHouse: number[] };

/** See rule.schema.json for the same thing as validation rules. */
export type Condition =
  | (Subject & Test)
  /** The sign on a house. House 1 is the ascendant, or the Moon sign when the birth time is not known. */
  | ({ signOnHouse: number } & ({ inSign: SignName[] } | { inSignType: SignType }))
  | { gana: Gana[] }
  | { moonPhase: 'waxing' | 'waning' }
  | { birthTimeKnown: boolean }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };

export type Source = { text: string; chapter: string } | { url: string };

export interface Rule {
  id: string;
  theme: string;
  when: Condition;
  /** Negative points are a steadying factor. */
  points: number;
  /** One text, or several with the first true `when` winning. Placeholders: {planet} {planets} {house} {sign} {other}. */
  because: string | { when: Condition; text: string }[];
  source: Source | null;
  status: 'unverified' | 'sourced' | 'reviewed';
  reviewedBy: string | null;
}

export interface Theme { id: string; name: string; high: string; mid: string; low: string }
/** Texts that are not tied to one rule, by key: see texts.ts. */
export type Texts = Record<string, string>;
export interface RuleBook { themes: Theme[]; rules: Rule[]; texts: Texts }

/** Share of random births at each score, per theme. Kept apart by whether the birth time is known. */
export type Distribution = Record<string, number>;
export type Calibration = Record<'full' | 'moon', Record<string, Distribution>>;
/** What /api/rules returns. */
export interface RulesResponse extends RuleBook { calibration: Calibration }
