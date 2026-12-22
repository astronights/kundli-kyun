// Vercel function: GET /api/rules returns every rule, text and calibration table. It takes no
// input and never sees birth details. Plain JavaScript with no local imports, so Vercel runs it as is.
import pg from 'pg';

let pool;

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Only GET is supported' });
  }
  try {
    pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 5_000 });
    // One statement, so a rules:push halfway through can never give a mix of old and new.
    const { rows } = await pool.query(`select
      (select json_agg(json_build_object('id', id, 'name', name, 'high', high, 'mid', mid, 'low', low) order by position) from themes) as themes,
      (select json_agg(json_build_object('id', id, 'theme', theme, 'when', "when", 'points', points, 'because', because,
        'source', source, 'status', status, 'reviewedBy', reviewed_by) order by position) from rules) as rules,
      (select json_object_agg(key, body order by position) from texts) as texts,
      (select json_object_agg(mode, themes) from (select mode, json_object_agg(theme, shares) as themes from calibration group by mode) m) as calibration`);
    const book = rows[0];
    if (!book.themes || !book.rules || !book.texts || !book.calibration) throw new Error('The database has no rules yet');
    // Browsers check each visit; Vercel's cache answers for five minutes, then refreshes in the background.
    response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400');
    return response.status(200).json(book);
  } catch (error) {
    console.error('Could not read the rules:', error.message);
    response.setHeader('Cache-Control', 'no-store');
    return response.status(503).json({ error: 'The rules could not be loaded' });
  }
}

/** For tests, so the database can be dropped afterwards. */
export const close = () => pool?.end();
