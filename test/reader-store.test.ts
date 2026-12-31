import { describe, expect, it } from 'bun:test';
import { ReaderStore } from '../web/reader/reader-store';

// A browser's storage, with a quota (as the browser's own: a few megabytes for the whole origin).
class Quota {
  readonly items = new Map<string, string>();
  constructor(private readonly room: number) {}
  getItem(k: string): string | null { return this.items.get(k) ?? null; }
  setItem(k: string, v: string) {
    const used = [...this.items].reduce((n, [key, val]) => n + (key === k ? 0 : key.length + val.length), 0);
    if (used + k.length + v.length > this.room) { throw new Error('QuotaExceededError'); }
    this.items.set(k, v);
  }
  removeItem(k: string) { this.items.delete(k); }
}
const summary = (where: string) => ({ title: 'Kyr', where, when: 'Day 1', company: 'Wenna' });

// The architecture review of 26 October (N1): three separate writes, the world first, could leave a new world beside an
// old state and a summary naming neither, and the game could not be opened again; and nobody said so.
describe('the game kept in the browser', () => {
  it('is kept whole when a write fails part-way, as it was last kept', () => {
    const storage = new Quota(5_000);
    (globalThis as { localStorage?: unknown }).localStorage = storage;
    expect(ReaderStore.write('state one', summary('the green'), { key: 'W1', text: 'world one' })).toBeTruthy();
    expect(ReaderStore.write('state two', summary('the yard'))).toBeTruthy();
    // A world too big for what is left: the write fails, and says so by keeping nothing.
    expect(ReaderStore.write('state three', summary('the crest'), { key: 'W2', text: 'x'.repeat(9_000) })).toBeUndefined();
    const kept = ReaderStore.read()!;
    expect([kept.text, kept.world, kept.where]).toEqual(['state two', 'world one', 'the yard']);
    // What the failed write left is let go by the next that succeeds, and the world kept beside the state is its own.
    expect(ReaderStore.write('state four', summary('the crest'), { key: 'W3', text: 'world three' })).toBeTruthy();
    expect([ReaderStore.read()!.text, ReaderStore.read()!.world]).toEqual(['state four', 'world three']);
    expect([...storage.items.keys()].filter(k => k.startsWith('kyrie.mono.world')).length).toBe(1);
  });
  // A new world that fits only in place of the old (a country with its standing scenarios, three megabytes, drawn
  // again as the company went on: two did not fit, and nothing more was kept, at 390 by 844).
  it('keeps a new world in place of the old where the two do not fit together', () => {
    const storage = new Quota(5_000);
    (globalThis as { localStorage?: unknown }).localStorage = storage;
    expect(ReaderStore.write('state one', summary('the green'), { key: 'W1', text: 'a'.repeat(3_000) })).toBeTruthy();
    expect(ReaderStore.write('state two', summary('the cellar'), { key: 'W2', text: 'b'.repeat(3_000) })).toBeTruthy();
    const kept = ReaderStore.read()!;
    expect([kept.text, kept.world?.charAt(0), kept.where]).toEqual(['state two', 'b', 'the cellar']);
    expect([...storage.items.keys()].filter(k => k.startsWith('kyrie.mono.world')).length).toBe(1);
  });
  it('opens a game kept before slots, and carries it into them', () => {
    const storage = new Quota(10_000);
    (globalThis as { localStorage?: unknown }).localStorage = storage;
    storage.setItem('kyrie.mono.v1', 'old state');
    storage.setItem('kyrie.mono.world', 'W0\nold world');
    storage.setItem('kyrie.mono.v1.summary', JSON.stringify({ ...summary('the quay'), world: 'W0' }));
    expect([ReaderStore.read()!.text, ReaderStore.read()!.world]).toEqual(['old state', 'old world']);
    expect(ReaderStore.write('new state', summary('the quay'))).toBeTruthy();
    expect([ReaderStore.read()!.text, ReaderStore.read()!.world]).toEqual(['new state', 'old world']);
    expect(storage.getItem('kyrie.mono.v1')).toBeNull();
  });
  // What was done since the game was kept (LifeNotes, OR-13909): kept beside it until it is kept with that in it.
  it('keeps what was done since beside the game, alone where none is kept yet, and lets it go once one is', () => {
    const storage = new Quota(10_000);
    (globalThis as { localStorage?: unknown }).localStorage = storage;
    const said = () => { const s = ReaderStore.read(); return s && [s.text, s.noted, s.where]; };
    expect(ReaderStore.note('gone out', summary('the green'))).toBeTruthy();
    expect(said()).toEqual(['', 'gone out', 'the green']);
    expect(ReaderStore.write('state one', summary('the green'), { key: 'W1', text: 'world one' })).toBeTruthy();
    expect(said()).toEqual(['state one', undefined, 'the green']);
    expect(ReaderStore.note('gone in', summary('the inn'), ReaderStore.read())).toBeTruthy();
    expect([...said()!, ReaderStore.read()!.world]).toEqual(['state one', 'gone in', 'the inn', 'world one']);
    // No room for it: the game is as it was kept, the note before with it.
    expect(ReaderStore.note('x'.repeat(20_000), summary('the yard'))).toBeUndefined();
    expect(said()).toEqual(['state one', 'gone in', 'the inn']);
    ReaderStore.clear();
    expect(ReaderStore.read()).toBeUndefined();
  });
});
