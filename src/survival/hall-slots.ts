import { Charms, type Charmed, type SlotName } from '../rules/charms';
import { HallArrows } from './hall-arrows';
import { HallDecoys } from './hall-decoys';
import { HallDouble } from './hall-double';
import { HallFireball } from './hall-fireball';
import { HallFlames } from './hall-flames';
import { HallGlobe } from './hall-globe';
import { HallImages } from './hall-images';
import { HallLessons } from './hall-lessons';
import { HallMirror } from './hall-mirror';
import { HallShut } from './hall-shut';
import { HallSphere } from './hall-sphere';
import type { Around, Passing, Stands } from './hall-standing';
import { HallSword } from './hall-sword';
import type { Body, Likeness, Place, Rolling, SpellId } from './hall-types';
import { HallWard } from './hall-ward';
import { HallWeb } from './hall-web';

// What stands in the slots of whoever plays besides the missile (OR-14260, DR-727), as their Creature has them: spells
// of the books, each of which goes off by itself as its family does and as what is grafted on it has it; and in a slot
// that has no spell, a charm alone, which works on whoever plays.
export class HallSlots {
  readonly standing = new Map<string, Stands>();
  private readonly double = new HallDouble();
  // The one that stands in the place of the missile, if any does.
  primary?: SpellId;
  private static readonly often = 0.4;
  private held: Charmed = {};
  // What each that stands there was made with, so that it is made again when that has changed.
  private readonly made = new Map<string, string>();
  constructor(private readonly around: Around) {}
  // The spells that stand there now: each that is new begins, and each that is gone is over.
  holds(spells: readonly (string | undefined)[], charmed: Charmed = {}): void {
    const { slots = {}, grafts = {} } = this.held = charmed;
    const wanted = new Map<string, string>();
    for (const id of spells) { if (id && HallLessons.is(id)) { wanted.set(id, (grafts[id] ?? []).join()); } }
    for (const slot of ['area', 'aura', 'reaction'] as const) {
      if (slots[slot]) { wanted.set(`${slot}:${slots[slot]}`, ''); }
    }
    for (const [id, one] of this.standing) {
      if (wanted.get(id) !== this.made.get(id)) { this.standing.delete(id); one.ends?.(); }
    }
    for (const [id, how] of wanted) {
      const one = this.standing.has(id) ? undefined : HallLessons.is(id) ? this.spell(id) : this.alone(id);
      this.made.set(id, how);
      if (!one) { continue; }
      if (id === this.primary) { one.pace = HallSlots.often; }
      this.standing.set(id, one);
    }
  }
  // Those that go by a way of their own, and not by their family's.
  private static readonly own: Readonly<Partial<Record<SpellId, new (id: SpellId, around: Around) => Stands>>> = {
    invulnerability: HallGlobe, protection_from_arrows: HallArrows, mages_sword: HallSword,
    resilient_sphere: HallShut, mirror_image: HallMirror };
  private spell(id: SpellId): Stands {
    const Own = HallSlots.own[id];
    if (Own) { return new Own(id, this.around); }
    const { around } = this, family = HallLessons.family(id), cast = Charms.cast(family, this.held.grafts?.[id]);
    switch (family) {
      case 'cone': return new HallFlames(id, around, cast);
      case 'servant': return new HallSphere(id, around, cast);
      case 'field': return new HallWeb(around);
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
  burns(at: Place, far: number): void { for (const one of this.standing.values()) { one.burns?.(at, far); } }
  on(tick: number): void {
    this.double.on(tick);
    for (const one of this.standing.values()) { one.on(tick); }
    this.feeds(tick);
  }
  // Images about one, and likenesses that run out from one, are good for each other (DR-733): an image that is struck
  // steps out as a likeness, which casts as whoever plays does; and one that nobody has caught comes home as an image.
  private get feed(): [HallImages, HallDecoys] | undefined {
    const images = this.of(HallImages), decoys = this.of(HallDecoys);
    return images && decoys && !(images instanceof HallMirror) ? [images, decoys] : undefined;
  }
  private feeds(tick: number): void {
    const [images, decoys] = this.feed ?? [];
    if (!images || !decoys) { return; }
    const caught = decoys.rings(images.many, tick);
    for (const at of caught) { images.spends(); decoys.steps(tick, at); }
    for (let n = images.lost() - caught.length; n > 0; n--) { decoys.steps(tick); }
    for (const at of decoys.homes()) { images.joins(tick); this.around.say({ kind: 'joins', who: images.ability, at }); }
  }
  // The signature has been let go, from a place.
  // What an echo alone makes of it is that everything one has goes off again with it.
  signed(at: Place, tick: number): void {
    if (this.has('signature', 'fork')) { this.double.signed(at, tick); }
    if (this.has('signature', 'echo')) { for (const one of this.standing.values()) { one.again?.(tick); } }
  }
  // Whether a ward takes a blow that somebody strikes.
  turns(by: Body): boolean { return !!this.of(HallWard)?.turns(by); }
  // The images that are put aside for a blow on whoever plays, where whoever strikes it is not deceived by them.
  apart(by: Body): Body['fighter']['statuses'] {
    return by.kind === 'wolf' ? this.of(HallImages)?.apart() ?? [] : [];
  }
  // Where a spell of somebody's dies on its way, if there is a globe to stop it.
  stops(spell: Passing): Place | undefined { return this.of(HallGlobe)?.stops(spell); }
  // Where what is shot stops in the air, if there is a ward that stops it.
  hangs(from: Place, to: Place): Place | undefined { return this.of(HallArrows)?.hangs(from, to); }
  // Whoever is shut in a ball of force, if anybody is.
  get shut(): Body | undefined { return this.of(HallShut)?.shut; }
  leads(all: readonly Body[], tick: number): void {
    for (const kind of [HallDecoys, HallMirror]) { this.of<HallDecoys | HallMirror>(kind)?.leads(all, tick); }
  }
  // Whoever casts besides whoever plays, and all who look like them.
  get doubles(): readonly Likeness[] { return this.double.all; }
  // And those who cast a missile at a time and nothing else.
  get lesser(): readonly Place[] {
    return [...this.feed ? this.feed[1].shown : [], ...this.mirrored].map(l => l.at);
  }
  private get mirrored(): readonly Likeness[] { return this.of(HallMirror)?.shown ?? []; }
  get likenesses(): readonly Likeness[] {
    return [...this.double.all, ...this.of(HallDecoys)?.shown ?? [], ...this.mirrored]
      .map(({ id, as, at, faces }) => ({ id, as, at, ...faces !== undefined && { faces } }));
  }
  // Those that are close about whoever plays, and are not seen to stand by themselves.
  get images(): number {
    return this.feed || this.mirrored.length ? 0 : this.of(HallImages)?.many ?? 0;
  }
  get panes(): readonly number[] { return this.of(HallWard)?.shown ?? []; }
  get balls(): readonly Rolling[] { return (this.of(HallSphere)?.all ?? []).map(({ id, at }) => ({ id, at })); }
  get webs(): readonly Place[] { return this.of(HallWeb)?.all.map(w => w.at) ?? []; }
}
