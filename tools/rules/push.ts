/** npm run rules:push [-- --replace]: checks rules.json and loads it into the database. */
import { readFileSync } from 'node:fs';
import { calibrate } from '../../src/rules/calibrate.ts';
import { main, withDatabase } from '../db/client.ts';
import { saveBook } from './db.ts';
import { validate } from './validate.ts';

const list = (label: string, ids: string[]) => { if (ids.length) console.log(`${label} ${ids.length}: ${ids.length > 12 ? `${ids.slice(0, 12).join(', ')}, …` : ids.join(', ')}`); };
await main(async () => {
  const book = validate(JSON.parse(readFileSync('rules.json', 'utf8')));
  console.log(`rules.json is valid: ${book.themes.length} themes, ${book.rules.length} rules. Calibrating…`);
  const calibration = calibrate(book);
  const result = await withDatabase((db) => saveBook(db, book, calibration, process.argv.includes('--replace')));
  list('Added', result.added);
  list('Changed', result.changed);
  list('Removed', result.removed);
  if (result.applied) console.log(`Done. The database now has ${book.rules.length} rules.`);
  else {
    console.error('Nothing was saved, because this would change or remove entries already in the database (listed above, along with any additions).\nIf that is what you want, run: npm run rules:push -- --replace');
    process.exitCode = 1;
  }
});
