import type { Point } from 'kyr-cartographer';
import type { Harms } from '../../../src/survival/hall-types';

// A blow as it is seen: where, on whom and with what; which way it went, a length of one; how many points it took; how
// hard it was, as a part of what whoever took it had (hard), and of all that they can have (share), each from 0 to 1;
// whether they fell by it; whether it is the last still to land of bolts that were loosed together; how many
// milliseconds since; and met, where on them it came, of what flies.
export interface Dealt { id: number; who: string; at: Point; way: Point; with: string; harm: number; hard: number;
  share: number; kills: boolean; last: boolean; since: number; met?: { at: Point; up: number } }

// The blows of the last moments, each from when it is seen to tell, for whoever draws light and bits of them
// (OR-14333): they stay a while after whoever was struck has gone.
export class HallBlowsSeen {
  all: Dealt[] = [];
  // How long one is kept, in milliseconds.
  private static readonly kept = 1500;
  private many = 0;
  clear(): void { this.all = []; }
  // A record without a way, as a wound's, is of a blow that went nowhere.
  add({ who, with: what, harm, had, most, kills, way = [0, 0] }: Harms, at: Point, last = false,
    met?: Dealt['met']): Dealt {
    const dealt = { id: ++this.many, who, at, way, with: what, harm, hard: harm / (had || 1),
      share: Math.min(1, harm / (most || 1)), kills, last, since: 0, ...met && { met } };
    this.all.push(dealt);
    return dealt;
  }
  on(ms: number): void {
    for (const one of this.all) { one.since += ms; }
    this.all = this.all.filter(one => one.since < HallBlowsSeen.kept);
  }
}
