import type { Box, Rgb } from './effect-types';
import { Grain } from './grain';
import { HallClock } from './hall-clock';

// Corners told once and kept by the card, to be drawn as often as is wanted.
export interface Kept { buffer: WebGLBuffer; long: number }
// known: that it has been asked whether it was made, which the page stands still for until it is.
// told: what each of its values was last, and the number each picture of it goes by, which it keeps.
// wavers: whether it reads the picture of noise.
interface Program { made: WebGLProgram; at: Map<string, WebGLUniformLocation | null>; known: boolean; wavers: boolean;
  told: Map<string, Values | number> }
type Values = readonly number[] | Float32Array;
// A picture that is drawn on and then read from: the light of the floor, or mist, at a part of the canvas's size.
export interface Target { picture: WebGLTexture; frame: WebGLFramebuffer; wide: number; tall: number }
type Shown = HTMLCanvasElement | ImageBitmap;
// A program by its two texts: how each point is coloured, and how its corners are placed where not as the card's are.
// boxed: it is told by boxes (Quads); over: it is laid over whatever is there, however near that is.
export interface Shaders { source: string; corners?: string; boxed?: true; over?: true }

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
    if (!gl) { throw new Error('It has no WebGL 2, or it is turned off.'); }
    [this.gl, this.clock] = [gl, new HallClock(gl)];
    this.told = gl.createBuffer()!;
    for (const i of each.keys()) { gl.enableVertexAttribArray(i); }
    this.from(this.told);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }
  // How much of the canvas is drawn on, from its lower left: all of it, where no part is told.
  part?: readonly [number, number] | undefined;
  get wide(): number { return this.part ? this.part[0] : this.canvas.width; }
  get tall(): number { return this.part ? this.part[1] : this.canvas.height; }
  // A card that is lost is said to be, so that somebody else may draw.
  held(): void { if (this.gl.isContextLost()) { throw new Error('The WebGL context is lost.'); } }
  // A colour as one whole number that a corner may carry, six bits to each of its three.
  static packed([r, g, b]: Rgb): number {
    return [r, g, b].reduce((all, n) => all * 64 + Math.round(n * 63 / 255), 0);
  }
  static part(c: Rgb): number[] { return [...c.map(n => n / 255), 0]; }
  // Takes up a program, and hands it its values, four numbers to each or to each of a row; and its pictures.
  // corners: how its corners are placed, where not as the card's others are. Values in the same array as the last time
  // are the same values, and are not told again.
  use(source: string, values: Readonly<Record<string, Values>>,
    pictures: Readonly<Record<string, WebGLTexture>> = {}, corners = this.corners): void {
    const { gl } = this, program = this.program(source, corners);
    if (program.wavers) { this.grain ??= this.grained(Grain.of(this)); }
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
  // The picture of noise, always at hand under a number of its own, the last that every card has.
  private grain?: WebGLTexture;
  private static readonly unit = 15;
  private grained(grain: WebGLTexture): WebGLTexture {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + GlCard.unit);
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.activeTexture(gl.TEXTURE0);
    return grain;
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
    if (this.grain) { this.grained(this.grain); }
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
  // So many boxes, each told once (Quads), in their order: their numbers and the card's own four corners. They are in
  // rooms of their own, so that corners told one by one are as they were.
  boxes(told: Float32Array): void {
    const { gl } = this, { wide } = GlCard.box;
    this.boxed ??= this.room();
    gl.bindVertexArray(this.boxed.room);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxed.told);
    gl.bufferData(gl.ARRAY_BUFFER, told, gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, told.length / wide);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.told);
  }
  // What is told of a box after what is told of a corner: four numbers to each name but the last, which has two; and
  // how many that is in all.
  static readonly box = { names: ['across', 'down', 'more', 'bends'], corner: 'corner', wide: 34 } as const;
  private boxed?: { room: WebGLVertexArrayObject; told: WebGLBuffer };
  private room(): NonNullable<GlCard['boxed']> {
    const { gl, each } = this, { box: { names, wide }, six } = GlCard, all = each.length + names.length;
    const made = { room: gl.createVertexArray()!, told: gl.createBuffer()! };
    gl.bindVertexArray(made.room);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.told);
    for (let i = 0; i < all; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i < all - 1 ? 4 : 2, gl.FLOAT, false, wide * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(six.flat()), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(all);
    gl.vertexAttribPointer(all, 2, gl.FLOAT, false, 8, 0);
    return made;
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
  // The same of a great one, some rows of it at a time, so long between them as is waited.
  async spread(of: Shown, wait: () => Promise<unknown>): Promise<WebGLTexture> {
    const { gl } = this, { width: wide, height: tall } = of, rows = Math.max(1, Math.floor(GlCard.once / wide));
    if (tall <= rows) { await wait(); return this.picture(of); }
    const into = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, into);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wide, tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.read(gl.LINEAR, gl.CLAMP_TO_EDGE);
    for (let y = 0; y < tall; y += rows) {
      await wait();
      gl.bindTexture(gl.TEXTURE_2D, into);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, wide, Math.min(rows, tall - y), gl.RGBA, gl.UNSIGNED_BYTE, of);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    }
    return into;
  }
  // So many points of a picture are put there at once.
  private static readonly once = 2 ** 18;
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
    const { gl, wide, tall } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.wide ?? wide, to?.tall ?? tall);
    gl.depthMask(true);
    gl.clearColor(r, g, b, a); gl.clearDepth(1);
    gl.clear(to ? gl.COLOR_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  // Where a point of the canvas is for the card; a whole picture drawn on is as the canvas is.
  put(x: number, y: number): readonly [number, number] {
    const { wide, tall } = this;
    return [x / wide * 2 - 1, 1 - y / tall * 2];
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
  // Whether it has a program, made and used already.
  has({ source, corners = this.corners }: Shaders): boolean {
    return !!this.programs.get(corners)?.get(source)?.known;
  }
  // Programs asked for all together, while nobody is held up by it: some cards are at several of them at once.
  asked(all: readonly Shaders[]): void {
    for (const { source, corners = this.corners } of all) { this.begun(source, corners); }
  }
  // A program before any picture wants it, a step at a time: asked for; and then, once the card has it, used, since a
  // card does the last of its making at its first use. Nothing more is asked of a card that is still at the last, or
  // they would all be one long stop. Whether there is no more to do.
  made({ source, corners = this.corners, boxed, over }: Shaders): boolean {
    const { gl } = this, had = this.programs.get(corners)?.has(source), program = this.begun(source, corners);
    if (program.known || gl.isContextLost()) { return true; }
    if (had && this.busy) { return false; }
    this.asks ??= gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    if (!had || (this.asks && !gl.getProgramParameter(program.made, this.asks.COMPLETION_STATUS_KHR))) { return false; }
    this.blank ??= this.picture(new Uint8Array(1), [1, 1]);
    this.use(source, {}, { blank: this.blank }, corners);
    if (over) { this.onPage(); this.gl.disable(gl.DEPTH_TEST); }
    if (boxed) { this.boxedFirst(); } else { this.draw(new Float32Array(12 * this.each.length)); }
    this.last = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return true;
  }
  // A card may make a program again for each way that it is used: so a spell's is used here as it is in a fight, by
  // boxes told once, over what is there and among whoever stands there.
  private boxedFirst(): void {
    const { gl } = this;
    this.onPage(); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
    this.boxes(new Float32Array(GlCard.box.wide));
  }
  private onPage(): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // Whether the card has come to the end of all it had been given when this was last asked.
  private behind: WebGLSync | null = null;
  through(): boolean {
    const { gl, behind } = this;
    if (behind && gl.getSyncParameter(behind, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) { return false; }
    if (behind) { gl.deleteSync(behind); }
    this.behind = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return !!behind;
  }
  // Until the card has come to the end of what was last made.
  private get busy(): boolean {
    const { gl, last } = this;
    if (last && gl.getSyncParameter(last, gl.SYNC_STATUS) !== gl.SIGNALED) { return true; }
    if (last) { gl.deleteSync(last); this.last = null; }
    return false;
  }
  private last: WebGLSync | null = null;
  private asks?: { COMPLETION_STATUS_KHR: number } | null;
  private blank?: WebGLTexture;
  private begun(source: string, corners: string): Program {
    const by = this.programs.get(corners) ?? new Map<string, Program>(), has = by.get(source);
    if (has) { return has; }
    const program = { made: this.compiled(source, corners), at: new Map<string, null>(), known: false,
      wavers: source.includes('sampler2D noises;'),      told: new Map<string, number>() };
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
    const names = [...each, ...GlCard.box.names, GlCard.box.corner];
    for (const [i, name] of names.entries()) { gl.bindAttribLocation(made, i, name); }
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
    if (!program.wavers) { return; }
    gl.useProgram(made);
    gl.uniform1i(this.at(program, 'noises'), GlCard.unit);
  }
}
