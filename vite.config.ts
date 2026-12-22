import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { calibrate } from './src/rules/calibrate.ts';
import { validate } from './tools/rules/validate.ts';

/** Stands in for the Vercel function on your computer, using rules.json instead of the database. */
function localRules(): Plugin {
  let cached: { file: string; body: string } | undefined;
  const serve: Connect.NextHandleFunction = (_, res) => {
    res.setHeader('Content-Type', 'application/json');
    try {
      const file = readFileSync('rules.json', 'utf8');
      if (cached?.file !== file) {
        const book = validate(JSON.parse(file));
        cached = { file, body: JSON.stringify({ ...book, calibration: calibrate(book) }) };
      }
      res.end(cached.body);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      res.statusCode = 503;
      res.end('{"error":"The rules could not be loaded"}');
    }
  };
  return {
    name: 'local-rules',
    configureServer: (server) => { server.middlewares.use('/api/rules', serve); },
    configurePreviewServer: (server) => { server.middlewares.use('/api/rules', serve); },
  };
}

export default defineConfig({ plugins: [react(), localRules()], test: { include: ['tests/**/*.test.ts'] } });
