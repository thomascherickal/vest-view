import { describe, it, expect } from 'vitest';
import { clean } from '../../src/core/validate.js';
import { migrate, freshDoc, SCHEMA_VERSION } from '../../src/core/schema.js';
import { makeExport, readImport, applyImport, needsExport } from '../../src/core/backup.js';
import { toy } from './toy.js';

const thing = (id, text, updatedAt = 1) => ({ id, text, updatedAt });

describe('validate', () => {
  it('keeps known fields and drops the rest', () => {
    const spec = { a: 'str', b: { list: 'num' }, c: { opt: 'bool' }, d: { oneOf: ['x'] }, e: { opt: 'str' } };
    expect(clean({ a: 'hi', b: [1], d: 'x', e: null, junk: 1 }, spec)).toEqual({ a: 'hi', b: [1], d: 'x', e: null });
    expect(clean(undefined, { opt: 'str' })).toBeUndefined();
    expect(clean('x', { opt: 'str' })).toBe('x');
  });
  it.each([
    [1, 'str', 'text'], ['1', 'num', 'a number'], [1, 'bool', 'true or false'], ['z', { oneOf: ['x'] }, 'one of x'],
    [{}, { list: 'str' }, 'a list'], [[], { a: 'str' }, 'a record'], [null, { a: 'str' }, 'a record'], ['y', { a: 'str' }, 'a record'],
    ['x'.repeat(200001), 'str', 'text'],
  ])('refuses %#', (value, spec, want) => expect(() => clean(value, spec)).toThrow(want));
});

describe('schema', () => {
  it('makes a fresh document', () => {
    expect(freshDoc(toy)).toEqual({ schemaVersion: SCHEMA_VERSION, settings: { size: 1 }, meta: {}, things: [] });
    expect(migrate(undefined, toy)).toEqual(freshDoc(toy));
  });
  it('upgrades a document saved before versions existed', () => {
    const old = { things: [thing('a', 'old')], settings: {} };
    expect(migrate(old, toy)).toMatchObject({ schemaVersion: 1, settings: { size: 1 }, meta: {}, things: old.things });
  });
  it('runs later upgrade steps in order', () => {
    const steps = [(d) => d, (d) => ({ ...d, upgraded: true })];
    expect(migrate({ schemaVersion: 1, things: [] }, toy, steps)).toMatchObject({ schemaVersion: 2, upgraded: true });
    expect(migrate({ things: [] }, { ...toy, migrations: [(d) => ({ ...d, two: true })] })).toMatchObject({ schemaVersion: 2, two: true });
  });
});

describe('backup', () => {
  const doc = { ...freshDoc(toy), things: [thing('a', 'mine', 5)] };
  const file = makeExport(toy, doc, Date.UTC(2027, 0, 1));

  it('writes the agreed shape and reads it back', () => {
    expect(JSON.parse(file)).toMatchObject({ app: 'toy-app', schemaVersion: 1, exportedAt: '2027-01-01T00:00:00.000Z', data: { things: doc.things } });
    expect(readImport(toy, file)).toMatchObject({ counts: [['things', 1]], data: { things: doc.things, settings: { size: 1 } } });
    expect(readImport({ ...toy, labels: { things: 'items' } }, file).counts).toEqual([['items', 1]]);
  });
  it.each([
    ['nope', 'not valid JSON'],
    ['{"app":"other"}', 'not a Toy App backup'],
    ['null', 'not a Toy App backup'],
    ['{"app":"toy-app","schemaVersion":9}', 'different version'],
    ['{"app":"toy-app","schemaVersion":0}', 'different version'],
    ['{"app":"toy-app","schemaVersion":"1"}', 'different version'],
    ['{"app":"toy-app","schemaVersion":1}', 'damaged'],
    ['{"app":"toy-app","schemaVersion":1,"data":{"things":[{"id":1}]}}', 'damaged'],
  ])('refuses a bad file %#', (text, message) => expect(readImport(toy, text).error).toContain(message));
  it('merges by id, keeping the newer copy', () => {
    const target = { ...freshDoc(toy), things: [thing('a', 'newer', 9), thing('b', 'keep')] };
    applyImport(toy, target, { settings: { size: 3 }, things: [thing('a', 'older', 2), thing('c', 'new'), { id: 'b', text: 'same age' }] }, 'merge');
    expect(target.things.map((t) => t.text)).toEqual(['newer', 'keep', 'new']);
    expect(target.settings.size).toBe(1);
  });
  it('replaces everything and runs the repair hook', () => {
    const target = { ...freshDoc(toy), things: [thing('z', 'gone')] };
    const app = { ...toy, repair: (d) => Object.assign(d, { repaired: true }) };
    const out = applyImport(app, target, { settings: { size: 3 }, things: [{ id: 'a', text: 'in' }, { id: 'a', text: 'again' }] }, 'replace');
    expect(out).toMatchObject({ repaired: true, settings: { size: 3 }, things: [{ id: 'a', text: 'again' }] });
  });
  it('reminds after seven days of unsaved changes', () => {
    const day = 86400000;
    expect(needsExport({}, 100 * day)).toBe(false);
    expect(needsExport({ unsavedSince: day }, 7 * day)).toBe(false);
    expect(needsExport({ unsavedSince: day }, 8 * day)).toBe(true);
  });
});
