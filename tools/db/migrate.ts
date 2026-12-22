/** npm run db:migrate: brings the tables up to date. GitHub Actions runs this on main. */
import { main, withDatabase } from './client.ts';
import { migrate, readMigrations } from './migrations.ts';

await main(async () => {
  const applied = await withDatabase((db) => migrate(db, readMigrations()));
  console.log(applied.length ? `Applied ${applied.join(', ')}` : 'The tables are already up to date.');
});
