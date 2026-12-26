import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { boxPage, pageBox } from './phone';
import { watchNear } from './portraits/nearScreen';

/** Every file a screen is made of, tests left out. */
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory()
      ? files(join(dir, f.name))
      : /\.tsx?$/.test(f.name) && !/\.test\./.test(f.name)
        ? [join(dir, f.name)]
        : [],
  );
const source = files('src/ui').map((name) => ({ name, text: readFileSync(name, 'utf8') }));

describe('the app on a phone scrolls a box, never the page', () => {
  afterEach(() => vi.unstubAllGlobals());
  const root = { id: 'root' },
    page = { id: 'page' };
  const device = (app: boolean, finger: boolean) => {
    const classes = new Set<string>();
    const moved = { to: null as null | [number, number], field: false, resize: () => {} };
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('window', {
      matchMedia: (q: string) => ({ matches: /standalone/.test(q) ? app : /coarse/.test(q) && finger }),
      scrollTo: (x: number, y: number) => (moved.to = [x, y]),
      visualViewport: { addEventListener: (_: string, fn: () => void) => (moved.resize = fn) },
    });
    vi.stubGlobal('document', {
      documentElement: { classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) } },
      scrollingElement: page,
      getElementById: () => root,
      get activeElement() {
        return { matches: () => moved.field };
      },
    });
    boxPage();
    return moved;
  };

  it('does so only for the app opened from its icon, on a touch screen', () => {
    device(true, true);
    expect(pageBox()).toBe(root);
    device(false, true);
    expect(pageBox()).toBe(page);
    device(true, false);
    expect(pageBox()).toBe(page);
  });
  it('puts the page back once the keyboard is away, and leaves it while a field is being typed in', () => {
    const moved = device(true, true);
    moved.field = true;
    moved.resize();
    expect(moved.to).toBeNull();
    moved.field = false;
    moved.resize();
    expect(moved.to).toEqual([0, 0]);
  });
  it('gives the box the whole screen under the clock, and nothing for the page to scroll', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/html\.in-app,\s*html\.in-app body \{\s*height: 100%;\s*overflow: hidden;\s*\}/);
    const box = /html\.in-app #root \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(box).toContain('height: 100%');
    expect(box).toContain('overflow-y: auto');
    // Whatever is placed inside it scrolls with it, and it takes no layer of its own: that would put the strip behind the
    // clock over an open card.
    expect(box).toContain('position: relative');
    expect(box).not.toMatch(/z-index|transform/);
    // A pinned bar counts the box's own padding as well as its offset, so the room under the clock is a block inside.
    expect(box).not.toContain('padding');
    expect(/html\.in-app #root::before \{([^}]*)\}/.exec(css)?.[1]).toContain('height: env(safe-area-inset-top, 0px)');
  });
  it('has every screen ask which one scrolls', () => {
    for (const { name, text } of source)
      if (!name.endsWith('ui/phone.ts')) expect(text, name).not.toMatch(/window\.(scroll(Y|To|By)|pageYOffset)/);
  });
  it('still draws a face ahead of the scroll inside the box', () => {
    let options: IntersectionObserverInit & { scrollMargin?: string } = {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(_: unknown, o: IntersectionObserverInit) {
          options = o;
        }
        observe() {}
        unobserve() {}
      },
    );
    watchNear({} as Element, () => {});
    expect(options.scrollMargin).toBe('300px 0px');
    expect(options.rootMargin).toBe('300px 0px');
  });
});

describe('an editor on a touch screen', () => {
  it('leaves the keyboard down until a field is tapped', () => {
    const grabs = source.flatMap(({ name, text }) =>
      (text.match(/autoFocus(?!=\{!touch\(\)\})\b.*/g) ?? []).map((m) => name + ': ' + m),
    );
    expect(grabs).toEqual([]);
    expect(source.find((f) => f.name.endsWith('PlayerCard.tsx'))!.text).not.toMatch(/firstRef/);
  });
});
