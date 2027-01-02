import { type Cell, EffectPlan, type Layer } from './effect-plan';
import { effect, light } from './effect-shader';
import { FireLight } from './fire-light';
import { GlCard } from './gl-card';
import { Quads } from './quads';
import { flame } from './spells/flame-body';
import { FlameShape } from './spells/flame-shape';
import type { Box, Point, Substance } from './effect-types';

// A substance to be drawn wherever it is, all at once.
interface Batch { what: Substance; lights: boolean; of: (readonly [Cell, Layer])[] }
type Ink = Readonly<Record<string, readonly number[]>>;

// Draws effects, and the light they throw, on whatever the card is drawing on. A substance is drawn once for all that
// burns of it, since it is the number of times that the card is spoken to that costs.
export class EffectPainter {
  // How far each light goes every way about it, a row to each; the first is no light's.
  private readonly rows = new Map<string, number>();
  private holes: number[] = [];
  private readonly written = new Map<Float32Array, number>();
  private readonly row = new Uint8Array(FireLight.ways);
  private round?: WebGLTexture;
  private readonly quads: Quads;
  private readonly inks = new WeakMap<Substance, Ink>();
  private readonly lit = new WeakMap<Substance, Ink>();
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
  // Only the row of a light that has come or moved is written again, and each keeps its own whatever others come before
  // it; and one that nothing stands near has none.
  private cut(lights: readonly Cell[]): void {
    const { ways, most } = FireLight, { card, written } = this;
    this.rows.clear();
    this.round ??= this.uncut();
    const all = lights.slice(0, most - 1).map(({ of }) => [of.key, this.light.round(of)] as const);
    const now = new Set(all.map(([, round]) => round));
    const free = new Set(Array.from({ length: most - 1 }, (_, i) => i + 1));
    for (const [round, row] of written) { if (now.has(round)) { free.delete(row); } else { written.delete(round); } }
    for (const [key, round] of all) {
      if (!round) { continue; }
      let row = written.get(round);
      if (row === undefined) {
        row = free.values().next().value!;
        free.delete(row);
        written.set(round, row);
        for (let n = 0; n < ways; n++) { this.row[n] = round[n]! * 255; }
        card.row(this.round, row, this.row);
      }
      this.rows.set(key, (row + 0.5) / most);
    }
  }
  private uncut(): WebGLTexture {
    const { ways, most } = FireLight, { card, card: { gl } } = this;
    const made = card.picture(new Uint8Array(ways * most).fill(255), [ways, most]);
    card.read(gl.NEAREST, gl.REPEAT);
    return made;
  }
  // Eight places at the most that a mist gives way at, and how far.
  private static parted(walkers: readonly Point[]): number[] {
    if (!walkers.length) { return EffectPainter.unparted; }
    return Array.from({ length: 8 }, (_, i) => walkers[i] ? [...walkers[i], 1.25, 0.85] : [0, 0, 0, 0]).flat();
  }
  private static readonly unparted = Array<number>(32).fill(0);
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
        this.timed(b);
        for (const [cell, layer] of b.of) { this.told(cell, layer, deep(cell)); }
        this.batch(b);
      }
    }
  }
  // What burns costs what it does, and its smoke apart from it; a light or a mist is named by whoever asks for it.
  private timed({ what, lights }: Batch): void {
    if (!lights && !what.lies) { this.card.clock.at(EffectPlan.soft(what) ? 'smoke' : 'flames'); }
  }
  // The sixteen numbers of one, written again for each, as a fight has hundreds of lights.
  private readonly numbers = Array<number>(16).fill(0);
  private told(cell: Cell, layer: Layer, deep: number): void {
    const { of, on, shape, lights, within: [l, d, r, u] } = cell, { broad, own, up, what } = layer;
    if (what.flames && !lights) { this.burns(cell, layer, deep); return; }
    const form = lights ? [of.bright ?? what.light!.bright, what.light!.wavers, 0, 0]
      : [shape.long, shape.from, shape.to, shape.hollow ?? 0];
    const { numbers: to } = this;
    for (let i = 0; i < 4; i++) { to[i] = form[i]!; }
    to[4] = Math.cos(of.toward ?? 0); to[5] = Math.sin(of.toward ?? 0); to[6] = shape.flat; to[7] = of.strong ?? 1;
    to[8] = own[0]; to[9] = own[1]; to[10] = up; to[11] = this.rows.get(of.key) ?? 0;
    to[12] = of.at[0]; to[13] = of.at[1] - (of.high ?? 0); to[14] = of.size * broad; to[15] = deep;
    this.quads.add(on as Box, [l / broad, u / broad, r / broad, d / broad], to);
  }
  // The one fire, which is told in squares (Flame): each of its flames where it is seen, and no more of the canvas.
  private burns({ of, on, within: [left, , right, top] }: Cell, { own, up, what }: Layer, deep: number): void {
    const { size, strong = 1 } = of, [a, b] = own, scale = (on[2] - on[0]) / (right - left);
    for (const [n, f] of what.flames!.entries()) {
      const [l, d, r, u] = FlameShape.within(f), x = on[0] - left * scale, y = on[1] + top * scale;
      const burning = { wide: f.wide * size, high: f.high * size };
      this.quads.add([x + l * scale, y - u * scale, x + r * scale, y - d * scale],
        [l * size, (u - f.up) * size, r * size, (d - f.up) * size],
        [burning.wide, burning.high, strong, up, 0, 0, f.foot * size, f.sparks,
          a! + 5 * n, b! + 3 * n, FlameShape.tongues(burning), 1, 0, 1, 0, deep]);
    }
  }
  private batch({ what, lights }: Batch): void {
    const { card } = this;
    if (lights) {
      card.use(light, this.ink(what, true), { rounds: this.round! });
    } else if (what.flames) { card.use(flame, {}); } else {
      const values = this.ink(what, false);
      card.use(effect, what.shy ? { ...values, holes: this.holes } : values);
    }
    this.quads.sent();
  }
  // Substance definitions are fixed; only the holes about walkers change from frame to frame.
  private ink(what: Substance, lights: boolean): Ink {
    const kept = lights ? this.lit : this.inks, known = kept.get(what);
    if (known) { return known; }
    const { rises, widens, sways, starts = 0, grain, strong, hides, shy = 0 } = what;
    const values: Ink = lights ? { light: GlCard.part(what.light!.colour) } : {
      colours: what.colours.flatMap(c => GlCard.part(c)),
      body: [rises, widens, sways, starts],
      grain: [grain.size, grain.long, grain.ragged, 0],
      last: [grain.aside ?? 0, grain.gaps ?? 0, shy, 0],
      more: [grain.loose ?? 0, grain.sharp ?? 0, strong, hides],
    };
    kept.set(what, values);
    return values;
  }
  // Whether it lies on the floor, under whoever walks there.
  static lies({ of }: Cell): boolean { return EffectPlan.lies(of); }
}
