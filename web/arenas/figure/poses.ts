import { Bones } from './bones';
import { Deeds, type Deed } from './deeds';
import type { Pose } from './joints';
import { Moves, type Move } from './moves';
import { Stances, type Stance } from './stances';

// Every moment of every movement, kept as rows of numbers, a pose to a row (Bones): whoever moves is then told by two
// rows and how far they are between them, and costs the page next to nothing. A movement is reckoned in a stance as
// soon as somebody first goes so.
export class Poses {
  // How much of a movement ago the legs were where a light cloth still hangs, and where a heavy one does.
  private static readonly late = [0.05, 0.09] as const;
  // How many rows there is room for: some thirty stances in all of their movements.
  static readonly tall = 2048;
  readonly rows = new Float32Array(Poses.tall * Bones.wide);
  private readonly first: Record<string, number> = {};
  // The rows that are reckoned, and those of them that the card has been told.
  private made = 0;
  private told = 0;
  static of(stance: Stance, move: Move, part: number): Pose { return Stances.of(stance, move, Moves.of(move, part)); }
  static bones(stance: Stance, move: Move, part: number): Float32Array {
    const [one, two] = this.late;
    return Bones.of(this.of(stance, move, part), [this.of(stance, move, part - one),
      this.of(stance, move, part - two)]);
  }
  private kept(name: string, many: number, bones: (part: number) => Float32Array, last = many): number {
    const first = this.first[name];
    if (first !== undefined) { return first; }
    const { made } = this;
    if (made + many > Poses.tall) { throw new Error('There is no room for another stance'); }
    for (let i = 0; i < many; i++) { this.rows.set(bones(i / last), (made + i) * Bones.wide); }
    this.made += many;
    return this.first[name] = made;
  }
  // The two rows somebody is between so far through a movement, and how far from the one to the other.
  at(move: Move, part: number, stance: Stance = Stances.plain): readonly [number, number, number] {
    const many = Moves.moments[move], at = ((part % 1) + 1) % 1 * many, i = Math.floor(at) % many;
    const first = this.kept(`${stance} ${move}`, many, Poses.bones.bind(Poses, stance, move));
    return [first + i, first + (i + 1) % many, at - Math.floor(at)];
  }
  // The same of what is done once, from its beginning to its end.
  once(deed: Deed, part: number, stance: Stance = Stances.plain): readonly [number, number, number] {
    const many = Deeds.moments[deed], at = Math.max(0, Math.min(1, part)) * (many - 1);
    const i = Math.min(many - 2, Math.floor(at));
    const first = this.kept(`${stance} ${deed}`, many, Deeds.bones.bind(Deeds, stance, deed), many - 1);
    return [first + i, first + i + 1, at - i];
  }
  // The rows that were reckoned since this was last asked: where they begin, and how many.
  fresh(): readonly [from: number, many: number] {
    const from = this.told;
    this.told = this.made;
    return [from, this.made - from];
  }
}
