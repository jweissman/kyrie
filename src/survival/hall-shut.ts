import { HallClock } from './hall-clock';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// The ball there is: who is in it; which way it goes in a tick; until when it stands; and at which tick each was last
// struck by it.
interface Shut { foe: Body; by: Place; until: number; met: Map<string, number> }

// Resilient Sphere (DR-735, DR-737): the greatest foe near is shut in a whole ball of force, if it does not spring
// clear of it, where it does nothing and nothing is done to it. Whoever plays runs at the ball and it rolls away from
// them, over whoever is in its way, each of whom is struck as hard as the one within it strikes. Then it opens.
export class HallShut implements Stands {
  // How wide the ball is, from its middle; within how many squares one is shut in it; for how many seconds, how long
  // it is to the next, and how long where one has sprung clear; how fast it rolls off, in squares a second, how much
  // of that it keeps in each tick, after a wall and after each that it meets; how slow one harms nobody; and how far
  // each is thrown.
  static readonly is = { round: 1.25, near: 6.5, stands: 11, every: 16, saved: 3, pace: 13, keeps: 0.965, wall: 0.7,
    meets: 0.94, least: 2.5, back: 3.4 } as const;
  private static readonly lays = 'force_sphere';
  private ready = 0;
  private one?: Shut;
  constructor(readonly ability: SpellId, private readonly around: Around) {}
  // Who is in it, and so is out of the fight.
  get shut(): Body | undefined { return this.one?.foe; }
  on(tick: number): void {
    const { one, around } = this;
    if (!one) { if (tick >= this.ready) { this.shuts(tick); } return; }
    if (tick >= one.until || !HallRules.up(one.foe.fighter) || !HallShut.has(one.foe)) { this.opens(); return; }
    this.pushed(one);
    this.rolls(one, tick);
    for (const foe of around.foes()) { this.out(foe, one.foe.at); }
  }
  private static has({ fighter: { statuses } }: Body): boolean { return statuses.some(s => s.id === this.lays); }
  private shuts(tick: number): void {
    const { around, around: { player: { at } } } = this, { near, every, saved, stands, round } = HallShut.is;
    const all = around.foes().filter(f => HallSpace.far(f.at, at) < near && around.ground.clear(at, f.at));
    if (!all.length) { return; }
    const foe = all.reduce((a, b) => b.fighter.maxHp > a.fighter.maxHp ? b : a), { fighter: { id: who } } = foe;
    around.falls(this.ability, foe, { when: String(tick) });
    const held = HallShut.has(foe);
    this.ready = tick + (held ? every : saved) * HallClock.ticks;
    if (!held) { return; }
    delete foe.flung;
    this.one = { foe, by: [0, 0], until: tick + stands * HallClock.ticks, met: new Map() };
    around.say({ kind: 'shuts', who, at: foe.at, far: round, until: this.one.until });
  }
  // By whoever plays, who has come to it.
  private pushed(one: Shut): void {
    const { player: { at, round } } = this.around, { round: wide, pace } = HallShut.is, { foe, by } = one;
    const goes = Math.hypot(...by) * HallClock.ticks > pace * 0.8;
    if (goes || HallSpace.far(at, foe.at) > wide + round + 0.15) { return; }
    const way = HallSpace.way(at, foe.at);
    one.by = [way[0] * pace / HallClock.ticks, way[1] * pace / HallClock.ticks];
    one.met.clear();
    this.around.say({ kind: 'rolls', who: foe.fighter.id, at: foe.at, way });
  }
  private rolls(one: Shut, tick: number): void {
    const { around, around: { ground } } = this, { foe, foe: { at: [x, y] }, by: [dx, dy] } = one;
    const { round, keeps, wall, least, meets, back } = HallShut.is, pace = Math.hypot(dx, dy);
    if (pace * HallClock.ticks < 0.2) { one.by = [0, 0]; return; }
    const to: Place = [x + dx, y + dy], at = ground.stood(to, round), off = HallSpace.far(at, to);
    foe.at = at;
    one.by = [dx * keeps, dy * keeps];
    if (off > pace * 0.3) {
      // Back off the wall, as it came to it.
      const out = HallSpace.way(to, at), into = Math.min(0, dx * out[0] + dy * out[1]);
      one.by = [(dx - 2 * into * out[0]) * wall, (dy - 2 * into * out[1]) * wall];
    }
    if (pace * HallClock.ticks < least) { return; }
    for (const other of around.foes()) {
      const { fighter: { id } } = other;
      if (HallSpace.far(other.at, at) > round + other.round || one.met.has(id)) { continue; }
      one.met.set(id, tick);
      around.gives(foe, other, { when: `rolled:${tick}`, from: at, back });
      one.by = [one.by[0] * meets, one.by[1] * meets];
    }
  }
  // Nobody stands in it.
  private out(foe: Body, at: Place): void {
    const least = HallShut.is.round + foe.round;
    if (HallSpace.far(foe.at, at) < least) {
      foe.at = this.around.ground.stood(HallSpace.toward(at, foe.at, least), foe.round);
    }
  }
  private opens(): void {
    const { foe } = this.one!, { fighter } = foe;
    this.one = undefined;
    fighter.statuses = fighter.statuses.filter(s => s.id !== HallShut.lays);
    this.around.say({ kind: 'opens', who: fighter.id, at: foe.at });
  }
  again(tick: number): void { this.ready = Math.min(this.ready, tick); }
  ends(): void { if (this.one) { this.opens(); } }
}
