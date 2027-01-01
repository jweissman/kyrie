import type { Signature, Slot } from './hall-types';

// What whoever plays lets go by their own hand (OR-14293): it fills as foes fall and as gold comes in, and never by
// waiting; one is held when it is full, and not two, but by whoever has mastered it. Then it is every missile at once,
// all round, each through whatever it meets, and the crowd thrown back.
export class HallSignature {
  // How many go off, over how much of a turn, how far, through how many more than the first, and how many squares it
  // throws back whoever it meets (DR-710: the names of a shot's own values). So wide, no two leave anybody between them
  // near by: with a narrower one, a scattered crowd lost a single rat to all of it.
  private static readonly is = { many: 36, spread: 2 * Math.PI, reach: 11, through: 99, back: 3, wide: 0.6 } as const;
  // How near one is thrown back who is met by none of them, in squares.
  static readonly near = 3.5;
  // What a level needs, in sparks; and how much one who falls is worth to it, by what they are.
  private static readonly first = 45;
  private static readonly more = 32;
  private got = 0;
  // How many can be held at once (Masteries); and whether what comes after that fills a second ring, for a great spell,
  // which needs as much as so many signatures: so one comes once or twice in five minutes, and a signature that is let
  // go meanwhile costs it little.
  holds = 1;
  great = false;
  private static readonly greatly = 5;
  static of(slot: Slot): Signature { return { ...slot, ...this.is }; }
  static needs(level: number): number { return this.first + this.more * (level - 1); }
  fills(by: number, level: number): void {
    this.got = Math.min(HallSignature.needs(level) * (this.holds + (this.great ? HallSignature.greatly : 0)),
      this.got + by);
  }
  // How full it is, from 0 to 1, and to 2 where two can be held; a level has it fill more slowly, and takes nothing
  // from one that is held.
  part(level: number): number { return Math.min(this.holds, this.got / HallSignature.needs(level)); }
  // How full the second ring is, from 0 to 1.
  second(level: number): number {
    return this.great ? Math.max(0, this.got / HallSignature.needs(level) - this.holds) / HallSignature.greatly : 0;
  }
  // A great spell takes all there is.
  empties(): void { this.got = 0; }
  spends(level: number): void { this.got = Math.max(0, this.got - HallSignature.needs(level)); }
  rises(level: number): void {
    const held = Math.floor(this.got / HallSignature.needs(level - 1));
    this.got = Math.max(this.got, held * HallSignature.needs(level));
  }
}
