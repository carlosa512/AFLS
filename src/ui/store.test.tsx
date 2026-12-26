import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLeague, SAVE_VERSION } from '../engine/generate';
import { SealedSaveNote } from './saves';
import { loadSave, openSave, saveFailed, saveNow, sealedSave, store } from './store';

const league = createLeague({ seed: 'store', userTeamId: 3 });

/** Just enough of IndexedDB for one key: `full` calls a write off the way a device out of space does. */
function fakeDb(kept: { raw?: unknown }, device = { full: false }) {
  const request = (result?: unknown) => ({ result }) as IDBRequest;
  const transaction = (_: string, mode: IDBTransactionMode) => {
    const tx = { error: null, objectStore: () => saves } as unknown as IDBTransaction;
    const saves = {
      get: () => request(kept.raw),
      put: (raw: string) => (device.full ? request() : request((kept.raw = raw))),
      delete: () => request(delete kept.raw),
    };
    const off = device.full && mode === 'readwrite';
    queueMicrotask(() => (off ? tx.onabort?.(new Event('abort')) : tx.oncomplete?.(new Event('complete'))));
    return tx;
  };
  const open = () => {
    const req = { result: { transaction, close: () => {} } } as unknown as IDBOpenDBRequest;
    queueMicrotask(() => req.onsuccess?.(new Event('success')));
    return req;
  };
  vi.stubGlobal('indexedDB', { open });
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => fakeDb({}));
afterEach(async () => {
  store.set(null);
  saveNow();
  await settled();
  vi.unstubAllGlobals();
});

describe('a career this build cannot open', () => {
  it('is no sealed save when there is none, and opens a good one', async () => {
    expect(await loadSave()).toBeNull();
    expect(sealedSave()).toBeNull();
    expect(renderToStaticMarkup(<SealedSaveNote />)).toBe('');
    fakeDb({ raw: JSON.stringify(league) });
    expect((await loadSave())?.seed).toBe('store');
    expect(sealedSave()).toBeNull();
  });

  it('is kept and named when a newer version saved it, until another career replaces it', async () => {
    const raw = JSON.stringify({ ...league, version: SAVE_VERSION + 1 });
    fakeDb({ raw });
    expect(await loadSave()).toBeNull();
    expect(sealedSave()).toEqual({ raw, newer: true });
    expect(renderToStaticMarkup(<SealedSaveNote />)).toContain('newer version');
    store.set(league);
    expect(sealedSave()).toBeNull();
  });

  it('is kept when it is damaged, or an upgrade breaks on it', () => {
    for (const raw of ['{"version":', JSON.stringify({ version: 1 })]) {
      expect(openSave(raw)).toBeNull();
      expect(sealedSave()).toEqual({ raw, newer: false });
    }
    expect(renderToStaticMarkup(<SealedSaveNote />)).toContain('Download a copy');
  });
});

describe('saving', () => {
  it('writes what is waiting at once when the game is left', async () => {
    const kept: { raw?: unknown } = {};
    fakeDb(kept);
    store.set(league);
    expect(kept.raw).toBeUndefined();
    saveNow();
    await settled();
    expect(JSON.parse(kept.raw as string).seed).toBe('store');
  });

  it('says so when a full device calls the save off, and stops once one goes through', async () => {
    const device = { full: true };
    fakeDb({}, device);
    store.set(league);
    saveNow();
    await settled();
    expect(saveFailed()).toBe(true);
    device.full = false;
    store.set(league);
    saveNow();
    await settled();
    expect(saveFailed()).toBe(false);
  });
});
