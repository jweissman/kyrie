import { corners, effect, light } from './effect-shader';
import type { Cell } from './effect-plan';
import type { Box, Rgb } from './effect-types';

type Told = Record<string, readonly number[]>;
interface Program { made: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }

// Makes the pictures of a frame on the graphics card, all on one sheet, each in a place of its own, from which the
// canvas takes them one at a time in the order that it wants. Where there is no such card there are no pictures.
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
  constructor() {
    this.sheet.addEventListener('webglcontextlost', e => { e.preventDefault(); this.programs.clear(); });
  }
  get able(): boolean { return !!this.gl && !this.gl.isContextLost(); }
  // Where on the sheet each cell's picture is.
  paint(cells: readonly Cell[]): Map<Cell, Box> {
    const { gl } = this, { places, tall } = EffectPainter.places(cells);
    if (this.sheet.width !== EffectPainter.wide || this.sheet.height < tall) {
      [this.sheet.width, this.sheet.height] = [EffectPainter.wide, Math.ceil(tall / 256) * 256];
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [cell, [x, y, w, h]] of places) {
      gl.viewport(x, this.sheet.height - y - h, w, h);
      this.told(cell.lights ? light : effect, cell.lights ? EffectPainter.light(cell) : EffectPainter.effect(cell));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    this.copied(tall);
    return places;
  }
  private copied(tall: number): void {
    const { width, height } = this.sheet;
    if (this.taken.height !== height) { [this.taken.width, this.taken.height] = [width, height]; }
    this.on.globalCompositeOperation = 'copy';
    this.on.drawImage(this.sheet, 0, 0, width, tall, 0, 0, width, tall);
  }
  // In rows, the tallest first, each picture with a clear point about it.
  private static places(cells: readonly Cell[]): { places: Map<Cell, Box>; tall: number } {
    const places = new Map<Cell, Box>();
    let [x, y, row] = [0, 0, 0];
    for (const cell of [...cells].sort((a, b) => b.made[1] - a.made[1])) {
      const [w, h] = cell.made;
      if (x + w > EffectPainter.wide) { [x, y, row] = [0, y + row + 2, 0]; }
      places.set(cell, [x, y, w, h]);
      x += w + 2; row = Math.max(row, h);
    }
    return { places, tall: y + row };
  }
  private static part(c: Rgb): number[] { return c.map(n => n / 255); }
  private static effect({ what, shape, of, own, up, within }: Cell): Told {
    const { grain } = what, way = [Math.cos(of.toward ?? 0), Math.sin(of.toward ?? 0)];
    return { box: within, colours: what.colours.flatMap(c => EffectPainter.part(c)), own, way,
      shape: [shape.long, shape.from, shape.to, shape.hollow ?? 0],
      starts: [what.starts ?? 0], body: [what.rises, what.widens, what.sways, shape.flat],
      grain: [grain.size, grain.long, grain.ragged, up],
      more: [grain.loose ?? 0, grain.sharp ?? 0, what.strong, what.hides] };
  }
  private static light({ what, own, up }: Cell): Told {
    const { colour, bright, wavers } = what.light!;
    return { box: [-1, -1, 1, 1], colour: EffectPainter.part(colour), own, how: [bright, wavers, up] };
  }
  private told(source: string, told: Told): void {
    const { gl } = this, { made, at } = this.program(source);
    gl.useProgram(made);
    for (const [name, v] of Object.entries(told)) {
      if (!at.has(name)) { at.set(name, gl.getUniformLocation(made, name)); }
      const to = at.get(name)!;
      if (name === 'colours') { gl.uniform3fv(to, v); }
      else { [gl.uniform1fv, gl.uniform2fv, gl.uniform3fv, gl.uniform4fv][v.length - 1]!.call(gl, to, v); }
    }
  }
  private program(source: string): Program {
    const has = this.programs.get(source);
    if (has) { return has; }
    const { gl } = this, made = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, source]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(made, shader);
    }
    gl.bindAttribLocation(made, 0, 'corner');
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`The effects' shader: ${gl.getAttachedShaders(made)!.map(s => gl.getShaderInfoLog(s)).join(' ')}`);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const program = { made, at: new Map() };
    this.programs.set(source, program);
    return program;
  }
}
