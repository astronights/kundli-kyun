# Database

The rules live in Neon (Postgres). The repo holds the tables' structure, never the rules.

| What | How it changes |
|---|---|
| Tables | A numbered file in `migrations/`, applied by GitHub Actions when it reaches `main` |
| Rules | `npm run rules:push`, run by hand from a computer that has `rules.json` |

## Private links

The `shares` table holds matches people chose to share. Each is locked in the sender's browser (`src/share/lock.ts`), and the key is in the part of the link after `#`, which browsers never send. Nobody with the database can read one. A link stops working after 30 days, and its row is removed when the next link is made. `api/share.js` refuses new links while 50,000 are live.

`src/share/shared.ts` decides what a link holds. Read the note there before adding anything, because small details about a chart can add up to a birthday.

## Changing the tables

1. Add the next file, such as `migrations/0002_add_notes.sql`. Never edit one that has reached `main`: the run will refuse it.
2. Open a pull request. CI applies every migration to an empty Postgres and tests loading rules into it.
3. Merge. CI tests again, then applies whatever Neon has not had yet, in one transaction. If a migration fails, none are applied.

The site may deploy before or after the migration, so each change must work with both the old and new code. To drop a column, first merge code that no longer uses it, then drop it in a later pull request.

This needs a repository secret named `DATABASE_URL`, under **Settings → Secrets and variables → Actions**.

## Changing the rules

You need Node 22.18 or newer, `npm install`, and a file named `.env` in the repo root:

```
DATABASE_URL=postgresql://...
```

Git ignores `.env` and `rules.json`. Then:

1. `npm run rules:pull` writes the current rules to `rules.json`. Skip this the first time, when the database is empty.
2. Edit `rules.json`.
3. `npm run rules:push` checks every rule, recalculates the percentiles and saves everything in one transaction.

If a push would change or remove existing rules, it lists them and saves nothing. Run `npm run rules:push -- --replace` to go ahead.

## Running the database tests

Set `TEST_DATABASE_URL` to any Postgres server and run `npm test`. The tests make their own database and drop it. Without the variable they are skipped.
