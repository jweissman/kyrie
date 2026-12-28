import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { FightRefresh } from '../../web/reader/fight-refresh';
import { PressGuard } from '../../web/reader/press-guard';
import type { Frame } from '../../src/creation/protocol';

// A press made as a fight going on by itself ends does not go on from it (OR-12812; impatient-presser-v3-8, P44: an
// Enter for "Pause combat", the page's one row, took "Go on" in its place, and how the revenant was beaten was never
// seen). Held where every press of either page comes first, the hand's and the keys', for as long as it takes to see
// that the page is another.
type Heard = (e: object) => void;
const heard = new Map<string, Heard>(), was = { window: globalThis.window, document: globalThis.document,
  clock: PressGuard.clock };
let now = 0;
const made = (kind: string, key = ''): boolean => {
  let reaches = true;
  const drop = () => { reaches = false; };
  heard.get(kind)!({ key, preventDefault: () => undefined, stopPropagation: drop, stopImmediatePropagation: drop });
  return reaches;
};
const click = (): boolean => { made('pointerdown'); return made('click'); };
const frame = (combat: object): Frame => ({ combat }) as unknown as Frame;

describe('a press made as a fight going on by itself ends', () => {
  beforeEach(() => {
    Object.assign(globalThis, { document: { documentElement: { dataset: {} } },
      window: { addEventListener: (kind: string, on: Heard) => { heard.set(kind, on); }, setTimeout: () => 0 } });
    now = 10_000; PressGuard.clock = () => now;
    PressGuard.attach(() => 'the end');
  });
  afterEach(() => {
    PressGuard.clock = was.clock; heard.clear();
    Object.assign(globalThis, { window: was.window, document: was.document });
  });
  it('does nothing for a moment, by the keys or the hand; and then is taken', () => {
    expect([made('keydown', 'Enter'), click()]).toEqual([true, true]);
    PressGuard.cameUnasked();
    now += PressGuard.moment - 1;
    expect(['Enter', ' ', '1', 'Escape'].map(k => made('keydown', k))).toEqual([false, false, false, false]);
    expect(click()).toBe(false);
    // The light is moved and the page read all the same.
    expect(['ArrowDown', 'PageDown', 'a'].map(k => made('keydown', k))).toEqual([true, true, true]);
    now += 1;
    expect([made('keydown', 'Enter'), click()]).toEqual([true, true]);
  });
  it('is of a fight that ended unasked, and of no end a press brought', () => {
    const running = frame({ time: { beat: 3, running: true } }), asked = frame({ time: { beat: 3 } });
    const over = frame({ outcome: 'won' });
    expect([FightRefresh.endedUnasked(running, over), FightRefresh.endedUnasked(running, asked),
      FightRefresh.endedUnasked(asked, over), FightRefresh.endedUnasked(over, over),
      FightRefresh.endedUnasked(undefined, over)]).toEqual([true, false, false, false, false]);
  });
});
