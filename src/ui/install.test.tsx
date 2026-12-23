import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keepOnDevice } from './install';
import { TitleScreen } from './screens/TitleScreen';

const none = () => {};
const line = () =>
  /class="ts-offline"[^>]*>([^<]*)</.exec(
    renderToStaticMarkup(<TitleScreen league={null} onContinue={none} onNew={none} />),
  )?.[1];
const soon = () => new Promise((r) => setTimeout(r));

/** A worker on its way in: `to` moves it on, as the browser does once its files are in (or it fails). */
class Worker extends EventTarget {
  constructor(public state: string) {
    super();
  }
}
class Registration extends EventTarget {
  installing: Worker | null = null;
  waiting: Worker | null = null;
  active: Worker | null = null;
  /** A version starts to download. */
  start() {
    this.installing = new Worker('installing');
    this.dispatchEvent(new Event('updatefound'));
  }
  end(state: 'activated' | 'redundant') {
    const worker = this.installing!;
    this.installing = null;
    if (state === 'activated') this.active = worker;
    worker.state = state;
    worker.dispatchEvent(new Event('statechange'));
  }
}

describe('whether the game opens with no signal', () => {
  let registration: Registration;
  let files: boolean;
  const phone = (register: () => Promise<unknown>) =>
    vi.stubGlobal('navigator', { serviceWorker: { register }, storage: {} });
  beforeEach(() => {
    registration = new Registration();
    files = true;
    vi.stubEnv('MODE', 'production');
    vi.stubGlobal('caches', { match: async () => (files ? new Response('page') : undefined) });
    phone(async () => registration);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('says it is downloading until every file is in, then that it is ready', async () => {
    registration.start();
    keepOnDevice();
    await soon();
    expect(line()).toBe('Downloading for offline play…');
    registration.end('activated');
    await soon();
    expect(line()).toBe('Ready to play offline');
  });

  it('is ready at once when it was saved on an earlier visit, and says so when a new version comes down', async () => {
    registration.active = new Worker('activated');
    keepOnDevice();
    await soon();
    expect(line()).toBe('Ready to play offline');
    registration.start();
    await soon();
    expect(line()).toBe('Downloading for offline play…');
    registration.end('activated');
    await soon();
    expect(line()).toBe('Ready to play offline');
  });

  it('says so when the download failed, or its files are gone', async () => {
    registration.start();
    keepOnDevice();
    registration.end('redundant');
    await soon();
    expect(line()).toBe('Offline download failed');
    registration.active = new Worker('activated');
    files = false;
    keepOnDevice();
    await soon();
    expect(line()).toBe('Offline download failed');
  });

  it('says so when the browser will not keep it', async () => {
    phone(() => Promise.reject(new Error('refused')));
    keepOnDevice();
    await soon();
    expect(line()).toBe('This browser needs a signal to open the game');
    vi.stubGlobal('navigator', {});
    keepOnDevice();
    await soon();
    expect(line()).toBe('This browser needs a signal to open the game');
  });
});
