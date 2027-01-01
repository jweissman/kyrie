import { Charms, type Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallCrowd } from './hall-crowd';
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
// before whoever comes on, who slide in it, and it burns as a web does.
export class HallGrounds extends HallRested implements Stands {
  private static readonly ways: Readonly<Partial<Record<SpellId, Way>>> = {
    ice_storm: { far: 3.4, reach: 11, every: 10, lasts: 3, tells: 0.5, least: 4, force: 0.25 },
    grease: { far: 2.6, reach: 7, every: 6.5, lasts: 9, tells: 0.9, least: 2, force: 1, slides: true },
  };
  // How much of its pace one keeps in grease who stands, and who slips; and how far one slides.
  private static readonly slips = { stands: 0.6, slid: 0.12, far: 2.2 } as const;
  // How many seconds it is in coming.
  private static readonly comes = 0.35;
  private readonly aim: HallAim;
  private readonly way: Way;
  private many = 0;
  private all: Laid[] = [];
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
    this.way = HallGrounds.ways[ability]!;
  }
  static is(id: SpellId): boolean { return id in this.ways; }
  private get far(): number { return this.way.far * this.cast.large * (this.cast.many > 1 ? 0.8 : 1); }
  on(tick: number): void {
    const { way: { every, tells, slides } } = this, each = Math.round(tells * HallClock.ticks);
    for (const one of this.all.filter(l => tick >= l.until)) { this.goes(one); }
    if (slides) { this.stand(); }
    for (const one of this.all) {
      if (tick >= one.from && (tick - one.from) % each === 0) { this.tells(one, tick); }
      if (slides) { this.slides(one); }
    }
    const to = tick < this.ready ? undefined : this.where();
    if (!to) { return; }
    this.rests(tick, every);
    for (const turned of Charms.turns(this.cast)) { this.lays(this.turned(to, turned), tick); }
  }
  // Upon the thickest of them, where it is not upon whoever casts it; or, where they are to slide, before them on their
  // way.
  private where(): Place | undefined {
    const { around: { player: { at, round } }, aim, way: { reach, slides }, far } = this;
    const foes = aim.seen(reach).filter(f => f.slips === undefined);
    const to = aim.thickest(foes, far, slides ? 2 : far + round + 0.5);
    if (!to || to.many < this.least(this.way.least)) { return undefined; }
    const off = HallSpace.far(at, to.at);
    return slides ? HallSpace.toward(at, to.at, Math.max(far + 0.8, off - far * 0.7)) : to.at;
  }
  private lays(at: Place, tick: number): void {
    const { around, way: { lasts }, far, cast: { when, stays, again }, ability } = this, { ticks } = HallClock;
    const id = ++this.many, all = lasts * (1 + again / 2) + stays,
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
    const { around, ability, way, cast } = this, { slips: { far } } = HallGrounds;
    for (const foe of this.in(at)) {
      around.falls(ability, foe, { when: `${id}:${tick}`, force: way.slides ? 1 : cast.force * way.force, from: at,
        ...!way.slides && { deep: 0.5 } });
      if (!way.slides) { continue; }
      around.lays(foe, { of: 'oiled', laid: 2, from: ability });
      if (HallGrounds.slipped(foe)) {
        HallCrowd.flings(foe, HallSpace.way(foe.at, around.player.at), far);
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
  burns(at: Place, far: number, by: string): void {
    for (const one of this.way.slides ? this.all : []) {
      if (HallSpace.far(at, one.at) > this.far + far) { continue; }
      const caught = this.in(one.at);
      this.goes(one, at);
      for (const foe of caught) { 
        this.around.lays(foe, { of: 'oiled', laid: 1, from: this.ability });
        this.around.ignites(foe, `${this.ability}:${one.id}`, { of: this.ability, by });
      }
    }
  }
  ends(): void {
    for (const one of this.all) { this.goes(one); }
    this.stand();
  }
}
