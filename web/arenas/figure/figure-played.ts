import type { Cast, Crowd } from '../../effects/figure-sheet';
import type { Body, Stood } from '../arena-painter';
import { Callings } from './callings';
import { FigureCrowd, type Sight, type Somebody } from './figure-crowd';
import { FigureMesh } from './figure-mesh';
import type { Look } from './inks';
import { Moves } from './moves';
import { Poses } from './poses';
import type { Stance } from './stances';

interface Worn { n: number; stance: Stance; look: Look }

// Everybody who is played, drawn by the card in the round wherever a painter has a sheet for them (Crowd): how they go
// is told by plain values (Body), and is here made the moments of a movement, and the clothes of a calling.
export class FigurePlayed implements Crowd {
  private readonly poses = new Poses();
  private readonly worn = new Map<string, Worn>();
  private crowd?: FigureCrowd;
  private making?: Promise<void>;
  constructor(private readonly gl: WebGL2RenderingContext) {}
  // The mesh, then every calling's movements, one to a turn of the page's, and the card's programs last: until then
  // nobody is drawn here.
  async ahead(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    return this.making ??= this.made(wait, onto);
  }
  private async made(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    const { gl } = this, program = FigureCrowd.asked(gl);
    await wait();
    const made = FigureMesh.made();
    for (const calling of Object.keys(Callings.drawn)) {
      const { look, stance } = Callings.dressed(calling, Callings.drawn[calling]!.wears);
      this.worn.set(calling, { n: this.worn.size, look, stance });
      for (const move of Moves.all) { await wait(); this.poses.at(move, 0, stance); }
      await wait();
      this.poses.once('strike', 0, stance);
      this.poses.once('fall', 0, stance);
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
  draws({ body }: Stood): boolean { return !!this.crowd && !!body && this.worn.has(body.of); }
  draw(all: readonly Cast[], [wide, tall]: readonly [number, number], seconds: number): void {
    const { unit } = all[0]!.one;
    const people = all.map(({ one: { body }, feet: [x, y] }): Somebody => {
      const { n, stance } = this.worn.get(body!.of)!;
      return { at: [x / unit, y / unit], facing: body!.facing, pose: this.pose(body!, stance, seconds), look: n };
    });
    this.crowd!.draw(FigurePlayed.sight(unit, [wide, tall], seconds), people);
  }
  private static sight(unit: number, [wide, tall]: readonly [number, number], time: number): Sight {
    return { left: 0, top: 0, unit, canvas: [wide, tall], rows: [0, tall / unit], time, over: true };
  }
  // From how much of their full pace they walk, and run.
  private static readonly paces = { walk: 0.3, run: 0.97 } as const;
  // At their full pace, or at none, they are between two moments of one movement; and else so much in the one and so
  // much in the other, by the nearest moment of each.
  private pose({ gone, pace, swing = 0, lies = 0 }: Body, stance: Stance, seconds: number): Somebody['pose'] {
    const { poses } = this, { run, walk } = FigurePlayed.paces;
    if (lies) { return poses.once('fall', lies, stance); }
    if (swing) { return poses.once('strike', swing, stance); }
    if (pace > run) { return poses.at('run', gone, stance); }
    const stands = poses.at('stand', seconds / Moves.lasts.stand, stance);
    if (pace < 0.02) { return stands; }
    const walks = poses.at('walk', gone, stance);
    return pace < walk ? FigurePlayed.between(stands, walks, pace / walk)
      : FigurePlayed.between(walks, poses.at('run', gone, stance), (pace - walk) / (run - walk));
  }
  private static between([a, b, s]: Somebody['pose'], [c, d, t]: Somebody['pose'], part: number): Somebody['pose'] {
    return [s < 0.5 ? a : b, t < 0.5 ? c : d, part];
  }
}
