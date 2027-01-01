import type { Point } from 'kyr-cartographer';

// A blow as it is weighed: how many points it took and how great a part of all that whoever took it can have; whether
// they fell by it; with what it was struck, and which way it went, a length of one or none. Any record of a blow has
// these (HallHarms), of a fight by turns as well as of the hall.
export interface Weighed { harm: number; share: number; kills: boolean; with: string; way: Point }

// How heavy a blow is felt to be by whoever looks on (DR-733, OR-14360): time stands still for a moment, and the view
// is shaken by its weight, along the way that it went. All that are struck in one moment are one blow, a small one is
// none, and no two stop time within a third of a second of one another. It keeps no clock but what it is told, and the
// rules know nothing of it.
export class BlowFelt {
  // What weighs more than its harm tells, by what it is struck with, and only where enough is struck by it.
  private static readonly more: Readonly<Record<string, number>> = { fireball: 0.4, thrown: 0.1 };
  // From how many points on a blow is heavy, and from how many as heavy as can be.
  private static readonly points = { least: 12, most: 60 } as const;
  // The least that is felt at all.
  private static readonly least = 0.12;
  // For how long time stops, in milliseconds, for the lightest of them and the heaviest; and from one stop to the next.
  private static readonly stops = { least: 40, more: 50, rests: 340 } as const;
  // How far the view is shaken, in points of the page; for how long, in milliseconds; and how fast to and fro.
  private static readonly shakes = { least: 4, more: 14, lasts: 190, longer: 200, each: 62 } as const;
  private now: Weighed[] = [];
  private felt?: { weight: number; way: Point; since: number };
  private since = Infinity;
  private stopped = 0;
  clear(): void { [this.now, this.felt, this.since, this.stopped] = [[], undefined, Infinity, 0]; }
  // One blow more of this moment.
  struck(blow: Weighed): void { this.now.push(blow); }
  // How heavy those are that were struck at once, from 0 to 1.
  static weight(all: readonly Weighed[]): number {
    const { least, most } = this.points, whole = all.reduce((sum, b) => sum + b.harm, 0);
    // One that takes the half of all that somebody great can have is heavy, however many points that is.
    const deep = all.reduce((far, b) => b.harm >= 6 ? Math.max(far, b.share - 0.25) : far, 0);
    const by = Math.max(0, whole - least) / (most - least), 
      more = all.reduce((far, b) => Math.max(far, this.more[b.with] ?? 0), 0);
    return Math.min(1, by + deep * 0.5 + (by > 0 ? more : 0));
  }
  // One that is weighed already, as a club that comes down.
  feels(weight: number, way: Point = [0, 0]): void {
    const { rests, least, more } = BlowFelt.stops;
    if (weight < BlowFelt.least) { return; }
    if (!this.felt || weight >= this.felt.weight * this.left(this.felt)) { this.felt = { weight, way, since: 0 }; }
    if (this.since >= rests) { [this.stopped, this.since] = [least + more * weight, 0]; }
  }
  // So many milliseconds of the page's own time on; once in a frame, after all its blows.
  on(ms: number): void {
    this.since += ms;
    this.stopped = Math.max(0, this.stopped - ms);
    if (this.felt) { this.felt.since += ms; }
    const all = this.now.splice(0);
    if (!all.length) { return; }
    const [x, y] = all.reduce(([a, b], { way }) => [a + way[0], b + way[1]] as const, [0, 0] as Point);
    const far = Math.hypot(x, y) / all.length;
    // Out from a middle it goes no one way.
    this.feels(BlowFelt.weight(all), far > 0.4 ? [x / far / all.length, y / far / all.length] : [0, 0]);
  }
  // Whether time stands still just now.
  get held(): boolean { return this.stopped > 0; }
  private left({ since, weight }: { since: number; weight: number }): number {
    const { lasts, longer } = BlowFelt.shakes;
    return Math.max(0, 1 - since / (lasts + longer * weight)) ** 2;
  }
  // How far the view is out of its place, in points of the page: first the way of the blow, and then to and fro, less
  // and less.
  shaken(): Point {
    const { felt } = this, { least, more, each } = BlowFelt.shakes;
    if (!felt) { return [0, 0]; }
    const { weight, way: [x, y], since } = felt, far = (least + more * weight) * this.left(felt);
    const on = Math.cos(since / each * Math.PI), aside = Math.sin(since / each * 2.3) * (x || y ? 0.35 : 0.8);
    return x || y ? [(x * on - y * aside) * far, (y * on + x * aside) * far] : [aside * far, on * far];
  }
}
