import { Bones } from './bones';
import { Moves, type Move } from './moves';

// Every moment of every movement, reckoned once and kept as rows of numbers, a pose to a row (Bones): whoever moves is
// then told by two rows and how far they are between them, and costs the page next to nothing.
export class Poses {
  static readonly wide = Bones.many * 3;
  readonly rows: Float32Array<ArrayBuffer>;
  readonly tall: number;
  private readonly first = {} as Record<Move, number>;
  constructor() {
    let tall = 0;
    for (const move of Moves.all) { this.first[move] = tall; tall += Moves.moments[move]; }
    this.tall = tall;
    this.rows = new Float32Array(tall * Bones.wide);
    for (const move of Moves.all) {
      const many = Moves.moments[move];
      for (let i = 0; i < many; i++) { this.rows.set(Bones.of(Moves.of(move, i / many)), (this.first[move] + i) * Bones.wide); }
    }
  }
  // The two rows somebody is between so far through a movement, and how far from the one to the other.
  at(move: Move, part: number): readonly [number, number, number] {
    const many = Moves.moments[move], at = ((part % 1) + 1) % 1 * many, i = Math.floor(at) % many;
    return [this.first[move] + i, this.first[move] + (i + 1) % many, at - Math.floor(at)];
  }
}
