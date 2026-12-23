import type { HeadParts } from './head-drafts';

// The heads made (HeadDrafts) as the text they are kept and shipped as: what several of them declare alike, the shared
// rules' values and kinds each was compiled with, written once and named by its number wherever a head has it. Whole
// it is 1.6 MB; with each head's own copy of those it had been four.
type Listed = Record<'entities' | 'initial', unknown[]>;
interface Written { shared: unknown[]; heads: HeadParts }
export class HeadsText {
  private static readonly lists = ['entities', 'initial'] as const;
  static of(heads: HeadParts): string {
    const parts = Object.values(heads), times = new Map<string, number>();
    for (const x of parts.flatMap(p => this.lists.flatMap(l => p.lists[l] as unknown[]))) {
      const text = JSON.stringify(x);
      times.set(text, (times.get(text) ?? 0) + 1);
    }
    const shared = [...times].flatMap(([text, n]) => n > 1 ? [text] : []);
    const at = new Map(shared.map((text, i) => [text, i]));
    const written = JSON.stringify({ shared: shared.map(text => JSON.parse(text) as unknown),
      heads: this.with(heads, x => at.get(JSON.stringify(x)) ?? x) });
    // In characters of one byte each: a page holds the text as long as it is open, and the one curled apostrophe in it
    // had made every other two.
    return written.replace(/[^\0-\xff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  }
  // Read afresh, so that what a world is given is its own.
  static read(text: string): HeadParts {
    const { shared, heads } = JSON.parse(text) as Written;
    return this.with(heads, x => typeof x === 'number' ? shared[x] : x);
  }
  private static with(heads: HeadParts, put: (x: unknown) => unknown): HeadParts {
    return Object.fromEntries(Object.entries(heads).map(([id, p]) => {
      const lists = p.lists as unknown as Listed;
      return [id, { ...p, lists: { ...p.lists, entities: lists.entities.map(put), initial: lists.initial.map(put) } as
        unknown as typeof p.lists }];
    }));
  }
}
