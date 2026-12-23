import { describe, expect, it } from 'bun:test';
import { World } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// An act costs what the place holds, never what the life has been through (OR-9214: the owner's session of 21 December
// had slowed by its quarters, 55 to 219 ms). Six days of waiting in one yard, an hour at a time, each hour's act and
// the page after it read whole, counted by what is asked of the world rather than by the clock: the sixth day asks no
// more than the second.
const yard = `Place longyard "the long yard" is room at 0, 0 outdoors.
  Thing gate "the gate" at longyard { State fast "The gate is made fast.". State loose "The gate stands loose.".
    Change push "Push the gate" from fast to loose. }
  Person keeper "Huw" at longyard { Role "the yard's keeper". Peaceable. }
  Company party "You" of 1 at longyard. Goal false.`;
type Read = (...a: unknown[]) => unknown;
class Asked {
  static n = 0;
  // Every method of the world counted while f runs, each call one.
  static async during(f: () => Promise<unknown>): Promise<number> {
    const on = World.prototype as unknown as Record<string, Read>, was = new Map<string, Read>();
    for (const name of Object.getOwnPropertyNames(on)) {
      const d = Object.getOwnPropertyDescriptor(on, name)!;
      if (name === 'constructor' || typeof d.value !== 'function') { continue; }
      const read = d.value as Read;
      was.set(name, read);
      on[name] = function (this: unknown, ...a: unknown[]) { Asked.n++; return read.apply(this, a); };
    }
    this.n = 0;
    try { await f(); } finally { for (const [name, read] of was) { on[name] = read; } }
    return this.n;
  }
}
describe('a long life', () => {
  it('asks no more of the world for an act and its page on the sixth day than on the second', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['discovery', 'probing', 'needs', 'inhabitants', 'minds'] });
    const day = async () => { for (let h = 0; h < 24; h++) { await t.perform('wait_hour'); } };
    const days: number[] = [];
    for (let d = 1; d <= 6; d++) { days.push(await Asked.during(day)); }
    console.log(`  asked of the world by a day of 24 acts and their pages: ${days.join(', ')}`);
    expect(days[1]).toBeGreaterThan(0);
    expect(days[5]! / days[1]!).toBeLessThan(1.02);
  }, 20000);
});
