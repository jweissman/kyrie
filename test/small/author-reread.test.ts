import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { AuthorLink } from '../../web/reader/author-link';
import type { ReaderApp } from '../../web/reader/reader-app';

// The page's half of the author's loop (OR-9994; test/small/author-serve holds the server's): the page asks the
// author's server for its stamp, and when the stamp has moved, the books rebuilt from a changed file, it reads the
// book again under the new stamp and keeps the page as it stands, its book alone replaced. A stamp that has not moved
// reads nothing. The server's answers and the document are stood in for; the watch and the reading are the page's own.
interface Script { src: string; heard: Map<string, () => void>; gone: boolean }
class Served {
  static stamp = '';
  static readonly scripts: Script[] = [];
  static readonly set: unknown[] = [];
  private static readonly was = { document: globalThis.document, fetch: globalThis.fetch };
  static readonly app = { setState: (s: unknown) => { Served.set.push(s); } } as unknown as ReaderApp;
  static stand(): void {
    const made = (): Script & Record<string, unknown> => {
      const heard = new Map<string, () => void>();
      const script = { src: '', heard, gone: false, addEventListener: (on: string, f: () => void) => { heard.set(on, f); },
        remove: () => { script.gone = true; } };
      return script;
    };
    Object.assign(globalThis, { fetch: () => Promise.resolve(new Response(Served.stamp)),
      document: { createElement: made, head: { append: (s: Script) => { Served.scripts.push(s); } } } });
  }
  static leave(): void { Object.assign(globalThis, Served.was, { kyrieBook: undefined }); }
  // One asking of the server's stamp, as the page's interval makes it, answered.
  static async asked(stamp: string): Promise<number> {
    Served.stamp = stamp;
    (AuthorLink as unknown as { watch(app: ReaderApp): void }).watch(Served.app);
    await Bun.sleep(1);
    return Served.scripts.length;
  }
}
beforeAll(() => { Served.stand(); });
afterAll(() => { Served.leave(); });

describe('the page, served by the author\'s server', () => {
  it('reads the book again once when the stamp moves, under the new stamp, the page kept but for its book', async () => {
    expect(await Served.asked('first')).toBe(0);
    expect(await Served.asked('first')).toBe(0);
    expect(await Served.asked('second')).toBe(1);
    expect(await Served.asked('second')).toBe(1);
    const script = Served.scripts[0]!, book = { stamp: 'second' };
    expect(script.src).toBe('encyclopedia/book.js?second');
    // The new content come: the page is given the book as it now is, and nothing else of it is set.
    Object.assign(globalThis, { kyrieBook: book });
    script.heard.get('load')!();
    expect(Served.set).toEqual([{ bookData: book }]);
    expect(script.gone).toBe(true);
  });
});
