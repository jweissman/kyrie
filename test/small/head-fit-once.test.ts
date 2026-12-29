import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HeadWatch } from '../../web/reader/stage/head-watch';
import { HeadYield } from '../../web/reader/stage/head-yield';

// The place's head is fitted once for a page (OR-12923). An observer says each part's size as it is first asked for it,
// changed or not, and every fit had been made again for that, a quarter of an act's settling at 390 with what each of
// its measures cost: written on the page, each had the whole page styled again before the next was read. The browser's
// own reading of it is test/input-answered-browser's.
describe('the head of a page', () => {
  const kept = { size: globalThis.ResizeObserver, change: globalThis.MutationObserver };
  let sized: () => void = () => undefined, stands = 'as drawn', fits = 0;
  // An observer that says nothing of itself: the test says when, for the sizes.
  const observer = (heard: (said: () => void) => void) => function Observer(said: () => void) {
    heard(said);
    return { observe: () => undefined, disconnect: () => undefined };
  };
  beforeEach(() => {
    fits = 0; stands = 'as drawn';
    globalThis.ResizeObserver = observer(said => { sized = said; }) as unknown as typeof ResizeObserver;
    globalThis.MutationObserver = observer(() => undefined) as unknown as typeof MutationObserver;
  });
  afterEach(() => { globalThis.ResizeObserver = kept.size; globalThis.MutationObserver = kept.change; });
  it('is fitted once where the sizes first said are those it was fitted to, and again where one has changed', () => {
    const page = { querySelectorAll: () => [] } as unknown as HTMLElement;
    const watch = new HeadWatch(page, () => { fits++; return stands; }, () => stands);
    sized();
    expect(fits).toBe(1);
    stands = 'a paragraph longer';
    sized(); sized();
    expect(fits).toBe(2);
    expect(watch.el).toBe(page);
  });
  it('has each measure of a fit kept by the part it is written on, never handed down to all within it', () => {
    const at = join(import.meta.dir, '../../web/reader'), css = readFileSync(join(at, 'rest.css'), 'utf8');
    const written = readFileSync(join(at, 'stage/head-yield.ts'), 'utf8').match(/(?<=write\(\w+, ')--[\w-]+/g) ?? [];
    // The one the page is told: the rail's foot.
    const page = new Set(['--rail-foot']);
    const measures = [...new Set(written)].filter(name => !page.has(name)).sort();
    expect(measures).toEqual(['--bar-now', '--head-h', '--head-w', '--need', '--told-high']);
    for (const name of measures) { expect(css).toContain(`@property ${name} { syntax: '*'; inherits: false; }`); }
  });
  // Told the page, it was handed down to everything in it, and a new place's page was styled whole twice over for it.
  it('has the height of its bar told to those who stand by it, and never to the page', () => {
    const at = join(import.meta.dir, '../../web/reader');
    const parts = [0, 1].map(() => ({ style: new Map<string, string>() }));
    const styled = (part: { style: Map<string, string> }) => ({ style: {
      getPropertyValue: (name: string) => part.style.get(name) ?? '',
      setProperty: (name: string, value: string) => { part.style.set(name, value); },
      removeProperty: (name: string) => { part.style.delete(name); } } });
    const page = { style: new Map<string, string>() }, bar = { getBoundingClientRect: () => ({ height: 118.4 }) };
    const by = parts.map(styled);
    HeadYield.fit({ ...styled(page), dataset: {}, querySelectorAll: () => by,
      querySelector: (of: string) => of === '.world-bar' ? bar : null } as unknown as HTMLElement);
    expect(parts.map(p => [...p.style])).toEqual([[['--bar-now', '119px']], [['--bar-now', '119px']]]);
    expect([...page.style]).toEqual([]);
    for (const sheet of ['rest.css', 'scale.css']) { expect(readFileSync(join(at, sheet), 'utf8')).not.toContain('--bar-h'); }
  });
  // How tall the telling stands had been written as --told, the name of the book face, and every font under it that
  // asked for the face was refused (OR-12925).
  it('writes no measure under the name of a face', () => {
    const at = join(import.meta.dir, '../../web/reader'), faces = readFileSync(join(at, 'foundations.css'), 'utf8');
    const written = readFileSync(join(at, 'stage/head-yield.ts'), 'utf8').match(/(?<=write\([\w.]+, ')--[\w-]+/g) ?? [];
    expect(written.length).toBeGreaterThan(4);
    expect(written.filter(name => new RegExp(`${name}:`).test(faces))).toEqual([]);
  });
});
