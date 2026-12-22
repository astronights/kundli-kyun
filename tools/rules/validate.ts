import { readFileSync } from 'node:fs';
import { Ajv } from 'ajv';
import { requiredTexts } from '../../src/rules/texts.ts';
import type { RuleBook } from '../../src/rules/types.ts';

const schema = JSON.parse(readFileSync(new URL('../../src/rules/rule.schema.json', import.meta.url), 'utf8'));
const check = new Ajv({ allErrors: true, strict: false }).compile<RuleBook>(schema);
const PLACEHOLDERS = ['planet', 'planets', 'house', 'sign', 'other'];

/** Returns the rules, or throws with every problem found. */
export function validate(data: unknown): RuleBook {
  const problems: string[] = [];
  if (!check(data)) {
    const rules = (data as { rules?: { id?: string }[] } | null)?.rules;
    const byPlace = new Map<string, string>();
    for (const e of check.errors ?? []) {
      const rule = /^\/rules\/(\d+)/.exec(e.instancePath);
      const where = rule ? `Rule ${rules?.[Number(rule[1])]?.id ?? `number ${Number(rule[1]) + 1}`}` : 'File';
      const place = e.instancePath.replace(/^\/rules\/\d+/, '');
      // A condition that fits no form fails against all of them; one line is enough.
      const key = /^\/when|^\/because/.test(place) ? `${where} ${place.split('/')[1]}` : `${where} ${place}`;
      if (!byPlace.has(key)) byPlace.set(key, /^\/when|^\/because/.test(place) ? `${where}: "${place.split('/')[1]}" is not in a form the schema allows` : `${where}: ${place || 'top level'} ${e.message}`);
    }
    problems.push(...byPlace.values());
  } else {
    const themes = new Set(data.themes.map((t) => t.id));
    const repeated = (ids: string[]) => new Set(ids.filter((id, i) => ids.indexOf(id) !== i));
    for (const id of repeated(data.themes.map((t) => t.id))) problems.push(`Theme ${id} appears twice`);
    for (const id of repeated(data.rules.map((r) => r.id))) problems.push(`Rule ${id} appears twice`);
    for (const key of requiredTexts(data.themes)) if (!data.texts[key]) problems.push(`The text ${key} is missing`);
    for (const r of data.rules) {
      if (!themes.has(r.theme)) problems.push(`Rule ${r.id}: there is no theme "${r.theme}"`);
      if (!r.id.startsWith(`${r.theme}.`)) problems.push(`Rule ${r.id}: the id must start with "${r.theme}."`);
      const texts = typeof r.because === 'string' ? [r.because] : r.because.map((b) => b.text);
      for (const [, name] of texts.join(' ').matchAll(/\{([^}]*)\}/g))
        if (!PLACEHOLDERS.includes(name!)) problems.push(`Rule ${r.id}: {${name}} is not a placeholder`);
    }
  }
  if (problems.length) throw new Error(`The rules have ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  return data as RuleBook;
}
