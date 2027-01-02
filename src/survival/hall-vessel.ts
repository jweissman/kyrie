import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import type { Goes } from './hall-places';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, VesselId } from './hall-types';

// How one goes: from how near it is thrown; how far about it what was in it runs; how many seconds from one to the
// next, which as one goes is the sooner by its place (pace); for how many it flies, and then
// lies there; and how much it takes of what there is.
interface Way { near: number; far: number; every: number; flies: number; lies: number; takes: number }
// What one has left: from where it broke, and when; whom it was thrown at; whether it burns; who has
// slid in it, and who has been burnt by it.
interface Pool { id: number; at: Place; from: number; until: number; broke?: true; burns?: true; on?: Body | undefined;
  slid: Set<Body>; burnt: Set<Body> }
// What is left in all of them together, wherever they stand.
export interface Stock { left: number }

// A vessel in one of the places (DR-759, OR-14435): thrown as one goes, at the nearest; every few seconds, a whole
// pool in the thickest of them; or at a blow, upon whoever struck. What it does to whoever it wets is the catalogue's
// own of it, as oil has whoever is in it take three times the harm of any fire. By itself it only has them slip,
// once. Any fire that comes to what has run out of it sets that alight, and whoever steps in it while it burns. There
// is so much, and when that is used up there is no more of it.
export class HallVessel extends HallRested implements Stands {
  private static readonly ways: Readonly<Partial<Record<Goes, Way>>> = {
    flings: { near: 7, far: 1.5, every: 3.5, flies: 0.35, lies: 4, takes: 1 },
    pools: { near: 7, far: 3, every: 6, flies: 0.5, lies: 10, takes: 4 },
    breaks: { near: 3, far: 2, every: 1.5, flies: 0.12, lies: 4, takes: 1 },
  };
  static readonly most = 100;
  // How much is left as it is said that there is little.
  private static readonly little = 20;
  // How often it tells on whoever is in it, and for how long it burns, in seconds; and how far one slides.
  private static readonly tells = 0.5;
  static readonly burning = 2.6;
  // For how many levels one more is thrown at a time, as one goes.
  private static readonly another = 4;
  private static readonly slides = 1.7;
  private readonly aim: HallAim;
  private readonly way: Way;
  private many = 0;
  private all: Pool[] = [];
  private now = 0;
  constructor(readonly ability: VesselId, private readonly around: Around, goes: Goes, private readonly stock: Stock) {
    super();
    this.aim = new HallAim(around);
    this.way = HallVessel.ways[goes]!;
    this.answering = goes === 'breaks';
    this.thrown = goes === 'flings';
  }
  private readonly thrown: boolean;
  on(tick: number): void {
    this.now = tick;
    for (const one of this.all.filter(p => tick >= p.until)) { this.goes(one); }
    for (const one of this.all) {
      if (tick >= one.from && !one.broke) { this.breaks(one, tick); } else if (one.broke) { this.lies(one, tick); }
    }
    const all = this.stock.left > 0 && this.due(tick) ? this.where() : [];
    if (!all.length) { return; }
    this.gone(tick, this.way.every);
    this.uses();
    for (const to of all) { this.throws(to, tick); }
  }
  // As much however many are thrown at once.
  private uses(): void {
    const { stock, ability, way: { takes } } = this, { little } = HallVessel, was = stock.left;
    stock.left = Math.max(0, was - takes);
    if (was > little && stock.left <= little) { this.around.say({ kind: 'wanes', of: ability }); }
  }
  ends(): void { for (const one of [...this.all]) { this.goes(one); } }
  // Fire has come to a place.
  burns(at: Place, far: number): void {
    for (const one of this.all) {
      if (!one.broke || one.burns || HallSpace.far(at, one.at) > this.way.far + far) { continue; }
      this.lights(one, at);
    }
  }
  private where(): { at: Place; on?: Body }[] {
    const { aim, by, answering, thrown, around: { player }, way: { near, far } } = this;
    if (answering) { return by && HallSpace.far(by.at, player.at) - by.round < near ? [{ at: by.at, on: by }] : []; }
    const some = aim.seen(near), dry = some.filter(f => !HallVessel.wet(f));
    if (thrown) {
      const to: { at: Place; on: Body }[] = [], most = 1 + Math.floor(this.around.level() / HallVessel.another);
      // No two of them at the same.
      for (const on of aim.nearest(dry.length ? dry : some)) {
        if (to.length >= most) { break; }
        if (to.every(o => HallSpace.far(o.on.at, on.at) > far)) { to.push({ at: this.soon(on), on }); }
      }
      return to;
    }
    const to = aim.thickest(some, far, far * 0.6);
    return to && to.many >= 2 ? [{ at: to.at }] : [];
  }
  // Where one who comes on will be as it comes down.
  private soon({ at, pace, round }: Body): Place {
    const { around: { player: { at: to } }, way: { flies } } = this, [x, y] = HallSpace.way(at, to);
    const far = Math.max(0, Math.min(pace * flies, HallSpace.far(at, to) - round - 0.6));
    return [at[0] + x * far, at[1] + y * far];
  }
  private static wet({ fighter: { statuses } }: Body): boolean { return statuses.some(s => s.id === 'oiled'); }
  private throws({ at, on }: { at: Place; on?: Body }, tick: number): void {
    const { way: { flies, lies, far }, around: { player }, ability } = this, { ticks } = HallClock;
    const id = ++this.many, from = tick + Math.round(flies * ticks);
    this.all.push({ id, at, from, until: from + lies * ticks, on, slid: new Set(), burnt: new Set() });
    this.around.say({ kind: 'casts', id, ability, at, line: [player.at, at], far, lasts: flies });
  }
  // And whoever it was thrown at goes down, if they are there still.
  private breaks(one: Pool, tick: number): void {
    const { around, around: { player } } = this, { on } = one;
    one.broke = true;
    this.tells(one, tick);
    if (on && this.in(one.at).includes(on)) { this.slips(one, on, HallSpace.way(player.at, on.at)); }
    if (this.in(one.at).some(f => around.alight(f))) { this.lights(one, one.at); }
  }
  private lies(one: Pool, tick: number): void {
    const { around, way: { far } } = this, since = tick - one.from;
    if (one.burns) {
      if (since % (HallClock.ticks / 5) === 0) { this.chars(one); around.fire(one.at, far); }
      return;
    }
    if (!this.thrown && !this.answering) {
      for (const foe of this.in(one.at)) { this.slips(one, foe, HallSpace.way(foe.at, around.player.at)); }
    }
    if (since % (HallVessel.tells * HallClock.ticks) === 0) { this.tells(one, tick); }
  }
  private in(at: Place): Body[] {
    return this.around.foes().filter(f => HallSpace.far(f.at, at) - f.round <= this.way.far);
  }
  private tells({ id, at }: Pool, tick: number): void {
    for (const foe of this.in(at)) { this.around.falls(this.ability, foe, { when: `${id}:${tick}`, from: at }); }
  }
  // Each once in the same pool.
  private slips({ slid }: Pool, foe: Body, way: Place): void {
    if (slid.has(foe) || !HallVessel.wet(foe)) { return; }
    slid.add(foe);
    this.around.slips(foe, way, HallVessel.slides);
  }
  private lights(one: Pool, from: Place): void {
    const { around, ability } = this;
    [one.burns, one.until] = [true, Math.min(one.until, this.now + HallVessel.burning * HallClock.ticks)];
    around.say({ kind: 'ceases', id: one.id, ability, burnt: from });
    this.chars(one);
  }
  // Each once by the same pool, whoever stood in it and whoever comes into it since.
  private chars({ id, at, burnt }: Pool): void {
    const { around, ability } = this;
    for (const foe of this.in(at)) {
      if (burnt.has(foe)) { continue; }
      burnt.add(foe);
      around.ignites(foe, `${ability}:${id}`, ability);
    }
  }
  private goes(one: Pool): void {
    const { ability, stock } = this;
    this.all = this.all.filter(p => p !== one);
    if (!one.burns) { this.around.say({ kind: 'ceases', id: one.id, ability }); }
    // The last of it.
    if (!stock.left && !this.all.length) { this.around.say({ kind: 'spent', of: ability }); }
  }
}
