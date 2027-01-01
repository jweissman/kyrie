import { Charms, type Charmed, type SlotName } from '../rules/charms';
import { Families } from '../rules/families';
import { HallDecoys } from './hall-decoys';
import { HallDouble } from './hall-double';
import { HallFireball } from './hall-fireball';
import { HallFlames } from './hall-flames';
import { HallImages } from './hall-images';
import { HallLessons } from './hall-lessons';
import { HallSphere } from './hall-sphere';
import type { Around, Stands } from './hall-standing';
import type { Body, Likeness, Place, Rolling, SpellId } from './hall-types';
import { HallWard } from './hall-ward';
import { HallWeb } from './hall-web';

// What stands in the slots of whoever plays besides the missile (OR-14260, DR-727), as their Creature has them: spells
// of the books, each of which goes off by itself as its family does and as what is grafted on it has it; and in a slot
// that has no spell, a charm alone, which works on whoever plays.
export class HallSlots {
  readonly standing = new Map<string, Stands>();
  private readonly double = new HallDouble();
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
      if (one) { this.standing.set(id, one); }
    }
  }
  private spell(id: SpellId): Stands {
    const { around } = this, family = Families.of(id)!.family, cast = Charms.cast(family, this.held.grafts?.[id]);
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
  }
  // The signature has been let go, from a place.
  signed(at: Place, tick: number): void { if (this.has('signature', 'fork')) { this.double.signed(at, tick); } }
  // Whether a ward takes a blow that comes from a place.
  turns(from: Place): boolean { return !!this.of(HallWard)?.turns(from); }
  leads(all: readonly Body[], tick: number): void { this.of(HallDecoys)?.leads(all, tick); }
  // Whoever casts besides whoever plays, and all who look like them.
  get doubles(): readonly Likeness[] { return this.double.all; }
  get likenesses(): readonly Likeness[] {
    return [...this.double.all, ...this.of(HallDecoys)?.all ?? []].map(({ id, as, at }) => ({ id, as, at }));
  }
  get images(): number { return this.of(HallImages)?.many ?? 0; }
  get panes(): readonly number[] { return this.of(HallWard)?.shown ?? []; }
  get balls(): readonly Rolling[] { return (this.of(HallSphere)?.all ?? []).map(({ id, at }) => ({ id, at })); }
  get webs(): readonly Place[] { return this.of(HallWeb)?.all.map(w => w.at) ?? []; }
}
