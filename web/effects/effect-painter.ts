import { Blocks } from './blocks';
import { type Cell, EffectPlan, type Layer } from './effect-plan';
import { corners, effect, light } from './effect-shader';
import { FireLight } from './fire-light';
import type { Box, Point, Rgb, Substance, View } from './effect-types';

export interface Seen { view: View; walkers: readonly Point[] }
interface Program { made: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }
// A substance to be drawn wherever it is on the sheet, all at once: six corners to each place.
interface Batch { what: Substance; lights: boolean; corners: number[] }

// Makes the pictures of a frame on the graphics card, all on one sheet, each in a place of its own, from which the
// canvas takes them one at a time in the order that it wants. A substance is drawn once for all that burns of it, since
// it is the number of times that the card is spoken to that costs. Where there is no such card there are no pictures.
export class EffectPainter {
  // The sheet as the canvas takes it. It is copied once a frame, since each picture taken straight from the card's own
  // canvas would copy the whole of that again.
  readonly taken = document.createElement('canvas');
  private readonly on = this.taken.getContext('2d')!;
  private readonly sheet = document.createElement('canvas');
  private readonly gl = this.sheet.getContext('webgl', { alpha: true, antialias: false, depth: false,
    premultipliedAlpha: true })!;
  private readonly programs = new Map<string, Program>();
  private static readonly wide = 1024;
  // How many of the canvas's points there are to one of the light's.
  private static readonly coarse = 4;
  // What each corner is told (effect-shader's attributes), four numbers each.
  private static readonly each = ['place', 'shape', 'turn', 'own', 'stands'];
  constructor(private readonly light: FireLight) {
    this.sheet.addEventListener('webglcontextlost', e => {
      e.preventDefault(); this.programs.clear(); this.round = undefined;
    });
  }
  // How far each light goes every way about it, a row to each; the first is no light's.
  private readonly rows = new Map<string, number>();
  private holes: number[] = [];
  private known = '';
  private round?: WebGLTexture;
  get able(): boolean { return !!this.gl && !this.gl.isContextLost(); }
  // Where on the sheet each cell's picture is, and where the light of all of them is, for the whole of the view.
  // walkers: where those who walk there stand, about whom a mist parts.
  paint(cells: readonly Cell[], lights: readonly Cell[], seen: Seen): { places: Map<Cell, Box>; lit: Box } {
    const { view, walkers } = seen;
    this.holes = EffectPainter.parted(lights, walkers);
    const { gl } = this, { coarse, wide } = EffectPainter, by = Math.max(coarse, view.wide / wide);
    const lit: Box = [0, 0, Math.ceil(view.wide / by), Math.ceil(view.tall / by)];
    const { places, tall } = EffectPainter.places(cells, lit[3] + 2);
    this.sized(tall);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, this.sheet.height - lit[3], lit[2], lit[3]);
    // No light is black, which is to leave the floor as it is; and two lights together are one times the other.
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE);
    this.cut(lights);
    this.drawn(lights.map(c => {
      const [l, t, r, b] = c.on.map(n => n / by) as unknown as Box;
      return [c, [l, t, r - l, b - t]];
    }), true);
    gl.disable(gl.SCISSOR_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.drawn([...places], false);
    this.on.globalCompositeOperation = 'copy';
    this.on.drawImage(this.sheet, 0, 0, wide, tall, 0, 0, wide, tall);
    this.spared(view, lit, by);
    return { places, lit };
  }
  // Whatever stands is not the floor: its top is over the flames and has none of their light; and its near side has
  // what falls on the floor before it, less the higher it is.
  private spared({ x, y, scale }: View, [, , wide, tall]: Box, by: number): void {
    const { on, taken } = this, [left, top, at] = [x / by, y / by, scale / by];
    const within: Box = [-left / at, -top / at, (wide - left) / at, (tall - top) / at];
    on.save();
    on.beginPath(); on.rect(0, 0, wide, tall); on.clip();
    on.globalCompositeOperation = 'source-over';
    on.fillStyle = '#000';
    for (const b of this.light.blocks?.near(within) ?? []) {
      const [l, , r, foot] = b.box.map((n, i) => (i % 2 ? top : left) + n * at) as unknown as Box;
      const before = Math.min(tall - 1, Math.round(foot + 0.15 * at)), high = b.high * at;
      on.save();
      Blocks.path(on, b.drawn, [left, top, at]); on.clip();
      on.globalAlpha = 1; on.fillRect(l, foot - high * 3, r - l, high * 3 + 1);
      on.globalAlpha = 0.8; on.drawImage(taken, l, before, r - l, 1, l, foot - high - 1, r - l, high + 1);
      on.globalAlpha = 1; Blocks.path(on, b.foot.map(([a, c]) => [a, c - b.high] as const), [left, top, at]); on.fill();
      on.restore();
    }
    on.restore();
  }
  // The rows are written again when a light has come, gone or moved.
  private cut(lights: readonly Cell[]): void {
    const { ways, most } = FireLight, all = lights.slice(0, most - 1).map(c => c.of);
    const known = all.map(e => `${e.key}@${e.at.join()}`).join(' ');
    if (known === this.known && this.round) { return; }
    this.known = known;
    this.rows.clear();
    const rows = new Uint8Array(ways * most).fill(255);
    for (const [i, of] of all.entries()) {
      const round = this.light.round(of);
      if (!round) { continue; }
      this.rows.set(of.key, (i + 1.5) / most);
      rows.set(round.map(n => n * 255), (i + 1) * ways);
    }
    this.written(rows, [ways, most]);
  }
  private written(rows: Uint8Array, [wide, tall]: readonly [number, number]): void {
    const { gl } = this;
    this.round ??= gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.round);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, wide, tall, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, rows);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
  }
  private sized(tall: number): void {
    const { sheet, taken, gl } = this, { wide } = EffectPainter;
    if (sheet.width !== wide || sheet.height < tall) {
      [sheet.width, sheet.height] = [wide, Math.ceil(tall / 256) * 256];
      [taken.width, taken.height] = [wide, sheet.height];
    }
    gl.viewport(0, 0, wide, sheet.height);
  }
  // Eight places at the most that a mist gives way at, and how far: about whoever walks, all the way; about a fire, by
  // its warmth, less and further.
  private static parted(lights: readonly Cell[], walkers: readonly Point[]): number[] {
    const about = walkers.map(([x, y]) => [x, y, 1.25, 0.85]);
    const fires = lights.map(({ of }) => [...of.at, EffectPlan.reaches(of) * 0.35, 0.8]);
    return Array.from({ length: 8 }, (_, i) => [...about, ...fires][i] ?? [0, 0, 0, 0]).flat();
  }
  // In rows, the tallest first, each picture with a clear point about it.
  private static places(cells: readonly Cell[], top: number): { places: Map<Cell, Box>; tall: number } {
    const places = new Map<Cell, Box>();
    let [x, y, row] = [0, top, 0];
    for (const cell of [...cells].sort((a, b) => b.made[1] - a.made[1])) {
      const [w, h] = cell.made;
      if (x + w > EffectPainter.wide) { [x, y, row] = [0, y + row + 2, 0]; }
      places.set(cell, [x, y, w, h]);
      x += w + 2; row = Math.max(row, h);
    }
    return { places, tall: y + row };
  }
  // The first layer of every cell, then the second of every one, each substance of them together.
  private drawn(places: readonly (readonly [Cell, Box])[], lights: boolean): void {
    for (let i = 0; places.some(([c]) => c.layers[i]); i++) {
      const batches = new Map<string, Batch>();
      for (const [cell, place] of places) {
        const layer = cell.layers[i];
        if (!layer) { continue; }
        const batch = batches.get(layer.name) ?? { what: layer.what, lights, corners: [] };
        batches.set(layer.name, batch);
        this.corner(batch.corners, cell, layer, place);
      }
      for (const b of batches.values()) { this.batch(b); }
    }
  }
  private corner(to: number[], cell: Cell, layer: Layer, [x, y, w, h]: Box): void {
    const { of, shape, lights, within: [l, d, r, u] } = cell, { broad, own, up, what } = layer;
    const row = this.rows.get(of.key) ?? 0;
    const form = lights ? [of.bright ?? what.light!.bright, what.light!.wavers, 0, 0]
      : [shape.long, shape.from, shape.to, shape.hollow ?? 0];
    const { width, height } = this.sheet, [wx, wy] = [Math.cos(of.toward ?? 0), Math.sin(of.toward ?? 0)];
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]] as const) {
      to.push((x + a * w) / width * 2 - 1, 1 - (y + b * h) / height * 2);
      to.push((l + a * (r - l)) / broad, (u + b * (d - u)) / broad);
      to.push(...form);
      to.push(wx, wy, shape.flat, of.strong ?? 1, own[0], own[1], up, row);
      to.push(of.at[0], of.at[1] - (of.high ?? 0), of.size * broad, 0);
    }
  }
  private static part(c: Rgb): number[] { return c.map(n => n / 255); }
  private batch({ what, lights, corners: all }: Batch): void {
    const { gl } = this, { rises, widens, sways, starts = 0, grain, strong, hides } = what;
    const program = this.program(lights ? light : effect);
    gl.useProgram(program.made);
    if (lights) {
      gl.uniform4fv(this.at(program, 'light'), [...EffectPainter.part(what.light!.colour), 0]);
    } else {
      gl.uniform3fv(this.at(program, 'colours'), what.colours.flatMap(c => EffectPainter.part(c)));
      gl.uniform4fv(this.at(program, 'body'), [rises, widens, sways, starts]);
      gl.uniform4fv(this.at(program, 'grain'), [grain.size, grain.long, grain.ragged, 0]);
      gl.uniform4fv(this.at(program, 'last'), [grain.aside ?? 0, grain.gaps ?? 0, what.shy ?? 0, 0]);
      if (what.shy) { gl.uniform4fv(this.at(program, 'holes'), this.holes); }
      gl.uniform4fv(this.at(program, 'more'), [grain.loose ?? 0, grain.sharp ?? 0, strong, hides]);
    }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, all.length / (4 * EffectPainter.each.length));
  }
  private at({ made, at }: Program, name: string): WebGLUniformLocation | null {
    if (!at.has(name)) { at.set(name, this.gl.getUniformLocation(made, name)); }
    return at.get(name)!;
  }
  private program(source: string): Program {
    const has = this.programs.get(source), { gl } = this, { each } = EffectPainter;
    if (has) { return has; }
    const made = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, source]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(made, shader);
    }
    for (const [i, name] of each.entries()) { gl.bindAttribLocation(made, i, name); }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost()) {
      const said = gl.getAttachedShaders(made)!.map(s => gl.getShaderInfoLog(s));
      throw new Error(`The effects' shader: ${said.join(' ')}`);
    }
    if (!this.programs.size) { this.buffer(); }
    const program = { made, at: new Map() };
    this.programs.set(source, program);
    return program;
  }
  // The one buffer that every batch is told by.
  private buffer(): void {
    const { gl } = this, { each } = EffectPainter;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const i of each.keys()) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, each.length * 16, i * 16);
    }
  }
}
