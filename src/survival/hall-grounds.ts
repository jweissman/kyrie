import { Charms, type Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// How a field goes: how far about its middle, and how far off it can be laid, in squares; how many seconds to the next,
// how many it stays, and how many from one telling on whoever is in it to the next; for how many it waits; with what
// part of the spell's force each tells; and whether one slides in it, and it burns.
interface Way { far: number; reach: number; every: number; lasts: number; tells: number; least: number; force: number;
  slides?: true }
interface Laid { id: number; at: Place; from: number; until: number }

// A field in a slot: Ice Storm comes down upon the thickest of them, far off, and goes on coming down; Grease is laid
// before whoever comes on, who slide in it, and it burns as a web does. answering: it is laid about whoever plays
// as they are struck, and not before; trails: lesser ones are left all along their way, for whoever comes after them
// (DR-758). Who slides in either slides away from them.
export class HallGrounds extends HallRested implements Stands {
  private static readonly ways: Readonly<Partial<Record<SpellId, Way>>> = {
    ice_storm: { far: 3.4, reach: 11, every: 10, lasts: 3, tells: 0.5, least: 4, force: 0.25 },
    grease: { far: 2.6, reach: 7, every: 6.5, lasts: 9, tells: 0.9, least: 2, force: 1, slides: true },
  };
  // How much of its pace one keeps in grease who stands, and who slips; and how far one slides.
  private static readonly slips = { stands: 0.6, slid: 0.12, far: 2.2 } as const;
  // Of those that are left on one's way: how wide each is, as part of a whole one; how many seconds from one to the
  // next, and how long each stays; and how near somebody must be.
  private static readonly trail = { far: 0.55, every: 1.2, lasts: 4, near: 7 } as const;
  // How many seconds it is in coming.
  private static readonly comes = 0.35;
  private readonly aim: HallAim;
  private readonly way: Way;
  private many = 0;
  private all: Laid[] = [];
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast,
    private readonly trails = false) {
    super();
    this.aim = new HallAim(around);
    this.way = HallGrounds.ways[ability]!;
  }
  static is(id: SpellId): boolean { return id in this.ways; }
  private get far(): number {
    return this.way.far * this.cast.large * (this.cast.many > 1 ? 0.8 : 1) * (this.trails ? HallGrounds.trail.far : 1);
  }
  on(tick: number): void {
    const { way: { every, tells, slides } } = this, each = Math.round(tells * HallClock.ticks);
    for (const one of this.all.filter(l => tick >= l.until)) { this.goes(one); }
    if (slides) { this.stand(); }
    for (const one of this.all) {
      if (tick >= one.from && (tick - one.from) % each === 0) { this.tells(one, tick); }
      if (slides) { this.slides(one); }
    }
    const all = !this.due(tick) ? [] : this.answering ? this.about() : this.trails ? this.behind() : this.where();
    if (!all.length) { return; }
    this.gone(tick, this.trails ? HallGrounds.trail.every : every);
    for (const to of all) { this.lays(to, tick); }
  }
  // About whoever plays, and the next beyond whoever struck.
  private about(): Place[] {
    const { by, around: { player: { at }, ground }, cast: { many }, far } = this;
    if (!by) { return []; }
    const [x, y] = HallSpace.way(at, by.at), off = far * 1.6;
    return [at, ground.stood([at[0] + x * off, at[1] + y * off], 0.3)].slice(0, many);
  }
  // Upon the thickest of them, where it is not upon whoever casts it; or, where they are to slide, before them on their
  // way.
  // Where they stand, if there is none there yet and somebody comes after them.
  private behind(): Place[] {
    const { around: { player: { at } }, aim, all, far } = this;
    return aim.seen(HallGrounds.trail.near).length && all.every(l => HallSpace.far(l.at, at) > far) ? [at] : [];
  }
  private where(): Place[] {
    const { around: { player: { at, round } }, aim, way: { least, reach, slides }, far } = this;
    const foes = aim.seen(reach).filter(f => f.slips === undefined);
    const to = aim.thickest(foes, far, slides ? 2 : far + round + 0.5);
    if (!to || to.many < least) { return []; }
    const off = HallSpace.far(at, to.at);
    const on = slides ? HallSpace.toward(at, to.at, Math.max(far + 0.8, off - far * 0.7)) : to.at;
    return Charms.turns(this.cast).map(by => this.turned(on, by));
  }
  private lays(at: Place, tick: number): void {
    const { around, way, trails, far, cast: { when, stays, again }, ability } = this, { ticks } = HallClock;
    const id = ++this.many, all = (trails ? HallGrounds.trail.lasts : way.lasts) * (1 + again / 2) + stays,
      from = tick + Math.round((when + HallGrounds.comes) * ticks);
    this.all.push({ id, at, from, until: from + all * ticks });
    around.say({ kind: 'casts', id, ability, at, far, lasts: all });
  }
  private turned(at: Place, by: number): Place {
    const { around: { player: { at: [x, y] }, ground } } = this, [c, s] = [Math.cos(by), Math.sin(by)];
    const [dx, dy] = [at[0] - x, at[1] - y];
    return by ? ground.stood([x + dx * c - dy * s, y + dx * s + dy * c], 0.3) : at;
  }
  private in(at: Place): Body[] {
    return this.around.foes().filter(f => HallSpace.far(f.at, at) - f.round <= this.far);
  }
  private tells({ id, at }: Laid, tick: number): void {
    const { around, around: { player }, ability, way, cast } = this, { slips: { far } } = HallGrounds;
    const off = this.answering || this.trails;
    for (const foe of this.in(at)) {
      around.falls(ability, foe, { when: `${id}:${tick}`, force: way.slides ? 1 : cast.force * way.force, from: at });
      if (!way.slides) { around.chills(foe, 0.5); } else if (HallGrounds.slipped(foe)) {
        around.slips(foe, off ? HallSpace.way(player.at, foe.at) : HallSpace.way(foe.at, player.at), far);
      }
    }
  }
  private static slipped({ fighter: { statuses } }: Body): boolean { return statuses.some(s => s.id === 'slipped'); }
  private slides({ at }: Laid): void {
    const { stands, slid } = HallGrounds.slips;
    for (const foe of this.in(at)) { foe.slips = HallGrounds.slipped(foe) ? slid : stands; }
  }
  private stand(): void { for (const foe of this.around.foes()) { foe.slips = undefined; } }
  private goes(one: Laid, burnt?: Place): void {
    this.all = this.all.filter(l => l !== one);
    this.around.say({ kind: 'ceases', id: one.id, ability: this.ability, ...burnt && { burnt } });
  }
  burns(at: Place, far: number): void {
    for (const one of this.way.slides ? this.all : []) {
      if (HallSpace.far(at, one.at) > this.far + far) { continue; }
      const caught = this.in(one.at);
      this.goes(one, at);
      for (const foe of caught) { this.around.ignites(foe, `${this.ability}:${one.id}`, this.ability); }
    }
  }
  ends(): void {
    for (const one of this.all) { this.goes(one); }
    this.stand();
  }
}
