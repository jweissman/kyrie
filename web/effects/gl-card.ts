import type { Box, Rgb } from './effect-types';
import { HallClock } from './hall-clock';

// Corners told once and kept by the card, to be drawn as often as is wanted.
export interface Kept { buffer: WebGLBuffer; long: number }
// known: that it has been asked whether it was made, which the page stands still for until it is.
// told: what each of its values was last, and the number each picture of it goes by, which it keeps.
interface Program { made: WebGLProgram; at: Map<string, WebGLUniformLocation | null>; known: boolean;
  told: Map<string, Values | number> }
type Values = readonly number[] | Float32Array;
// A picture that is drawn on and then read from: the light of the floor, or mist, at a part of the canvas's size.
export interface Target { picture: WebGLTexture; frame: WebGLFramebuffer; wide: number; tall: number }
type Shown = HTMLCanvasElement | ImageBitmap;
// A program by its two texts: how each point is coloured, and how its corners are placed where not as the card's are.
export interface Shaders { source: string; corners?: string }

// The graphics card, as all that is drawn on a canvas speaks to it: its programs, each made once when it is first asked
// for; its pictures; and what is told of each corner, four numbers to a name. Without such a card it cannot be made.
export class GlCard {
  readonly gl: WebGL2RenderingContext;
  readonly clock: HallClock;
  private readonly programs = new Map<string, Map<string, Program>>();
  private readonly told: WebGLBuffer;
  constructor(readonly canvas: HTMLCanvasElement, private readonly corners: string,
    private readonly each: readonly string[]) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true,
      powerPreference: 'high-performance' });
    if (!gl) { throw new Error('There is no WebGL here.'); }
    [this.gl, this.clock] = [gl, new HallClock(gl)];
    this.told = gl.createBuffer()!;
    for (const i of each.keys()) { gl.enableVertexAttribArray(i); }
    this.from(this.told);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }
  // A card that is lost is said to be, so that somebody else may draw.
  held(): void { if (this.gl.isContextLost()) { throw new Error('The WebGL context is lost.'); } }
  static part(c: Rgb): number[] { return [...c.map(n => n / 255), 0]; }
  // Takes up a program, and hands it its values, four numbers to each or to each of a row; and its pictures.
  // corners: how its corners are placed, where not as the card's others are. Values in the same array as the last time
  // are the same values, and are not told again.
  use(source: string, values: Readonly<Record<string, Values>>,
    pictures: Readonly<Record<string, WebGLTexture>> = {}, corners = this.corners): void {
    const { gl } = this, program = this.program(source, corners);
    gl.useProgram(program.made);
    for (const name in values) {
      const all = values[name]!;
      if (program.told.get(name) !== all) { gl.uniform4fv(this.at(program, name), all); program.told.set(name, all); }
    }
    let i = 0;
    for (const name in pictures) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, pictures[name]!);
      if (program.told.get(name) !== i) { gl.uniform1i(this.at(program, name), i); program.told.set(name, i); }
      i++;
    }
    gl.activeTexture(gl.TEXTURE0);
  }
  private from(buffer: WebGLBuffer): void {
    const { gl, each } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const i of each.keys()) { gl.vertexAttribPointer(i, 4, gl.FLOAT, false, each.length * 16, i * 16); }
  }
  // Its own corners taken up again, after somebody else has drawn with the card.
  back(): void {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.told);
    this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }
  keep(corners: readonly number[]): Kept {
    const { gl, each, told } = this, buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, told);
    return { buffer, long: corners.length / (4 * each.length) };
  }
  again({ buffer, long }: Kept): void {
    if (!long) { return; }
    this.from(buffer);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, long);
    this.from(this.told);
  }
  draw(corners: readonly number[] | Float32Array): void {
    const { gl, each } = this;
    if (!corners.length) { return; }
    const told = corners instanceof Float32Array ? corners : new Float32Array(corners);
    gl.bufferData(gl.ARRAY_BUFFER, told, gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, corners.length / (4 * each.length));
  }
  // A picture of the page's, or plain numbers, one to a point.
  picture(of: Shown | Uint8Array, [wide, tall]: readonly [number, number] = [0, 0],
    into = this.gl.createTexture()!): WebGLTexture {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, into);
    if (of instanceof Uint8Array) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, wide, tall, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, of);
    } else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, of); }
    this.read(gl.LINEAR, gl.CLAMP_TO_EDGE);
    return into;
  }
  // One row of a picture of plain numbers, written again.
  row(into: WebGLTexture, at: number, of: Uint8Array): void {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, into);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, at, of.length, 1, gl.LUMINANCE, gl.UNSIGNED_BYTE, of);
  }
  // How the picture last taken up is read: between its points, or the nearest; and past its sides, and its ends.
  read(how: number, beside: number, ends: number = this.gl.CLAMP_TO_EDGE): void {
    const { gl } = this;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, how], [gl.TEXTURE_MAG_FILTER, how], [gl.TEXTURE_WRAP_S, beside],
      [gl.TEXTURE_WRAP_T, ends]] as const) { gl.texParameteri(gl.TEXTURE_2D, k, v); }
  }
  // A picture that goes on for ever, over and over, each way, and is soft where it is far off.
  tile(of: Shown): WebGLTexture {
    const { gl } = this, into = this.picture(of);
    this.read(gl.LINEAR, gl.REPEAT, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    return into;
  }
  // The same one, while it is the size that is wanted.
  target(was: Target | undefined, wide: number, tall: number): Target {
    const { gl } = this;
    if (was?.wide === wide && was.tall === tall) { return was; }
    if (was) { gl.deleteTexture(was.picture); gl.deleteFramebuffer(was.frame); }
    const [picture, frame] = [gl.createTexture()!, gl.createFramebuffer()!];
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wide, tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.read(gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    // Else whatever is drawn next, before it is said where, would fall on it.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { picture, frame, wide, tall };
  }
  // What is drawn next goes onto that, wiped first to a colour; or onto the canvas.
  onto(to: Target | undefined, [r, g, b, a]: readonly [number, number, number, number]): void {
    const { gl, canvas } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.wide ?? canvas.width, to?.tall ?? canvas.height);
    gl.depthMask(true);
    gl.clearColor(r, g, b, a); gl.clearDepth(1);
    gl.clear(to ? gl.COLOR_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  // Where a point of the canvas is for the card; a whole picture drawn on is as the canvas is.
  put(x: number, y: number): readonly [number, number] {
    const { width, height } = this.canvas;
    return [x / width * 2 - 1, 1 - y / height * 2];
  }
  // The six corners of a box of the canvas, each told its own eighteen numbers after its place.
  box([l, t, r, b]: Box, told: (a: number, b: number) => readonly number[]): number[] {
    return GlCard.six.flatMap(([a, c]) => [...this.put(l + a * (r - l), t + c * (b - t)), ...told(a, c)]);
  }
  static readonly six = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]] as const;
  private at({ made, at }: Program, name: string): WebGLUniformLocation | null {
    if (!at.has(name)) { at.set(name, this.gl.getUniformLocation(made, name)); }
    return at.get(name)!;
  }
  private program(source: string, corners: string): Program {
    const program = this.begun(source, corners);
    if (!program.known) { this.linked(program); }
    return program;
  }
  // Programs made before any picture wants them, one at a time, while the page goes on; and each used once, for a card
  // does the last of its making at its first use. wait: until the page has had its turn.
  async ahead(all: readonly Shaders[], wait: () => Promise<unknown>): Promise<void> {
    const { gl } = this, asked = gl.getExtension('KHR_parallel_shader_compile') as
      { COMPLETION_STATUS_KHR: number } | null, blank = this.picture(new Uint8Array(1), [1, 1]);
    for (const { source, corners = this.corners } of all) {
      const program = this.begun(source, corners);
      if (program.known) { continue; }
      do { await wait(); } while (asked && !program.known && !gl.isContextLost()
        && !gl.getProgramParameter(program.made, asked.COMPLETION_STATUS_KHR));
      if (gl.isContextLost()) { return; }
      this.use(source, {}, { blank }, corners);
      this.draw(new Float32Array(12 * this.each.length));
    }
    gl.deleteTexture(blank);
  }
  private begun(source: string, corners: string): Program {
    const by = this.programs.get(corners) ?? new Map<string, Program>(), has = by.get(source);
    if (has) { return has; }
    const program = { made: this.compiled(source, corners), at: new Map<string, null>(), known: false,
      told: new Map<string, number>() };
    by.set(source, program);
    this.programs.set(corners, by);
    return program;
  }
  private compiled(source: string, corners: string): WebGLProgram {
    const { gl, each } = this;
    const made = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, source]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(made, shader);
    }
    for (const [i, name] of each.entries()) { gl.bindAttribLocation(made, i, name); }
    gl.linkProgram(made);
    return made;
  }
  private linked(program: Program): void {
    const { gl } = this, { made } = program;
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
      const said = gl.getAttachedShaders(made)!.map(s => gl.getShaderInfoLog(s));
      throw new Error(`The shader of the floor: ${said.join(' ')}`);
    }
    program.known = true;
  }
}
