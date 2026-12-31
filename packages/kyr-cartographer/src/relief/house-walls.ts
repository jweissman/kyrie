import type { Colour } from './brush';
import type { Sheet } from './sheet';

// How the walls of a house that is lived in look: panelled and papered in its best rooms, limewashed where the work is
// done.
export class HouseWalls {
  static readonly best: ReadonlySet<string> = new Set(['hall', 'books', 'leader']);
  private static readonly papers: readonly Colour[] = [[150, 74, 66], [84, 118, 122], [136, 88, 108], [92, 118, 86],
    [112, 98, 142], [170, 130, 72], [84, 104, 150]];
  private static readonly lime: Colour = [196, 184, 162];
  private static readonly wood: Colour = [112, 74, 47];
  private static readonly pale: Colour = [208, 196, 172];
  readonly rgb = new Float32Array(3);
  // Which paper each room has.
  private readonly papers = new Map<number, number>();
  constructor(private readonly sheet: Sheet) {
    const { plan } = sheet;
    for (const { squares, use } of plan.rooms) {
      if (!HouseWalls.best.has(use)) { continue; }
      const own = new Set(squares), under = (plan.shapes?.marks ?? []).filter(m => m.lies === 'carpet')
        .find(m => own.has(Math.floor(m.at[0]![1] + 0.5) * plan.width + Math.floor(m.at[0]![0] + 0.5)));
      for (const s of squares) { this.papers.set(s, under ? under.tone ?? 0 : 5); }
    }
  }
  // The colour of the face of a wall over a floor, so far up it, of one.
  inside(s: number, x: number, up: number): void {
    const { sheet: { unit, wide } } = this, { papers, lime, wood, pale } = HouseWalls;
    const below = Math.floor(Math.floor(s / wide) / unit + 0.3);
    const paper = this.papers.get(this.sheet.square(Math.floor(x / unit), below));
    if (up > 0.93) { this.set(pale, 0.95); return; }
    if (paper === undefined) { this.set(lime, up < 0.09 ? 0.5 : up < 0.36 ? 0.8 : up < 0.4 ? 0.62 : 0.94); return; }
    const along = (x + this.sheet.off[0]) / unit, stile = along % 0.8;
    if (up < 0.44) {
      const panel = stile > 0.14 && stile < 0.74 && up > 0.12 && up < 0.35;
      this.set(wood, up > 0.4 ? 1.45 : up < 0.06 ? 0.7 : !panel ? 1.12 : stile < 0.19 || up > 0.31 ? 0.66 : 0.94);
    } else { this.set(papers[paper % papers.length]!, along % 0.4 < 0.2 ? 1 : 0.88); }
  }
  private set(colour: Colour, by: number): void {
    this.rgb[0] = colour[0] * by; this.rgb[1] = colour[1] * by; this.rgb[2] = colour[2] * by;
  }
}
