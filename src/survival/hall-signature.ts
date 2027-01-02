import type { Signature, Slot } from './hall-types';

// What whoever plays lets go by their own hand (OR-14293): it fills as foes fall and as gold comes in, and never by
// waiting; one is held when it is full, and not two, but by whoever has mastered it. Then the spell that
// stands in its place goes off as it does there: many small missiles at once (HallVolley), or one sphere (HallNova).
export class HallSignature {
  // How many squares it throws whoever it meets, and how far out it goes at the first level, and for each after that.
  private static readonly back = 3;
  private static readonly goes = { first: 8.5, more: 0.1, most: 10.5 } as const;
  // How many missiles go at once at the first level, and one more for each after that, to so many.
  private static readonly missiles = { first: 5, most: 24 } as const;
  // What a level makes of it: the further; the heavier, by what the spell's own blows come to there; and the more.
  static grown(level: number, blows: number): { far: number; times: number; many: number } {
    const { first, more, most } = this.goes;
    return { far: Math.min(most, first + more * (level - 1)), times: blows + 1,
      many: Math.min(this.missiles.most, this.missiles.first + level - 1) };
  }
  // What a level needs, in sparks, for the small missiles; and how many times as much for one great sphere, so that it
  // is let go as seldom as it is strong.
  private static readonly first = 14;
  private static readonly more = 10;
  static readonly sphere = 3.2;
  costs = 1;
  private got = 0;
  // How many can be held at once (Masteries).
  holds = 1;
  static of(slot: Slot): Signature { return { ...slot, back: this.back, ...this.grown(1, 1) }; }
  static needs(level: number): number { return this.first + this.more * (level - 1); }
  private needs(level: number): number { return HallSignature.needs(level) * this.costs; }
  fills(by: number, level: number): void {
    this.got = Math.min(this.needs(level) * this.holds, this.got + by);
  }
  // How full it is, from 0 to 1, and to 2 where two can be held; a level has it fill more slowly, and takes nothing
  // from one that is held.
  part(level: number): number { return Math.min(this.holds, this.got / this.needs(level)); }
  spends(level: number): void { this.got = Math.max(0, this.got - this.needs(level)); }
  rises(level: number): void {
    const held = Math.floor(this.got / this.needs(level - 1));
    this.got = Math.max(this.got, held * this.needs(level));
  }
}
