// Vercel function for private links. It only ever sees locked text: the key stays in the part of the
// link after #, which browsers do not send. Plain JavaScript with no local imports, like rules.js.
import { createHash, randomBytes } from 'node:crypto';
import pg from 'pg';

/** Stops a flood of links from filling the database. */
const MOST = 50_000;
const BODY = /^[A-Za-z0-9_-]{40,4096}$/;
const ID = /^[A-Za-z0-9_-]{22}$/;
const hash = (code) => createHash('sha256').update(code).digest('hex');
let pool;

export default async function handler(request, response) {
  const reply = (status, body) => response.status(status).json(body);
  response.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST', 'DELETE'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST, DELETE');
    return reply(405, { error: 'Only GET, POST and DELETE are supported' });
  }
  let input;
  try { input = request.method === 'GET' ? request.query : request.body; } catch { /* not JSON */ }
  const text = (key, pattern) => (typeof input?.[key] === 'string' && pattern.test(input[key]) ? input[key] : null);
  try {
    pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 5_000 });
    if (request.method === 'POST') {
      const body = text('body', BODY);
      if (!body) return reply(400, { error: 'The match is missing or too long' });
      await pool.query('delete from shares where expires_at <= now()');
      const id = randomBytes(16).toString('base64url');
      const code = randomBytes(16).toString('base64url');
      const { rows } = await pool.query(
        `insert into shares (id, body, delete_hash, expires_at)
         select $1, $2, $3, now() + interval '30 days' where (select count(*) from shares) < ${MOST} returning expires_at`,
        [id, body, hash(code)],
      );
      if (!rows[0]) return reply(503, { error: 'Too many links are live. Try again later' });
      return reply(201, { id, code, expires: rows[0].expires_at });
    }
    const id = text('id', ID);
    if (!id) return reply(400, { error: 'The link is not complete' });
    if (request.method === 'DELETE') {
      const code = text('code', ID);
      if (!code) return reply(400, { error: 'The delete code is missing' });
      await pool.query('delete from shares where id = $1 and delete_hash = $2', [id, hash(code)]);
      // The same answer whether or not it was there, since it is gone either way.
      return reply(200, {});
    }
    const { rows } = await pool.query('select body, expires_at from shares where id = $1 and expires_at > now()', [id]);
    return rows[0] ? reply(200, { body: rows[0].body, expires: rows[0].expires_at }) : reply(404, { error: 'This link has expired or was deleted' });
  } catch (error) {
    console.error('Private link failed:', error.message);
    return reply(503, { error: 'Private links are not available right now' });
  }
}

/** For tests, so the database can be dropped afterwards. */
export const close = () => pool?.end();
