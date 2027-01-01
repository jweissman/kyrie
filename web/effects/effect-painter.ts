import { type Cell, EffectPlan, type Layer } from './effect-plan';
import { effect, light } from './effect-shader';
import { FireLight } from './fire-light';
import { GlCard } from './gl-card';
import { Quads } from './quads';
import type { Box, Effect, Point, Substance } from './effect-types';

// A substance to be drawn wherever it is, all at once.
interface Batch { what: Substance; lights: boolean; of: (readonly [Cell, Layer])[] }

// Draws effects, and the light they throw, on whatever the card is drawing on. A substance is drawn once for all that
// burns of it, since it is the number of times that the card is spoken to that costs.
export class EffectPainter {
  // How far each light goes every way about it, a row to each; the first is no light's.
  private readonly rows = new Map<string, number>();
  private holes: number[] = [];
  private known: readonly Effect[] = [];
  private round?: WebGLTexture;
  private readonly quads: Quads;
  constructor(private readonly card: GlCard, private readonly light: FireLight) { this.quads = new Quads(card); }
  // The light on the floor: where there is none, black; and two lights together are more than either.
  lights(cells: readonly Cell[]): void {
    const { gl } = this.card;
    this.cut(cells);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE);
    this.drawn(cells, () => 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // deep: how far from the eye each is. walkers: where those who walk there stand, about whom a mist parts.
  cells(cells: readonly Cell[], deep: (cell: Cell) => number, walkers: readonly Point[] = []): void {
    this.holes = EffectPainter.parted(walkers);
    this.drawn(cells, deep);
  }
  // The rows are written again when a light has come, gone or moved.
  private cut(lights: readonly Cell[]): void {
    const { ways, most } = FireLight, { known } = this, many = Math.min(lights.length, most - 1);
    if (this.round && known.length === many && known.every((e, i) => EffectPainter.same(e, lights[i]!.of))) { return; }
    const all = this.known = lights.slice(0, many).map(c => c.of);
    this.rows.clear();
    const rows = new Uint8Array(ways * most).fill(255);
    for (const [i, of] of all.entries()) {
      const round = this.light.round(of);
      if (!round) { continue; }
      this.rows.set(of.key, (i + 1.5) / most);
      rows.set(round.map(n => n * 255), (i + 1) * ways);
    }
    const { card, card: { gl } } = this;
    this.round = card.picture(rows, [ways, most], this.round);
    card.read(gl.NEAREST, gl.REPEAT);
  }
  private static same(a: Effect, b: Effect): boolean {
    return a === b || a.key === b.key && a.at[0] === b.at[0] && a.at[1] === b.at[1];
  }
  // Eight places at the most that a mist gives way at, and how far.
  private static parted(walkers: readonly Point[]): number[] {
    return Array.from({ length: 8 }, (_, i) => walkers[i] ? [...walkers[i], 1.25, 0.85] : [0, 0, 0, 0]).flat();
  }
  // The first layer of every cell, then the second of every one, each substance of them together.
  private drawn(cells: readonly Cell[], deep: (cell: Cell) => number): void {
    for (let i = 0; cells.some(c => c.layers[i]); i++) {
      const batches = new Map<string, Batch>();
      for (const cell of cells) {
        const layer = cell.layers[i];
        if (!layer) { continue; }
        const batch = batches.get(layer.name) ?? { what: layer.what, lights: !!cell.lights, of: [] };
        batches.set(layer.name, batch);
        batch.of.push([cell, layer]);
      }
      for (const b of batches.values()) {
        for (const [cell, layer] of b.of) { this.told(cell, layer, deep(cell)); }
        this.batch(b);
      }
    }
  }
  private told(cell: Cell, layer: Layer, deep: number): void {
    const { of, on, shape, lights, within: [l, d, r, u] } = cell, { broad, own, up, what } = layer;
    const form = lights ? [of.bright ?? what.light!.bright, what.light!.wavers, 0, 0]
      : [shape.long, shape.from, shape.to, shape.hollow ?? 0];
    this.quads.add(on as Box, [l / broad, u / broad, r / broad, d / broad], [...form,
      Math.cos(of.toward ?? 0), Math.sin(of.toward ?? 0), shape.flat, of.strong ?? 1,
      ...own, up, this.rows.get(of.key) ?? 0, of.at[0], of.at[1] - (of.high ?? 0), of.size * broad, deep]);
  }
  private batch({ what, lights }: Batch): void {
    const { rises, widens, sways, starts = 0, grain, strong, hides, shy = 0 } = what, { card } = this;
    if (lights) { card.use(light, { light: GlCard.part(what.light!.colour) }, { rounds: this.round! }); } else {
      card.use(effect, {
        colours: what.colours.flatMap(c => GlCard.part(c)),
        body: [rises, widens, sways, starts],
        grain: [grain.size, grain.long, grain.ragged, 0],
        last: [grain.aside ?? 0, grain.gaps ?? 0, shy, 0],
        more: [grain.loose ?? 0, grain.sharp ?? 0, strong, hides],
        ...shy ? { holes: this.holes } : {},
      });
    }
    this.quads.sent();
  }
  // Whether it lies on the floor, under whoever walks there.
  static lies({ of }: Cell): boolean { return EffectPlan.lies(of); }
}
