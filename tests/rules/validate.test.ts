import { describe, expect, it } from 'vitest';
import { requiredTexts } from '../../src/rules/texts.ts';
import { validate } from '../../tools/rules/validate.ts';

const theme = { id: 'test', name: 'n', high: 'h', mid: 'm', low: 'l' };
const texts = Object.fromEntries(requiredTexts([theme]).map((k) => [k, 'x']));
const good = { id: 'test.one', theme: 'test', when: { gana: ['Deva'] }, points: 1, because: 'x', source: null, status: 'unverified', reviewedBy: null };
const book = (change: object) => ({ themes: [theme], rules: [{ ...good, ...change }], texts });

describe('rule validation', () => {
  it('accepts a good rule', () => expect(validate(book({})).rules).toHaveLength(1));
  it.each([
    ['sourced without a source', { status: 'sourced' }, '/source'],
    ['reviewed without a name', { status: 'reviewed' }, '/reviewedBy'],
    ['a text without a chapter', { source: { text: 'x' } }, '/source'],
    ['a house that does not exist', { when: { lordOf: 13, inHouse: [1] } }, '"when" is not in a form'],
    ['an unknown planet', { when: { planet: ['Pluto'], inHouse: [1] } }, '"when" is not in a form'],
    ['two tests in one condition', { when: { planet: ['Mo'], inHouse: [1], inSign: ['Aries'] } }, '"when" is not in a form'],
    ['no points', { points: 0 }, '/points'],
    ['an unknown theme', { theme: 'other' }, 'there is no theme'],
    ['a misspelt placeholder', { because: '{plant}' }, '{plant} is not a placeholder'],
    ['an extra field', { notes: 'x' }, 'additional properties'],
  ])('refuses %s', (_, change, message) => expect(() => validate(book(change))).toThrow(message));
  it('accepts sourced and reviewed rules that give what is needed', () => {
    validate(book({ status: 'sourced', source: { text: 'Some text', chapter: '1' } }));
    validate(book({ status: 'reviewed', reviewedBy: 'Someone' }));
  });
  it('refuses a missing text', () => expect(() => validate({ ...book({}), texts: {} })).toThrow('koota.varna.title is missing'));
  it('refuses repeated ids', () => expect(() => validate({ themes: [theme], rules: [good, good], texts })).toThrow('test.one appears twice'));
});
