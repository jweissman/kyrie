import type { Cast, SlotName } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallLessons } from './hall-lessons';
import type { Stands } from './hall-standing';
import type { SpellId } from './hall-types';

// When a spell goes off is for its slot to say, and for nothing else (DR-727), whatever the spell is: in the first,
// often; in the area's, by a timer; in the aura's it is there all the while, and the less at a time; in the reaction's
// it waits for a blow that is struck at whoever plays, and for no crowd. A ward has one slot that it is made for, and
// stands in no other.
export class HallWhen {
  // How long it rests between two, as a part of what it would; and in the aura's how much of its force each has, so
  // that it comes to as much in the end, and how large it is.
  private static readonly paces = { primary: 0.4, aura: 0.25, reaction: 0.5 } as const;
  private static readonly large = 0.7;
  // For how many seconds after a blow it still goes off at it, for one that has to be gathered first.
  private static readonly late = 1;
  private struck = -Infinity;
  // From which tick on each that waits for a blow has rested.
  private readonly rested = new Map<Stands, number>();
  // A servant is there by itself in the aura's, and is not less for it.
  private static lesser(slot: SlotName, id: SpellId): boolean {
    return slot === 'aura' && !['ward', 'servant'].includes(HallLessons.family(id));
  }
  static cast(slot: SlotName, id: SpellId, cast: Cast): Cast {
    return this.lesser(slot, id)
      ? { ...cast, force: cast.force * this.paces.aura, large: cast.large * this.large } : cast;
  }
  // What a spell is, as it comes to stand in a slot.
  stands(slot: SlotName, id: SpellId, one: Stands): void {
    const { paces } = HallWhen;
    if (slot === 'primary') { one.pace = paces.primary; }
    if (HallWhen.lesser(slot, id)) { one.pace = paces.aura; }
    if (slot === 'aura' || (slot === 'primary' && HallLessons.family(id) === 'cone')) { one.always?.(); }
    if (slot !== 'reaction' || HallLessons.family(id) === 'ward') { return; }
    [one.pace, one.few] = [paces.reaction, true];
    this.rested.set(one, 0);
  }
  gone(one: Stands): void { this.rested.delete(one); }
  // A blow is struck at whoever plays.
  blown(tick: number): void { this.struck = tick; }
  on(one: Stands, tick: number): void {
    const rested = this.rested.get(one);
    if (rested === undefined) { one.on(tick); return; }
    const goes = tick >= rested && tick <= this.struck + HallWhen.late * HallClock.ticks;
    one.ready = goes ? tick : Infinity;
    one.on(tick);
    // It has gone off, and says itself how long it rests.
    if (goes && one.ready > tick) { this.rested.set(one, one.ready); this.struck = -Infinity; }
  }
  // All that one has goes off again at once, whatever it waits for.
  again(one: Stands, tick: number): void {
    if (this.rested.has(one)) { this.rested.set(one, 0); this.struck = tick; }
    one.again?.(tick);
  }
}
