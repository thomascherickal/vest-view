import { describe, it, expect, vi } from 'vitest';
import { createStore } from '../../src/core/store.js';
import { openDb, transact } from '../../src/core/db.js';
import { toy, tick } from './toy.js';

const add = (text) => (d) => d.things.push({ id: text, text, updatedAt: 1 });

describe('db', () => {
  it('rejects when the database cannot open', async () => {
    const request = {};
    const opening = openDb('x', { open: () => request });
    request.error = new Error('denied');
    request.onerror();
    await expect(opening).rejects.toThrow('denied');
  });
  it('closes when a newer version wants to open', async () => {
    const db = await openDb('v');
    const close = vi.spyOn(db, 'close');
    db.onversionchange();
    expect(close).toHaveBeenCalled();
  });
  it('writes nothing when the change throws', async () => {
    const db = await openDb('t');
    await transact(db, () => ({ n: 1 }));
    await expect(transact(db, () => { throw new Error('bad'); })).rejects.toThrow('bad');
    expect(await transact(db)).toEqual({ n: 1 });
  });
});

describe('gaps', () => {
  it('reports a transaction the browser aborts itself', async () => {
    const db = await openDb('a');
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function abort() { this.transaction.abort(); });
    await expect(transact(db, () => 1)).rejects.toBeDefined();
  });
});
