/** Loads the untouched prototype engine so the port can be compared with it. */
import { readFileSync } from 'node:fs';
import * as Astronomy from 'astronomy-engine';

type Any = any;
const code = readFileSync(new URL('../../starter/site/engine.js', import.meta.url), 'utf8');
const scope: Any = { Astronomy };
new Function('window', code)(scope);
export const starter: Any = scope.Kundli;
