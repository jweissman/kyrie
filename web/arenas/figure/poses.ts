import { Bones } from './bones';
import { Deeds, type Deed } from './deeds';
import type { Pose } from './joints';
import { Moves, type Move } from './moves';
import { Stances, type Stance } from './stances';

// Two rows, and how far from the one to the other.
export type Between = readonly [number, number, number];

// Every moment of every movement, kept as rows of numbers, a pose to a row (Bones): whoever moves is then told by two
// rows and how far they are between them, and costs the page next to nothing. A movement is reckoned in a stance as
// soon as somebody first goes so.
export class Poses {
  // How much of a movement ago the legs were where a light cloth still hangs, and where a heavy one does.
  private static readonly late = [0.05, 0.09] as const;
  // How many rows there is room for: some thirty stances in all of their movements, and a few of them striking as they
  // go.
  static readonly tall = 8192;
  // Those of them, at the end, that are written again and again, for whoever is thrown (Loose).
  readonly loose = { first: Poses.tall - 96, many: 96 } as const;
  private written: [number, number] = [Poses.tall, 0];
  wrote(row: number): void { this.written = [Math.min(this.written[0], row), Math.max(this.written[1], row + 1)]; }
  row(n: number): Float32Array { return this.rows.subarray(n * Bones.wide, (n + 1) * Bones.wide); }
  // Those of them that were written since this was last asked, as fresh has them.
  rewritten(): readonly [from: number, many: number] {
    const [from, to] = this.written;
    this.written = [Poses.tall, 0];
    return [from, Math.max(0, to - from)];
  }
  readonly rows = new Float32Array(Poses.tall * Bones.wide);
  private readonly first: Record<string, number> = {};
  // The rows that are reckoned, and those of them that the card has been told.
  private made = 0;
  private told = 0;
  static of(stance: Stance, move: Move, part: number): Pose { return Stances.at(stance, move, part); }
  static bones(stance: Stance, move: Move, part: number): Float32Array {
    const [one, two] = this.late;
    return Bones.of(this.of(stance, move, part), [this.of(stance, move, part - one),
      this.of(stance, move, part - two)]);
  }
  private kept(name: string, many: number, bones: (part: number) => Float32Array, last = many): number {
    const first = this.first[name];
    if (first !== undefined) { return first; }
    const { made } = this;
    if (made + many > this.loose.first) { throw new Error('There is no room for another stance'); }
    for (let i = 0; i < many; i++) { this.rows.set(bones(i / last), (made + i) * Bones.wide); }
    this.made += many;
    return this.first[name] = made;
  }
  // The two rows somebody is between so far through a movement, and how far from the one to the other.
  at(move: Move, part: number, stance: Stance = Stances.plain): Between {
    return this.round(`${stance} ${move}`, [Moves.moments[move], part], Poses.bones.bind(Poses, stance, move));
  }
  // The same of what is done once, from its beginning to its end.
  once(deed: Deed, part: number, stance: Stance = Stances.plain): Between {
    return this.through(`${stance} ${deed}`, [Deeds.moments[deed], part], Deeds.bones.bind(Deeds, stance, deed));
  }
  // A blow, or a casting, so far through as they go, and the step under it so far on. lasts: how much of a step
  // goes by in the whole of it. Of each moment of a blow there are only as many steps kept as were ever wanted.
  going(stance: Stance, move: Move, [deed, blow, step]: readonly ['strike' | 'cast', number, number],
    lasts: number): Between {
    const many = Deeds.moments[deed], at = Math.max(0, Math.min(1, blow)) * (many - 1), steps = Moves.moments[move];
    const i = Math.min(many - 2, Math.floor(at)), [from, to] = [i, i + 1].map(k => {
      const n = ((Math.round((step + (k - at) / (many - 1) * lasts) * steps) % steps) + steps) % steps;
      return this.kept(`${stance} ${move} ${n} ${deed} ${k}`, 1, () => Deeds.going(stance, move,
        [deed, k / (many - 1), n / steps]));
    });
    return [from!, to!, at - i];
  }
  // Of whatever goes round and round, by its name, with how many moments of it are kept and how far through it is.
  // bones: a row for a part of it.
  round(name: string, [many, part]: readonly [number, number], bones: (part: number) => Float32Array): Between {
    const at = ((part % 1) + 1) % 1 * many, i = Math.floor(at) % many, first = this.kept(name, many, bones);
    return [first + i, first + (i + 1) % many, at - Math.floor(at)];
  }
  // And of whatever is done once.
  through(name: string, [many, part]: readonly [number, number], bones: (part: number) => Float32Array): Between {
    const at = Math.max(0, Math.min(1, part)) * (many - 1), i = Math.min(many - 2, Math.floor(at));
    const first = this.kept(name, many, bones, many - 1);
    return [first + i, first + i + 1, at - i];
  }
  // The same, but each moment of it is reckoned only as it is come to: of what is done in many ways, in the midst of
  // play, where all of them at once would hold a picture up.
  slowly(name: string, [many, part]: readonly [number, number], bones: (part: number) => Float32Array): Between {
    const at = Math.max(0, Math.min(1, part)) * (many - 1), i = Math.min(many - 2, Math.floor(at));
    const [from, to] = [i, i + 1].map(k => this.kept(`${name} ${k}`, 1, () => bones(k / (many - 1))));
    return [from!, to!, at - i];
  }
  // Whoever is hurt: whatever they were at, they go so far from that to how they hold themselves then, quickly, and
  // come slowly back. hurt: how far through it they are; shrinks: by what part of it they are as far gone as they will
  // be.
  private static readonly shrinks = 0.22;
  hurt(name: string, now: Between, hurt: number, bones: () => Float32Array): Between {
    if (hurt <= 0 || hurt >= 1) { return now; }
    const { shrinks } = Poses, u = hurt < shrinks ? hurt / shrinks : (1 - hurt) / (1 - shrinks);
    return [now[now[2] < 0.5 ? 0 : 1], this.round(name, [1, 0], bones)[0], u * u * (3 - 2 * u)];
  }
  // Of whoever does what no kept moment has, as an arm flung at any place there is: a row that is written anew each
  // time, for a few of them in a frame; any more than that go as the last of those does.
  lives(bones: Float32Array): Between {
    const { lives } = Poses, first = this.kept('whoever lives', lives, () => bones);
    const row = first + Math.min(this.living, lives - 1);
    this.rows.set(bones, row * Bones.wide);
    this.living++;
    return [row, row, 0];
  }
  private static readonly lives = 12;
  private living = 0;
  // Those rows, as many of them as were written since this was last asked, as fresh has them.
  again(): readonly [from: number, many: number] {
    const many = Math.min(Poses.lives, this.living);
    this.living = 0;
    return [this.first['whoever lives'] ?? 0, many];
  }
  // The rows that were reckoned since this was last asked: where they begin, and how many.
  fresh(): readonly [from: number, many: number] {
    const from = this.told;
    this.told = this.made;
    return [from, this.made - from];
  }
}
