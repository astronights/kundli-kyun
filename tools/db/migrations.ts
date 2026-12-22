import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import type pg from 'pg';
import { transaction } from './client.ts';

export interface Migration { name: string; sql: string }

export function readMigrations(folder = new URL('../../migrations/', import.meta.url)): Migration[] {
  const names = readdirSync(folder).filter((n) => n.endsWith('.sql')).sort();
  names.forEach((name, i) => {
    const expected = String(i + 1).padStart(4, '0');
    if (!new RegExp(`^${expected}_[a-z0-9_]+\\.sql$`).test(name)) throw new Error(`Expected migration ${expected}_<name>.sql but found ${name}`);
  });
  return names.map((name) => ({ name, sql: readFileSync(new URL(name, folder), 'utf8') }));
}

/**
 * Applies the migrations this database has not had yet, all in one transaction, and returns their names.
 * Refuses to run if one that was already applied has since been edited or removed.
 */
export function migrate(db: pg.Client, migrations: readonly Migration[]): Promise<string[]> {
  return transaction(db, async () => {
    // Held until the transaction ends, so two runs cannot overlap. Works through Neon's connection pooler.
    await db.query('select pg_advisory_xact_lock(5866412)');
    await db.query('create table if not exists schema_migrations (name text primary key, checksum text not null, applied_at timestamptz not null default now())');
    const { rows } = await db.query<{ name: string; checksum: string }>('select name, checksum from schema_migrations order by name');
    const checksum = (m: Migration) => createHash('sha256').update(m.sql).digest('hex');
    rows.forEach((row, i) => {
      const m = migrations[i];
      if (m?.name !== row.name) throw new Error(`The database has had ${row.name}, which is missing from migrations/ or out of order`);
      if (checksum(m) !== row.checksum) throw new Error(`${row.name} was edited after it was applied. Restore it and add a new migration instead.`);
    });
    const pending = migrations.slice(rows.length);
    for (const m of pending) {
      await db.query(m.sql);
      await db.query('insert into schema_migrations (name, checksum) values ($1, $2)', [m.name, checksum(m)]);
    }
    return pending.map((m) => m.name);
  });
}
