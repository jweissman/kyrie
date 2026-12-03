import { describe, expect, it } from 'bun:test';

// What a module joined and not yet checked holds of the worlds before it (OR-7126): the nearest checked module it was
// joined from, never the chain of those joined between, each a world's lists, which a walk that joins at every step and
// checks at none had kept to its end (the heap a turn kept 921 -> 1980 KB, from 70ed7edf1). Walked in a worker of its
// own (test/support/joined-check-held-worker.ts), its heap its own: in the lane's process, a stale word left by what
// ran before had kept two of the nineteen, whatever JoinedCheck held.
describe('a module joined and not yet checked', () => {
  it('holds the checked module it was joined from, and lets go of those joined between', async () => {
    const worker = new Worker(new URL('../support/joined-check-held-worker.ts', import.meta.url).href);
    const said = await new Promise<{ kept: number; base: boolean }>((done, fail) => {
      worker.onmessage = e => done(e.data as { kept: number; base: boolean });
      worker.onerror = e => fail(new Error(e.message));
    });
    worker.terminate();
    expect(said).toEqual({ kept: 0, base: true });
  });
});
