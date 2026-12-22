import type pg from 'pg';
import type { Calibration, Rule, RuleBook, Theme } from '../../src/rules/types.ts';
import { transaction } from '../db/client.ts';

export async function readBook(db: pg.Client): Promise<RuleBook> {
  const themes = await db.query<Theme>('select id, name, high, mid, low from themes order by position');
  const rules = await db.query<Rule>('select id, theme, "when", points, because, source, status, reviewed_by as "reviewedBy" from rules order by position');
  const texts = await db.query<{ key: string; body: string }>('select key, body from texts order by position');
  return { themes: themes.rows, rules: rules.rows, texts: Object.fromEntries(texts.rows.map((t) => [t.key, t.body])) };
}

/** Same content, whatever order Postgres returns the keys of a JSON column in. */
const canonical = (x: unknown): string =>
  JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

export interface Difference { added: string[]; changed: string[]; removed: string[] }
export function difference(before: RuleBook, after: RuleBook): Difference {
  const index = (b: RuleBook) => new Map([...b.themes.map((t) => [`theme ${t.id}`, canonical(t)] as const), ...b.rules.map((r) => [r.id, canonical(r)] as const), ...Object.entries(b.texts).map(([k, v]) => [`text ${k}`, v] as const)]);
  const old = index(before);
  const now = index(after);
  return {
    added: [...now.keys()].filter((id) => !old.has(id)),
    changed: [...now.keys()].filter((id) => old.has(id) && old.get(id) !== now.get(id)),
    removed: [...old.keys()].filter((id) => !now.has(id)),
  };
}

/**
 * Makes the database match the file, in one transaction.
 * Returns applied: false, with nothing changed, if that would alter or delete existing entries and `replace` is not set.
 */
export function saveBook(db: pg.Client, book: RuleBook, calibration: Calibration, replace: boolean): Promise<Difference & { applied: boolean }> {
  return transaction(db, async () => {
    const { rows } = await db.query("select to_regclass('texts') is not null as ready");
    if (!rows[0].ready) throw new Error('The tables are missing or out of date. GitHub Actions updates them when migrations reach main.');
    await db.query('lock table themes, rules, calibration, texts in exclusive mode');
    const diff = difference(await readBook(db), book);
    if ((diff.changed.length || diff.removed.length) && !replace) return { ...diff, applied: false };
    await db.query('delete from calibration');
    await db.query('delete from texts');
    await db.query('delete from rules');
    await db.query('delete from themes');
    for (const [i, t] of book.themes.entries())
      await db.query('insert into themes (id, position, name, high, mid, low) values ($1, $2, $3, $4, $5, $6)', [t.id, i, t.name, t.high, t.mid, t.low]);
    for (const [i, r] of book.rules.entries())
      await db.query(
        'insert into rules (id, position, theme, "when", points, because, source, status, reviewed_by) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [r.id, i, r.theme, JSON.stringify(r.when), r.points, JSON.stringify(r.because), r.source && JSON.stringify(r.source), r.status, r.reviewedBy],
      );
    for (const [i, [key, body]] of Object.entries(book.texts).entries())
      await db.query('insert into texts (key, position, body) values ($1, $2, $3)', [key, i, body]);
    for (const mode of ['full', 'moon'] as const)
      for (const [theme, shares] of Object.entries(calibration[mode]))
        await db.query('insert into calibration (mode, theme, shares) values ($1, $2, $3)', [mode, theme, JSON.stringify(shares)]);
    return { ...diff, applied: true };
  });
}
