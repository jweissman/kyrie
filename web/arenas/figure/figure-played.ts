import type { Cast, Crowd } from '../../effects/figure-sheet';
import type { Stood } from '../arena-painter';
import { Callings } from './callings';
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
  // wanted: who there may be there, the first of them whoever plays; and all there are, where it is not told.
  constructor(private readonly gl: WebGL2RenderingContext, private readonly wanted?: readonly string[]) {}
  // The mesh, the movements of whoever plays, one to a turn of the page's, and the card's programs: until then nobody
  // is drawn here. It is waited for no longer than that, and the others come in after them, one by one (OR-14311).
  async ahead(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    return this.making ??= this.made(wait, onto);
  }
  private async made(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    const { gl } = this, program = FigureCrowd.asked(gl);
    await wait();
    const made = FigureMesh.made(), all = this.all(), [first, ...others] = all;
    await this.wears(first!, wait);
    do { await wait(); } while (!FigureCrowd.made(gl, program));
    if (gl.isContextLost()) { return; }
    const crowd = new FigureCrowd(gl, { mesh: made, program }, this.poses, all.map(([, { look }]) => look));
    await wait();
    // A card does the last of its making at the first use, and so they are all drawn once where nobody sees them.
    onto(() => { crowd.draw(FigurePlayed.sight(1, [8, 8], 0), all.map(([, { n }]): Somebody =>
      ({ at: [4, 4], facing: 0, pose: [0, 0, 0], look: n }))); });
    this.crowd = crowd;
    void this.follow(others, wait);
  }
  private async wears([of, worn]: readonly [string, Worn], wait: () => Promise<unknown>): Promise<void> {
    await worn.played.ready(wait);
    this.worn.set(of, worn);
  }
  private async follow(others: readonly (readonly [string, Worn])[], wait: () => Promise<unknown>): Promise<void> {
    try { for (const one of others) { await this.wears(one, wait); } } catch (e) { console.error('Not all are drawn', e); }
  }
  // Everybody there may be: a person of each calling, and a rat.
  private all(): (readonly [string, Worn])[] {
    const { poses } = this, people = Object.entries(Callings.drawn).map(([calling, { wears }]) => {
      const { look, stance } = Callings.dressed(calling, wears);
      return [calling, { look, played: new PersonPlayed(poses, stance) }] as const;
    });
    const all: Record<string, Omit<Worn, 'n'>> = { ...Object.fromEntries(people),
      rat: { look: FigurePlayed.rat, played: new RatPoses(poses) } };
    return (this.wanted ?? Object.keys(all)).map((of, n) => [of, { n, ...all[of]! }] as const);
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
