import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Bolt, Happening, Place, Signature, Skins } from './hall-types';
import { HallWave } from './hall-wave';

// What it asks of the shots and of the fight: a name for what strikes; whom one can see from a place and no further
// off than so many squares, the nearest first, or whoever is there, seen or not; to be told; to have the rules settle
// what it does to somebody; that it has come to a place; and to have somebody lit, chilled, thrown a way, or drawn
// along the floor.
export interface Novas { names(): number; near(at: Place, reach: number): readonly Body[];
  about(at: Place, reach: number): readonly Body[]; say(what: Happening): void;
  strikes(bolt: Bolt, foe: Body): void; breaks(at: Place, far: number): void;
  lights(on: Body, when: string): void; chills(on: Body, by: number): void;
  throws(on: Body, way: Place, squares: number): void; draws(on: Body, way: Place, squares: number): void }
// One sphere: from where, how far it will go, whom it has met, and with what part of its force; for how many ticks it
// has gone, which is less than none while it waits.
interface Sphere { id: number; at: Place; far: number; of: Signature; skins: Skins; since: number; met: Set<Body>;
  times: number }
// Cold that is to bite once more; and a sphere that stands, with whom it has thrown back and when.
interface Bites { on: Body; at: number }
interface Wall { at: Place; wide: number; until: number; met: Map<Body, number> }

// The nova (DR-750, OR-14414): one sphere that grows out of whoever lets it go, through everybody, and harms and throws
// each of them as its skin passes them; no pillar or wall hides them. What is stacked on it is done by that same skin:
// fire lights, cold slows and then freezes, lightning leaps on from its edge to those it did not come to.
export class HallNova {
  // How far cold goes into one as it passes, and once more so many seconds after.
  private static readonly cold = { first: 1.6, then: 1.5, after: 0.7 } as const;
  // From how many at its edge it leaps, how many times from each, and how far.
  private static readonly leaps = { from: 6, times: 2, far: 4.5 } as const;
  // How near one is brought that is drawn in, and the furthest anybody is; and how often a wall throws the same one, in
  // seconds, and how far.
  private static readonly draws = { to: 1.5, most: 5 } as const;
  private static readonly wall = { every: 0.5, back: 1.7, thick: 0.75 } as const;
  private spheres: Sphere[] = [];
  private walls: Wall[] = [];
  private bites: Bites[] = [];
  private tick = 0;
  constructor(private readonly fight: Novas) {}
  private static ticks(seconds: number): number { return Math.round(seconds * HallClock.ticks); }
  signed(of: Signature, at: Place, skins: Skins): void {
    const { draws, follows } = HallWave.is, { far, times = 1 } = of, { ticks } = HallNova;
    this.sends({ at, far, of, skins, times, since: skins.goes === 'draws' ? -ticks(draws) : 0 });
    if (skins.goes === 'draws') { this.drawn(at, far); }
    if (skins.goes === 'follows') {
      this.sends({ at, far: far * 0.9, of, skins, times: Math.max(1, Math.floor(times / 2)), since: -ticks(follows) });
    }
  }
  private sends(one: Omit<Sphere, 'id' | 'met'>): void {
    const { at, far, skins, since } = one, id = this.fight.names();
    this.spheres.push({ ...one, id, met: new Set() });
    this.fight.say({ kind: 'novas', nova: id, at, far, after: -since / HallClock.ticks, skins });
  }
  // All in its reach are brought near, before it goes.
  private drawn(at: Place, far: number): void {
    const { to, most } = HallNova.draws;
    for (const foe of this.fight.about(at, far)) {
      const off = HallSpace.far(at, foe.at) - to;
      if (off > 0.5) { this.fight.draws(foe, HallSpace.way(foe.at, at), Math.min(most, off)); }
    }
  }
  on(): void {
    this.tick++;
    for (const one of this.spheres) { this.grows(one); }
    this.spheres = this.spheres.filter(s => s.since < HallNova.ticks(HallWave.lasts(s.far)));
    for (const { on } of this.bites.filter(b => b.at === this.tick)) { this.fight.chills(on, HallNova.cold.then); }
    this.bites = this.bites.filter(b => b.at > this.tick);
    this.walls = this.walls.filter(w => w.until > this.tick);
    for (const wall of this.walls) { this.holds(wall); }
  }
  // It is a tick further out, and meets whoever it has come to since the last.
  private grows(one: Sphere): void {
    const { fight } = this, { at, far, of, skins, met } = one, lasts = HallNova.ticks(HallWave.lasts(far));
    if (++one.since <= 0) { return; }
    const wide = HallWave.wide(one.since / lasts, far), was = HallWave.wide((one.since - 1) / lasts, far);
    fight.breaks(at, wide);
    if (skins.goes === 'stands' && was < HallWave.is.wall && wide >= HallWave.is.wall) {
      const until = this.tick + HallNova.ticks(HallWave.is.stands);
      this.walls.push({ at, wide: HallWave.is.wall, until, met: new Map() });
    }
    for (const foe of fight.about(at, far)) {
      if (met.has(foe) || HallWave.to([foe.at[0] - at[0], foe.at[1] - at[1]]) - foe.round > wide) { continue; }
      met.add(foe);
      // The nearer, the further it throws them.
      this.strikes(one, foe, { way: HallSpace.way(at, foe.at), back: (of.back ?? 0) * (1.25 - 0.5 * wide / far) });
    }
    if (one.since >= lasts && skins.all.includes('lightning')) { this.leaps(one); }
  }
  private strikes({ of: { ability }, skins: { all }, times }: Sphere, foe: Body,
    { way, back }: { way: Place; back: number }): void {
    const { fight } = this, bolt = fight.names();
    fight.say({ kind: 'passes', bolt, on: foe.fighter.id, at: foe.at });
    fight.strikes({ id: bolt, ability, at: foe.at, left: 0, pace: 0, times, back, toward: way }, foe);
    if (all.includes('fire')) { fight.lights(foe, `nova:${bolt}`); }
    if (all.includes('cold')) {
      const { first, after } = HallNova.cold;
      fight.chills(foe, first);
      this.bites.push({ on: foe, at: this.tick + HallNova.ticks(after) });
    }
  }
  // From those that it met the furthest out, to whoever is near them that it did not come to, and from there once more.
  private leaps(one: Sphere): void {
    const { fight } = this, { from, times, far } = HallNova.leaps, { at, met } = one;
    let edge = [...met].sort((a, b) => HallSpace.far(b.at, at) - HallSpace.far(a.at, at)).slice(0, from).map(f => f.at);
    for (let n = 0; n < times; n++) {
      edge = edge.flatMap(off => {
        const next = fight.near(off, far).find(f => !met.has(f));
        if (!next) { return []; }
        met.add(next);
        fight.say({ kind: 'casts', id: fight.names(), ability: 'lightning_bolt', at: off, line: [off, next.at],
          far: 0.5, lasts: 0.45 });
        this.strikes({ ...one, times: 1 }, next, { way: HallSpace.way(off, next.at), back: 0.5 });
        return [next.at];
      });
    }
  }
  // Whoever comes to one that stands is thrown back from it, on whichever side they are.
  private holds({ at, wide, met }: Wall): void {
    const { every, back, thick } = HallNova.wall;
    for (const foe of this.fight.about(at, wide + 1.5)) {
      const off = HallWave.to([foe.at[0] - at[0], foe.at[1] - at[1]]) - wide;
      const since = this.tick - (met.get(foe) ?? -Infinity);
      if (off < -thick || off > foe.round || since < every * HallClock.ticks) { continue; }
      met.set(foe, this.tick);
      this.fight.throws(foe, HallSpace.way(at, foe.at), back);
    }
  }
}
