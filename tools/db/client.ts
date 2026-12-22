import pg from 'pg';

/** Opens the database in DATABASE_URL, or the one given, and always closes it. */
export async function withDatabase<T>(use: (db: pg.Client) => Promise<T>, url = process.env.DATABASE_URL): Promise<T> {
  if (!url) throw new Error('DATABASE_URL is not set. On your computer, put it in a file named .env in the repo root. In GitHub Actions, add it as a repository secret.');
  const db = new pg.Client({ connectionString: url, connectionTimeoutMillis: 15_000 });
  await db.connect();
  try { return await use(db); } finally { await db.end(); }
}

/** Runs everything in one transaction: either all of it is saved or none of it. */
export async function transaction<T>(db: pg.Client, run: () => Promise<T>): Promise<T> {
  await db.query('begin');
  try {
    const result = await run();
    await db.query('commit');
    return result;
  } catch (error) {
    await db.query('rollback').catch(() => {});
    throw error;
  }
}

/** Runs a command-line tool, printing only the message if it fails. */
export async function main(run: () => Promise<void>): Promise<void> {
  try { await run(); } catch (error) {
    console.error(error instanceof Error ? error.message || (error as { code?: string }).code : error);
    process.exitCode = 1;
  }
}
