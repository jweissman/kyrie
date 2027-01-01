import type { Point } from 'kyr-cartographer';
import { Ward, type Warding } from '../../effects/spells/ward';
import { WardThrown, type Thrown } from '../../effects/spells/ward-thrown';
import { FireParts as F } from '../../effects/spells/fire-parts';

// All that a shield took, going out again: from where, how far, which way the first of its panes is, and since when.
interface Given { key: string; at: Point; far: number; way: number; since: number }

// What a shield of force gives back (DR-735, OR-14348): each blow, as a light that it throws at whoever struck it; and
// at its end all of them at once, as a ring of panes that go out and break.
export class HallGiven {
  // large: how many times their size they are at first and at the last. panes: how many go out; breaks: after how many
  // seconds they have come as far as they go, and burst.
  private static readonly ring = { panes: 12, breaks: 0.4, first: 0.56, large: [1.15, 1.75] } as const;
  // Of many that strike at once, so many are seen.
  private static readonly most = 12;
  private all: Thrown[] = [];
  private rings: Given[] = [];
  private many = 0;
  clear(): void { [this.all, this.rings] = [[], []]; }
  throws(from: Point, to: Point): void {
    this.all = [...this.all.slice(1 - HallGiven.most), { key: `given/${++this.many}`, from, to, since: 0 }];
  }
  bursts(at: Point, far: number, way: number): void {
    this.rings.push({ key: `given/${++this.many}`, at, far, way, since: 0 });
  }
  on(ms: number): void {
    for (const one of [...this.all, ...this.rings]) { one.since += ms / 1000; }
    this.all = this.all.filter(one => one.since < WardThrown.lasts(one));
    this.rings = this.rings.filter(r => r.since < HallGiven.ring.breaks + Ward.lasts.breaks);
  }
  thrown(still: boolean): Thrown[] { return still ? this.all.map(one => ({ ...one, still })) : this.all; }
  panes(still: boolean): Warding[] { return this.rings.flatMap(r => this.ringed(r, still)); }
  private ringed({ key, at, far, way, since }: Given, still: boolean): Warding[] {
    const { panes, breaks, first, large: [least, most] } = HallGiven.ring, over = since - breaks;
    const part = still ? 0.6 : F.nears(since, 7), out = (far - first) * part;
    const large = least + (most - least) * part;
    return Array.from({ length: panes }, (_, i): Warding => {
      const turn = way + i * 2 * Math.PI / panes, off: Point = [Math.cos(turn), Math.sin(turn)];
      return { key: `${key}/${i}`, at, off, faces: Ward.faces(turn), out, large, clear: 0.9, worn: 0, rungs: [],
        rises: still ? 1 : Math.min(1, since * (i % 2 ? 9 : 30)),
        ...still ? { strong: Math.max(0, 1 - since / breaks) } : over > 0 && { broke: over } };
    });
  }
}
