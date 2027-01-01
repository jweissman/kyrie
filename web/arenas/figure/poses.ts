import { Bones } from './bones';
import type { Pose } from './joints';
import { Moves, type Move } from './moves';
import { Stances, type Stance } from './stances';

// Every moment of every movement in every stance, reckoned once and kept as rows of numbers, a pose to a row (Bones):
// whoever moves is then told by two rows and how far they are between them, and costs the page next to nothing.
export class Poses {
  // How much of a movement ago the legs were where their clothes still hang.
  private static readonly late = 0.05;
  readonly rows: Float32Array<ArrayBuffer>;
  readonly tall: number;
  private readonly first: Record<string, number> = {};
  constructor() {
    let tall = 0;
    for (const stance of Stances.all) {
      for (const move of Moves.all) { this.first[`${stance} ${move}`] = tall; tall += Moves.moments[move]; }
    }
    this.tall = tall;
    this.rows = new Float32Array(tall * Bones.wide);
    for (const stance of Stances.all) { for (const move of Moves.all) { this.reckoned(stance, move); } }
  }
  private reckoned(stance: Stance, move: Move): void {
    const many = Moves.moments[move], first = this.first[`${stance} ${move}`]!;
    for (let i = 0; i < many; i++) {
      this.rows.set(Bones.of(Poses.of(stance, move, i / many), Poses.of(stance, move, i / many - Poses.late)),
        (first + i) * Bones.wide);
    }
  }
  static of(stance: Stance, move: Move, part: number): Pose { return Stances.of(stance, move, Moves.of(move, part)); }
  // The two rows somebody is between so far through a movement, and how far from the one to the other.
  at(move: Move, part: number, stance: Stance = 'free empty'): readonly [number, number, number] {
    const many = Moves.moments[move], at = ((part % 1) + 1) % 1 * many, i = Math.floor(at) % many;
    const first = this.first[`${stance} ${move}`]!;
    return [first + i, first + (i + 1) % many, at - Math.floor(at)];
  }
}
