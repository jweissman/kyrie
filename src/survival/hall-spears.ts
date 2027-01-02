import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// A spear in the air: whose, which way, how far it has yet to go; or, where it has come down, where it stands.
interface Spear { by: Body; at: Place; way: Place; left: number }

// The spears of captains, once they are thrown (OR-14394): each goes straight, harms whoever is in its way, and stands
// in the floor where it comes down, until whoever threw it has it again.
export class HallSpears {
  // How far one goes in a second; how near its way somebody is whom it strikes, past their own width; and how wide the
  // floor is that it stands in, all in squares.
  static readonly pace = 17;
  private static readonly wide = 0.15;
  private static readonly foot = 0.3;
  private static readonly step = 0.5;
  private readonly all = new Map<Body, Spear>();
  constructor(private readonly nerves: Nerves) {}
  has(foe: Body): boolean { return !this.all.has(foe); }
  // Where the spear of one stands, once it does.
  stands(foe: Body): Place | undefined {
    const one = this.all.get(foe);
    return one && one.left <= 0 ? one.at : undefined;
  }
  private static on([x, y]: Place, [dx, dy]: Place, far: number): Place { return [x + dx * far, y + dy * far]; }
  // Thrown so far one way, or as far as there is nothing in between and it has a floor to stand in.
  flings(by: Body, way: Place, far: number): void {
    const { nerves: { ground, say } } = this, { step, foot, pace, on: at } = HallSpears, from = by.at;
    let goes = step;
    while (goes < far && ground.clear(from, at(from, way, goes + step))) { goes += step; }
    let to = at(from, way, goes);
    while (goes > step && HallSpace.far(ground.stood(to, foot), to) > 0.05) { to = at(from, way, goes -= step); }
    this.all.set(by, { by, at: by.at, way, left: goes });
    HallSpears.thrown(by, true);
    say({ kind: 'flings', who: by.fighter.id, at: from, to, lasts: goes / pace });
  }
  takes(foe: Body): void {
    this.all.delete(foe);
    HallSpears.thrown(foe, false);
    this.nerves.say({ kind: 'arms', who: foe.fighter.id });
  }
  // To the rules it is a shaft while it is out of the hand, which their ward against those stops.
  private static thrown({ fighter: { equipment } }: Body, missile: boolean): void {
    if (equipment?.weapon) { equipment.weapon = { ...equipment.weapon, missile }; }
  }
  on(): void {
    const { nerves: { those, strikes, hangs } } = this;
    for (const spear of this.all.values()) {
      if (spear.left <= 0) { continue; }
      const by = Math.min(spear.left, HallSpears.pace / HallClock.ticks), from = spear.at;
      spear.at = HallSpears.on(from, spear.way, by);
      spear.left = spear.left - by < 1e-6 ? 0 : spear.left - by;
      // A ward against what is shot stops it in the air, and it drops there.
      const hung = hangs(spear.by, from, spear.at);
      const met = hung ? undefined : those().find(one => HallSpace.past(from, spear.at, one.at) <= one.round
        + HallSpears.wide);
      if (!hung && !met) { continue; }
      // It goes no further than whoever it meets, and falls by them.
      [spear.at, spear.left] = [this.falls(hung ?? spear.at), 0];
      this.nerves.say({ kind: 'sticks', who: spear.by.fighter.id, at: spear.at });
      if (met) { strikes(spear.by, met); }
    }
  }
  private falls(at: Place): Place { return this.nerves.ground.stood(at, HallSpears.foot); }
}
