import type { Point } from 'kyr-cartographer';
import { HallOrbs } from '../../../src/survival/hall-orbs';
import { HallClock } from '../../../src/survival/hall-clock';
import { HallParts, type BoltParts } from '../../../src/survival/hall-parts';
import type { Aloft } from './hall-arc';

// The missiles that go round whoever plays (HallOrbs), each as the head of a bolt with the last of its way after it:
// they go on between the ticks as they went in the last. What each has come out to is how long it has been there.
export class HallOrbiting {
  private turns: readonly number[] = [];
  private since = 0;
  private tick = -1;
  private come: number[] = [];
  // What is on them, which is their shape: known by the last that flew.
  parts: BoltParts = { ...HallParts.none, seeking: 1 };
  static readonly up = 0.75;
  // How long one takes to come out from the hand, in milliseconds; how much of a turn is seen after each, in how many
  // parts.
  private static readonly is = { comes: 320, tail: 0.13, parts: 7 } as const;
  on(ms: number, you?: { tick: number; orbs: readonly number[] }): void {
    this.since = you && you.tick !== this.tick ? 0 : Math.min(this.since + ms, 2000 / HallClock.ticks);
    [this.turns, this.tick] = [you?.orbs ?? [], you?.tick ?? -1];
    this.come = this.turns.map((_, i) => (this.come[i] ?? 0) + ms);
  }
  clear(): void { [this.turns, this.come] = [[], []]; }
  // Each, from the end of its tail to its head.
  seen([x, y]: Point, still: boolean): Aloft[][] {
    const { comes, tail, parts } = HallOrbiting.is, { round, out } = HallOrbs.is;
    return this.turns.map((turn, i) => {
      const now = turn + (still ? 0 : this.since / 1000 * round), far = out * Math.min(1, this.come[i]! / comes);
      return Array.from({ length: parts }, (_, n): Aloft => {
        const way = (now - tail * (1 - n / (parts - 1))) * 2 * Math.PI;
        return { at: [x + Math.cos(way) * far, y + Math.sin(way) * far], up: HallOrbiting.up };
      });
    });
  }
}
