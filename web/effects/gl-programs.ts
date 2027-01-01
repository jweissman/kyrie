import type { Rgb } from './effect-types';

interface Program { made: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }

// A canvas of the graphics card's, and the programs that draw on it: each made once, when it is first asked for. What
// each corner is told is four numbers to a name. Where there is no such card nothing is able.
export class GlPrograms {
  readonly sheet = document.createElement('canvas');
  readonly gl = this.sheet.getContext('webgl', { alpha: true, antialias: false, depth: false,
    premultipliedAlpha: true })!;
  private readonly programs = new Map<string, Program>();
  // lost: what else is to be forgotten, when the card forgets all that it had.
  constructor(private readonly corners: string, private readonly each: readonly string[], lost?: () => void) {
    this.sheet.addEventListener('webglcontextlost', e => { e.preventDefault(); this.programs.clear(); lost?.(); });
  }
  get able(): boolean { return !!this.gl && !this.gl.isContextLost(); }
  static part(c: Rgb): number[] { return c.map(n => n / 255); }
  // Takes up a program, and hands it its values, four numbers to each or to each of a row.
  use(source: string, values: Readonly<Record<string, readonly number[]>>): void {
    const { gl } = this, { made, at } = this.program(source);
    gl.useProgram(made);
    for (const [name, all] of Object.entries(values)) {
      if (!at.has(name)) { at.set(name, gl.getUniformLocation(made, name)); }
      gl.uniform4fv(at.get(name)!, all);
    }
  }
  // How the picture last bound is read: between its points, or the nearest; and beyond its sides.
  held(read: number, [beside, above]: readonly [number, number]): void {
    const { gl } = this;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, read], [gl.TEXTURE_MAG_FILTER, read],
      [gl.TEXTURE_WRAP_S, beside], [gl.TEXTURE_WRAP_T, above]] as const) { gl.texParameteri(gl.TEXTURE_2D, k, v); }
  }
  draw(corners: readonly number[]): void {
    const { gl, each } = this;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, corners.length / (4 * each.length));
  }
  private program(source: string): Program {
    const has = this.programs.get(source), { gl, each } = this;
    if (has) { return has; }
    const made = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, this.corners], [gl.FRAGMENT_SHADER, source]] as const) {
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
  // The one buffer that every drawing is told by.
  private buffer(): void {
    const { gl, each } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const i of each.keys()) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, each.length * 16, i * 16);
    }
  }
}
