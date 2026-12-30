import { describe, it, expect, vi } from 'vitest';
import { createStore } from '../../src/core/store.js';
import { openDb, transact } from '../../src/core/db.js';
import { toy, tick } from './toy.js';

const add = (text) => (d) => d.things.push({ id: text, text, updatedAt: 1 });

describe('store', () => {
  it('saves every change and reads it back', async () => {
    const persist = vi.fn(async () => true);
    const store = await createStore(toy, { now: () => 50, persist });
    const seen = vi.fn();
    const stop = store.subscribe(seen);
    await store.update(add('a'));
    await store.update(add('b'));
    stop();
    await store.update(add('c'));
    expect(persist).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledTimes(2);
    expect(store.data.meta).toEqual({ changedAt: 50, unsavedSince: 50 });
    expect((await createStore(toy)).data.things.map((t) => t.text)).toEqual(['a', 'b', 'c']);
  });
  it('carries on when persistence is refused', async () => {
    const store = await createStore(toy, { persist: () => Promise.reject(new Error('no')) });
    await store.update(add('a'));
    const other = await createStore(toy, { persist: () => undefined });
    await other.update(add('b'));
    expect(other.data.things).toHaveLength(2);
  });
  it('records an export without counting it as a change', async () => {
    const store = await createStore(toy, { now: () => 70 });
    await store.update(add('a'));
    await store.markExported();
    expect(store.data.meta).toMatchObject({ exportedAt: 70, unsavedSince: null });
  });
  it('never overwrites what another tab saved, and tells it', async () => {
    const channel = { postMessage: vi.fn() };
    const one = await createStore(toy, { channel });
    const two = await createStore(toy);
    await two.update(add('two'));
    await one.update(add('one'));
    expect(one.data.things.map((t) => t.text)).toEqual(['two', 'one']);
    expect(channel.postMessage).toHaveBeenCalledWith('changed');
    await two.update(add('three'));
    channel.onmessage();
    await tick();
    expect(one.data.things).toHaveLength(3);
  });
  it('works in memory when storage is blocked', async () => {
    const onError = vi.fn();
    const store = await createStore(toy, { idb: { open: () => { throw new Error('private'); } }, onError });
    await store.update(add('a'));
    await store.refresh();
    expect(store.blocked).toBe(true);
    expect(onError).toHaveBeenCalledWith('blocked');
    expect(store.data.things).toHaveLength(1);
    await (await createStore(toy, { idb: { open: () => { throw new Error('x'); } } })).update(add('b'));
  });
  it.each([['QuotaExceededError', 'full'], ['UnknownError', 'failed']])('keeps the typed text when saving fails (%s)', async (name, kind) => {
    const onError = vi.fn();
    const store = await createStore(toy, { onError });
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw Object.assign(new Error('boom'), { name }); });
    await store.update(add('kept'));
    expect(onError).toHaveBeenCalledWith(kind);
    expect(store.data.things[0].text).toBe('kept');
  });
  it('does not hide a bug in the change itself', async () => {
    const store = await createStore(toy);
    vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementationOnce(() => { throw new Error('read broke'); });
    await expect(store.update(add('a'))).rejects.toThrow();
  });
});
