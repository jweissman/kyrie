import type { Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallLater } from './hall-later';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place, SpellId } from './hall-types';

// Shatter in a slot: a ringing note at one place. The books have it break what is crystal and glass; and whoever is
// frozen is so, and breaks with all the harm of it, and the cold goes on to those beside them. To all others it is a
// shove.
export class HallShatter extends HallRested implements Stands {
  private static readonly far = 2.6;
  private static readonly reach = 9;
  private static readonly every = 4;
  // For how many of them it waits who are not frozen.
  private static readonly least = 4;
  private static readonly back = 2.6;
  private readonly aim: HallAim;
  private readonly later = new HallLater(0.45);
  private many = 0;
  constructor(readonly ability: SpellId, private readonly around: Around, private readonly cast: Cast) {
    super();
    this.aim = new HallAim(around);
  }
  private get far(): number { return HallShatter.far * this.cast.large; }
  on(tick: number): void {
    for (const force of this.later.due(tick)) { this.goes(tick, force); }
    if (tick < this.ready || !this.best([])) { return; }
    this.rests(tick, HallShatter.every);
    this.later.sets(tick, this.cast);
  }
  private frozen(this: void, around: Around, foe: Body): boolean { return around.cold(foe) >= 3; }
  // Where most are frozen; and where none is, in the thick of them.
  private best(had: readonly Place[]): Place | undefined {
    const { aim, around, far } = this;
    const all = aim.seen(HallShatter.reach).filter(f => had.every(h => HallSpace.far(h, f.at) > far * 1.2));
    const other = aim.thickest(all, far);
    return aim.thickest(all.filter(this.frozen.bind(undefined, around)), far)?.at
      ?? (other && other.many >= HallShatter.least ? other.at : undefined);
  }
  private goes(tick: number, force: number): void {
    const { around, ability, far, cast: { many } } = this, had: Place[] = [];
    for (let n = 0; n < many * around.casters().length; n++) {
      const at = this.best(had), id = ++this.many;
      if (!at) { return; }
      had.push(at);
      around.say({ kind: 'casts', id, ability, at, far, lasts: 0.5 });
      const all = around.foes().filter(f => HallSpace.far(f.at, at) - f.round <= far);
      const frozen = all.filter(this.frozen.bind(undefined, around));
      for (const foe of frozen) { around.cracks(foe, { when: `${tick}:${id}`, force, from: at }); }
      for (const foe of all.filter(f => !frozen.includes(f))) { this.shoves(foe, at, frozen.length > 0); }
    }
  }
  private shoves(foe: Body, at: Place, chills: boolean): void {
    const [x, y] = HallSpace.way(at, foe.at), by = this.cast.path === 'returns' ? -1 : 1;
    this.around.throws(foe, [x * by, y * by], HallShatter.back);
    if (chills) { this.around.chills(foe, 1); }
  }
}
