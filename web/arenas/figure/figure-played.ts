import type { Cast, Crowd } from '../../effects/figure-sheet';
import type { Stood } from '../arena-painter';
import { Callings, type Dressed } from './callings';
import { FigureCrowd, type Sight, type Somebody } from './figure-crowd';
import { FigureMesh } from './figure-mesh';
import { Looks, type Look } from './inks';
import { PersonPlayed, type Played } from './played';
import { Poses } from './poses';
import { RatMesh } from './rat-mesh';
import { RatPoses } from './rat-poses';

interface Worn { n: number; look: Look; played: Played }

// Everybody who is played, drawn by the card in the round wherever a painter has a sheet for them (Crowd): how they go
// is told by plain values (Body), and is here made the moments of a movement, and the clothes of a calling.
export class FigurePlayed implements Crowd {
  private readonly poses = new Poses();
  private readonly worn = new Map<string, Worn>();
  private crowd?: FigureCrowd;
  private making?: Promise<void>;
  // others: whoever else stands there and goes nowhere, each in their own clothes, by the name they are told by
  // (Body.of).
  constructor(private readonly gl: WebGL2RenderingContext,
    private readonly others: Readonly<Record<string, Dressed>> = {}) {}
  // The mesh, then every calling's movements, one to a turn of the page's, and the card's programs last: until then
  // nobody is drawn here.
  async ahead(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    return this.making ??= this.made(wait, onto);
  }
  private async made(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    const { gl } = this, program = FigureCrowd.asked(gl);
    await wait();
    const made = FigureMesh.made();
    for (const [n, [of, { look, played }]] of Object.entries(this.all()).entries()) {
      await played.ready(wait);
      this.worn.set(of, { n, look, played });
    }
    do { await wait(); } while (!FigureCrowd.made(gl, program));
    if (gl.isContextLost()) { return; }
    const crowd = new FigureCrowd(gl, { mesh: made, program }, this.poses,
      [...this.worn.values()].map(w => w.look));
    await wait();
    // A card does the last of its making at the first use, and so they are all drawn once where nobody sees them.
    onto(() => { crowd.draw(FigurePlayed.sight(1, [8, 8], 0), [...this.worn.values()].map(({ n }): Somebody =>
      ({ at: [4, 4], facing: 0, pose: [0, 0, 0], look: n }))); });
    this.crowd = crowd;
  }
  // Everybody there may be: a person of each calling, and a rat.
  private all(): Record<string, Omit<Worn, 'n'>> {
    const { poses, others } = this;
    const people = Object.entries(Callings.drawn).map(([calling, { wears }]) => {
      const { look, stance } = Callings.dressed(calling, wears);
      return [calling, { look, played: new PersonPlayed(poses, stance) }] as const;
    });
    const stand = Object.entries(others).map(([of, { look, stance }]) =>
      [of, { look, played: new PersonPlayed(poses, stance, ['stand']) }] as const);
    return { ...Object.fromEntries([...people, ...stand]),
      rat: { look: FigurePlayed.rat, played: new RatPoses(poses) } };
  }
  private static readonly rat: Look = { parts: RatMesh.parts, inks: { ...Looks.plain, hair: [92, 74, 62],
    skin: [150, 116, 104], eye: [13, 10, 9] } };
  draws({ body }: Pick<Stood, 'body'>): boolean { return !!this.crowd && !!body && this.worn.has(body.of); }
  draw(all: readonly Cast[], [wide, tall]: readonly [number, number], seconds: number): void {
    const { unit } = all[0]!.one;
    const people = all.map(({ one: { body }, feet: [x, y] }): Somebody => {
      const { n, played } = this.worn.get(body!.of)!;
      return { at: [x / unit, y / unit], facing: body!.facing, pose: played.pose(body!, seconds), look: n };
    });
    this.crowd!.draw(FigurePlayed.sight(unit, [wide, tall], seconds), people);
  }
  private static sight(unit: number, [wide, tall]: readonly [number, number], time: number): Sight {
    return { left: 0, top: 0, unit, canvas: [wide, tall], rows: [0, tall / unit], time, over: true };
  }
}
