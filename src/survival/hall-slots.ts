import { Charms, type Charmed, type SlotName } from '../rules/charms';
import { HallArrows } from './hall-arrows';
import { HallArrow } from './hall-arrow';
import { HallBlast } from './hall-blast';
import { HallDecoys } from './hall-decoys';
import { HallDouble } from './hall-double';
import { HallFireball } from './hall-fireball';
import { HallFlames } from './hall-flames';
import { HallGlobe } from './hall-globe';
import { HallGrounds } from './hall-grounds';
import { HallImages } from './hall-images';
import { HallLessons } from './hall-lessons';
import { HallRays } from './hall-rays';
import { HallShatter } from './hall-shatter';
import { HallSphere } from './hall-sphere';
import type { Around, Passing, Stands, Target } from './hall-standing';
import { HallStroke } from './hall-stroke';
import type { Body, Likeness, Place, Rolling, SpellId } from './hall-types';
import { HallWard } from './hall-ward';
import { HallWhen } from './hall-when';
import { HallWeb } from './hall-web';

// What stands in the slots of whoever plays besides the missile (OR-14260, DR-727), as their Creature has them: spells
// of the books, each of which goes off by itself as its family does and as what is grafted on it has it; and in a slot
// that has no spell, a charm alone, which works on whoever plays.
export class HallSlots {
  readonly standing = new Map<string, Stands>();
  private readonly double = new HallDouble();
  // The one that stands in the place of the missile, if any does.
  primary?: SpellId;
  private readonly when = new HallWhen();
  private held: Charmed = {};
  // What each that stands there was made with, so that it is made again when that has changed.
  private readonly made = new Map<string, string>();
  constructor(private readonly around: Around) {}
  // The spells that stand there now: each that is new begins, and each that is gone is over.
  // where: in which slot each is, if not in the one that it is made for.
  holds(spells: readonly (string | undefined)[], charmed: Charmed = {},
    where: Readonly<Partial<Record<SpellId, SlotName>>> = {}): void {
    const { slots = {}, grafts = {} } = this.held = charmed;
    const wanted = new Map<string, string>();
    this.where = where;
    for (const id of spells) {
      if (id && HallLessons.is(id)) { wanted.set(id, [this.at(id), ...grafts[id] ?? []].join()); }
    }
    for (const slot of ['area', 'aura', 'reaction'] as const) {
      if (slots[slot]) { wanted.set(`${slot}:${slots[slot]}`, ''); }
    }
    for (const [id, one] of this.standing) {
      if (wanted.get(id) !== this.made.get(id)) {
        this.standing.delete(id);
        this.when.gone(one);
        one.ends?.();
      }
    }
    for (const [id, how] of wanted) {
      const one = this.standing.has(id) ? undefined : HallLessons.is(id) ? this.spell(id, this.at(id)) : this.alone(id);
      this.made.set(id, how);
      if (!one) { continue; }
      if (HallLessons.is(id)) { this.when.stands(this.at(id), id, one); }
      this.standing.set(id, one);
    }
  }
  private where: Readonly<Partial<Record<SpellId, SlotName>>> = {};
  private at(id: SpellId): SlotName { return id === this.primary ? 'primary' : this.where[id] ?? HallLessons.slot(id); }
  private spell(id: SpellId, slot: SlotName): Stands {
    const { around } = this, family = HallLessons.family(id);
    const cast = HallWhen.cast(slot, id, Charms.cast(family, this.held.grafts?.[id]));
    if (HallRays.is(id)) { return new HallRays(id, around, cast); }
    if (HallBlast.is(id)) { return new HallBlast(id, around, cast); }
    if (HallGrounds.is(id)) { return new HallGrounds(id, around, cast); }
    if (id === 'shatter') { return new HallShatter(id, around, cast); }
    switch (family) {
      case 'ray': return new HallStroke(id, around, cast);
      case 'missile': return new HallArrow(id, around, cast);
      case 'cone': return new HallFlames(id, around, cast);
      case 'servant': return new HallSphere(id, around, cast);
      case 'field': return new HallWeb(around);
      case 'ward': return id === 'invulnerability' ? new HallGlobe(id, around)
        : id === 'protection_from_arrows' ? new HallArrows(id, around) : new HallWard(id, around, cast);
      case 'ball': return new HallFireball(id, around, cast);
      default: return new HallWard(id, around, cast);
    }
  }
  // A charm alone in a slot, where there is a way for it in the hall yet.
  private alone(id: string): Stands | undefined {
    const { around } = this;
    return id === 'area:fork' ? new HallDecoys(around) : id === 'aura:fork' ? new HallImages(around) : undefined;
  }
  private of<T extends Stands>(kind: abstract new (...of: never[]) => T): T | undefined {
    for (const one of this.standing.values()) { if (one instanceof kind) { return one; } }
    return undefined;
  }
  has(slot: SlotName, charm: string): boolean { return this.held.slots?.[slot] === charm; }
  burns(at: Place, far: number, by: string): void {
    for (const one of this.standing.values()) { one.burns?.(at, far, by); }
  }
  on(tick: number): void {
    this.double.on(tick);
    for (const one of this.standing.values()) { this.when.on(one, tick); }
    this.feeds(tick);
  }
  // Images about one, and likenesses that run out from one, are good for each other (DR-733): an image that is struck
  // steps out as a likeness, which casts as whoever plays does; and one that nobody has caught comes home as an image.
  private get feed(): [HallImages, HallDecoys] | undefined {
    const images = this.of(HallImages), decoys = this.of(HallDecoys);
    return images && decoys ? [images, decoys] : undefined;
  }
  private feeds(tick: number): void {
    const [images, decoys] = this.feed ?? [];
    if (!images || !decoys) { return; }
    for (const at of decoys.homes()) {
      images.joins(tick);
      this.around.say({ kind: 'joins', who: images.ability, at });
    }
  }
  // All whom a foe might take for whoever plays, and which these are of all there have been (HallBeliefs).
  targets(): { all: readonly Target[]; stood: string } {
    const images = this.of(HallImages), decoys = this.of(HallDecoys);
    return { all: [...images?.targets ?? [], ...decoys?.targets ?? []],
      stood: images?.many ? `image/${images.stood}` : `likeness/${decoys?.stood}` };
  }
  // One of them has been struck, and bursts.
  struck(id: string, tick: number): void {
    const decoys = this.of(HallDecoys), of = this.of(HallImages)?.struck(id), at = of ?? decoys?.struck(id);
    if (!at) { return; }
    this.around.say({ kind: 'shivers', who: id, at, left: this.targets().all.length });
    if (of) { decoys?.steps(tick, of); }
  }
  // The signature has been let go, from a place.
  // What an echo alone makes of it is that everything one has goes off again with it.
  signed(at: Place, tick: number): void {
    if (this.has('signature', 'fork')) { this.double.signed(at, tick); }
    if (this.has('signature', 'echo')) { for (const one of this.standing.values()) { this.when.again(one, tick); } }
  }
  // A blow is struck at whoever plays, whether it tells on them or not.
  blown(tick: number): void { this.when.blown(tick); }
  // Whether a ward takes a blow that somebody strikes.
  turns(by: Body): boolean { return !!this.of(HallWard)?.turns(by); }
  // Where a spell of somebody's dies on its way, if there is a globe to stop it.
  stops(spell: Passing): Place | undefined { return this.of(HallGlobe)?.stops(spell); }
  // Where what is shot stops in the air, if there is a ward that stops it.
  hangs(from: Place, to: Place): Place | undefined { return this.of(HallArrows)?.hangs(from, to); }
  // Whoever casts besides whoever plays, and all who look like them.
  get doubles(): readonly Likeness[] { return this.double.all; }
  // And those who cast a missile at a time and nothing else.
  get lesser(): readonly Place[] { return this.feed ? this.targets().all.map(l => l.at) : []; }
  get likenesses(): readonly Likeness[] {
    return [...this.double.all.map(({ id, as, at }) => ({ id, as, at })), ...this.of(HallImages)?.shown ?? [],
      ...this.of(HallDecoys)?.shown ?? []];
  }
  get panes(): readonly number[] { return this.of(HallWard)?.shown ?? []; }
  get balls(): readonly Rolling[] { return (this.of(HallSphere)?.all ?? []).map(({ id, at }) => ({ id, at })); }
  get webs(): readonly Place[] { return this.of(HallWeb)?.all.map(w => w.at) ?? []; }
}
