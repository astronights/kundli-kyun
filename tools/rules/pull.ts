/** npm run rules:pull: writes the database's rules to rules.json, keeping any existing file as a backup. */
import { existsSync, renameSync, writeFileSync } from 'node:fs';
import type { RuleBook } from '../../src/rules/types.ts';
import { main, withDatabase } from '../db/client.ts';
import { readBook } from './db.ts';

/** One field per line, so changes are easy to see. */
const block = (entries: object[]) =>
  entries.map((e) => `    {\n${Object.entries(e).map(([k, v]) => `      ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n    }`).join(',\n');
const format = (book: RuleBook) => `{\n  "themes": [\n${block(book.themes)}\n  ],\n  "rules": [\n${block(book.rules)}\n  ],\n  "texts": {\n${Object.entries(book.texts).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n  }\n}\n`;

await main(async () => {
  const book = await withDatabase(readBook);
  if (existsSync('rules.json')) {
    const backup = `rules.backup-${Date.now()}.json`;
    renameSync('rules.json', backup);
    console.log(`Kept your existing file as ${backup}`);
  }
  writeFileSync('rules.json', format(book));
  console.log(`Wrote rules.json: ${book.themes.length} themes, ${book.rules.length} rules.`);
});
