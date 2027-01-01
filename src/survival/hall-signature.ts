import type { Signature, Slot } from './hall-types';

// What whoever plays lets go by their own hand (OR-14293): it fills as foes fall and as gold comes in, and never by
// waiting; one is held when it is full, and not two, but by whoever has mastered it. Then a ring of force throws the
// crowd back, and a missile comes down on each of them (HallNova).
export class HallSignature {
  // How far off one is that a missile comes down on, and how many squares the ring throws whoever it meets.
  private static readonly is = { reach: 11, back: 3 } as const;
  // How many missiles go up at the most, at a level: one on each foe, and no more than there are of them.
  private static readonly least = 6;
  static many(level: number): number { return this.least + level; }
  // What a level needs, in sparks; and how much one who falls is worth to it, by what they are.
  private static readonly first = 45;
  private static readonly more = 32;
  private got = 0;
  // How many can be held at once (Masteries).
  holds = 1;
  static of(slot: Slot): Signature { return { ...slot, ...this.is, many: this.many(1) }; }
  static needs(level: number): number { return this.first + this.more * (level - 1); }
  fills(by: number, level: number): void {
    this.got = Math.min(HallSignature.needs(level) * this.holds, this.got + by);
  }
  // How full it is, from 0 to 1, and to 2 where two can be held; a level has it fill more slowly, and takes nothing
  // from one that is held.
  part(level: number): number { return Math.min(this.holds, this.got / HallSignature.needs(level)); }
  spends(level: number): void { this.got = Math.max(0, this.got - HallSignature.needs(level)); }
  rises(level: number): void {
    const held = Math.floor(this.got / HallSignature.needs(level - 1));
    this.got = Math.max(this.got, held * HallSignature.needs(level));
  }
}
