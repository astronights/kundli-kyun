/** Needs a Postgres server in TEST_DATABASE_URL. Each run makes its own database there and drops it. */
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Calibration, RuleBook } from '../../src/rules/types.ts';
import { migrate, readMigrations } from '../../tools/db/migrations.ts';
import { readBook, saveBook } from '../../tools/rules/db.ts';

const server = process.env.TEST_DATABASE_URL;
if (process.env.CI && !server) throw new Error('CI must set TEST_DATABASE_URL');

const book: RuleBook = {
  themes: [{ id: 'test', name: 'Test', high: 'h', mid: 'm', low: 'l' }],
  rules: [
    { id: 'test.b', theme: 'test', when: { lordOf: 1, inHouse: [2, 1] }, points: -2, because: 'plain "text"', source: null, status: 'unverified', reviewedBy: null },
    { id: 'test.a', theme: 'test', when: { gana: ['Deva'] }, points: 1, because: [{ when: { gana: ['Deva'] }, text: 'x' }], source: { text: 't', chapter: '1' }, status: 'reviewed', reviewedBy: 'Someone' },
  ],
  texts: { 'b.x': 'second key first', 'a.x': 'x' },
};
const calibration: Calibration = { full: { test: { 0: 1 } }, moon: { test: { 0: 0.5, 1: 0.5 } } };

describe.skipIf(!server)('database', () => {
  const name = `kundli_test_${process.pid}_${Date.now()}`;
  let admin: pg.Client;
  let db: pg.Client;
  beforeAll(async () => {
    admin = new pg.Client({ connectionString: server });
    await admin.connect();
    await admin.query(`create database ${name}`);
    const url = new URL(server!);
    url.pathname = `/${name}`;
    db = new pg.Client({ connectionString: url.href });
    await db.connect();
  });
  afterAll(async () => {
    await db?.end();
    await admin?.query(`drop database if exists ${name}`);
    await admin?.end();
  });
  beforeEach(() => db.query('drop schema public cascade; create schema public'));
  const tables = async () => (await db.query("select tablename from pg_tables where schemaname = 'public' order by 1")).rows.map((r) => r.tablename);

  it('applies each migration once', async () => {
    const all = readMigrations();
    expect(await migrate(db, all)).toEqual(all.map((m) => m.name));
    expect(await tables()).toEqual(['calibration', 'rules', 'schema_migrations', 'shares', 'texts', 'themes']);
    expect(await migrate(db, all)).toEqual([]);
    expect(await migrate(db, [...all, { name: 'next', sql: 'create table extra (id int)' }])).toEqual(['next']);
  });
  it('saves nothing if a migration fails', async () => {
    await expect(migrate(db, [{ name: 'a', sql: 'create table a (id int)' }, { name: 'b', sql: 'nonsense' }])).rejects.toThrow('syntax error');
    expect(await tables()).toEqual([]);
  });
  it('refuses an edited or missing migration', async () => {
    await migrate(db, [{ name: 'a', sql: 'create table a (id int)' }]);
    await expect(migrate(db, [{ name: 'a', sql: 'create table a (id text)' }])).rejects.toThrow('edited after it was applied');
    await expect(migrate(db, [])).rejects.toThrow('missing');
  });

  it('will not load rules before the tables exist', () => expect(saveBook(db, book, calibration, false)).rejects.toThrow('missing or out of date'));
  it('loads rules and reads the same ones back, in order', async () => {
    await migrate(db, readMigrations());
    expect(await saveBook(db, book, calibration, false)).toEqual({ added: ['theme test', 'test.b', 'test.a', 'text b.x', 'text a.x'], changed: [], removed: [], applied: true });
    expect(await readBook(db)).toEqual(book);
    expect((await db.query("select shares from calibration where mode = 'moon'")).rows).toEqual([{ shares: calibration.moon.test }]);
    expect(await saveBook(db, book, calibration, false)).toEqual({ added: [], changed: [], removed: [], applied: true });
  });
  it('serves the rules, or says it cannot', async () => {
    const url = new URL(server!);
    url.pathname = `/${name}`;
    process.env.DATABASE_URL = url.href;
    const { default: handler, close } = await import('../../api/rules.js');
    const call = async (method = 'GET') => {
      const reply = { code: 0, body: undefined as unknown, headers: {} as Record<string, string> };
      const response = { setHeader: (k: string, v: string) => { reply.headers[k] = v; }, status: (code: number) => { reply.code = code; return response; }, json: (body: unknown) => { reply.body = body; } };
      await handler({ method }, response);
      return reply;
    };
    try {
      await migrate(db, readMigrations());
      expect(await call()).toMatchObject({ code: 503, headers: { 'Cache-Control': 'no-store' } });
      await saveBook(db, book, calibration, false);
      const reply = await call();
      expect(reply.code).toBe(200);
      expect(reply.body).toEqual({ ...book, calibration });
      expect(await call('POST')).toMatchObject({ code: 405 });
    } finally { await close(); }
  });
  it('keeps a private link until it is deleted or 30 days old', async () => {
    const url = new URL(server!);
    url.pathname = `/${name}`;
    process.env.DATABASE_URL = url.href;
    const { default: handler, close } = await import('../../api/share.js');
    const call = async (method: string, input: unknown) => {
      const reply = { code: 0, body: {} as Record<string, string>, headers: {} as Record<string, string> };
      const response = { setHeader: (k: string, v: string) => { reply.headers[k] = v; }, status: (code: number) => { reply.code = code; return response; }, json: (body: Record<string, string>) => { reply.body = body; } };
      await handler({ method, query: input, body: input }, response);
      return reply;
    };
    const body = 'Ab_-'.repeat(50);
    try {
      expect((await call('POST', { body })).code).toBe(503); // The site can deploy before the table exists.
      await migrate(db, readMigrations());
      const made = await call('POST', { body });
      expect(made).toMatchObject({ code: 201, headers: { 'Cache-Control': 'no-store' } });
      const { id, code, expires } = made.body;
      expect((new Date(expires!).getTime() - Date.now()) / 864e5).toBeCloseTo(30, 2);
      expect(await call('GET', { id })).toMatchObject({ code: 200, body: { body } });
      expect(JSON.stringify((await db.query('select * from shares')).rows)).not.toContain(code);

      expect((await call('DELETE', { id, code: id })).code).toBe(200); // A wrong code deletes nothing.
      expect((await call('GET', { id })).code).toBe(200);
      await call('DELETE', { id, code });
      expect((await call('GET', { id })).code).toBe(404);

      const old = (await call('POST', { body })).body.id;
      await db.query("update shares set expires_at = now() - interval '1 second'");
      expect((await call('GET', { id: old })).code).toBe(404);
      await call('POST', { body });
      expect((await db.query('select count(*)::int as n from shares where id = $1', [old])).rows).toEqual([{ n: 0 }]);

      for (const bad of [undefined, {}, { body: 'x' }, { body: 'x'.repeat(4097) }, { body: '<script>'.repeat(20) }, { body: [body] }]) expect((await call('POST', bad)).code).toBe(400);
      for (const bad of [{}, { id: 'x' }, { id: [id] }]) expect((await call('GET', bad)).code).toBe(400);
      expect((await call('PUT', {})).code).toBe(405);

      await db.query("insert into shares select 'n' || n, 'x', 'x', now() + interval '1 day' from generate_series(1, 50000) n");
      expect((await call('POST', { body })).code).toBe(503);
    } finally { await close(); }
  });
  it('changes or removes rules only when told to', async () => {
    await migrate(db, readMigrations());
    await saveBook(db, book, calibration, false);
    const edited = { ...book, rules: [{ ...book.rules[0]!, points: 3 }] };
    expect(await saveBook(db, edited, calibration, false)).toEqual({ added: [], changed: ['test.b'], removed: ['test.a'], applied: false });
    expect(await readBook(db)).toEqual(book);
    expect(await saveBook(db, edited, calibration, true)).toMatchObject({ applied: true });
    expect(await readBook(db)).toEqual(edited);
  });
  it('keeps the old rules if loading fails', async () => {
    await migrate(db, readMigrations());
    await saveBook(db, book, calibration, false);
    const broken = { ...book, rules: [...book.rules, { ...book.rules[0]!, id: 'test.c', points: 0 }] };
    await expect(saveBook(db, broken, calibration, true)).rejects.toThrow('check constraint');
    expect(await readBook(db)).toEqual(book);
  });
});
