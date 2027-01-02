import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// A spear in the air: whose, which way, how far it has yet to go; or, where it has come down, where it stands.
interface Spear { by: Body; at: Place; way: Place; left: number }

// The spears of captains, once they are thrown (OR-14394): each goes straight, harms whoever is in its way, and stands
// in the floor where it comes down, until whoever threw it has it again.
export class HallSpears {
  // How far one goes in a second, and how near its way somebody is whom it strikes, past their own width, in squares.
  private static readonly pace = 17;
  private static readonly wide = 0.15;
  private readonly all = new Map<Body, Spear>();
  constructor(private readonly nerves: Nerves) {}
  has(foe: Body): boolean { return !this.all.has(foe); }
  // Where the spear of one stands, once it does.
  stands(foe: Body): Place | undefined {
    const one = this.all.get(foe);
    return one && one.left <= 0 ? one.at : undefined;
  }
  // Thrown so far one way, or as far as there is nothing in between.
  flings(by: Body, way: Place, far: number): void {
    const { nerves: { ground, say } } = this, [x, y] = by.at, step = 0.5;
    let goes = step;
    while (goes < far && ground.clear([x, y], [x + way[0] * (goes + step), y + way[1] * (goes + step)])) { goes += step; }
    this.all.set(by, { by, at: by.at, way, left: goes });
    say({ kind: 'flings', who: by.fighter.id, at: by.at, to: [x + way[0] * goes, y + way[1] * goes],
      lasts: goes / HallSpears.pace });
  }
  takes(foe: Body): void {
    this.all.delete(foe);
    this.nerves.say({ kind: 'arms', who: foe.fighter.id });
  }
  on(): void {
    const { nerves: { those, strikes } } = this;
    for (const spear of this.all.values()) {
      if (spear.left <= 0) { continue; }
      const by = Math.min(spear.left, HallSpears.pace / HallClock.ticks), from = spear.at;
      spear.at = [from[0] + spear.way[0] * by, from[1] + spear.way[1] * by];
      spear.left = spear.left - by < 1e-6 ? 0 : spear.left - by;
      const met = those().find(one => HallSpace.past(from, spear.at, one.at) <= one.round + HallSpears.wide);
      // It goes no further than whoever it meets, and falls by them.
      if (met) { spear.left = 0; strikes(spear.by, met); }
    }
  }
}
