import type { Eyed } from '../own-eyes';
import { lit, moved } from './crowd-words';
import { Looks, type Look } from './inks';
import { Mesh, type Made } from './mesh';
import { Bones } from './bones';
import { Poses } from './poses';

// What of the floor is seen: the place at the canvas's upper left, in squares; its points to a square, and its size;
// and the first and last rows of the floor there are, by which depth is told; and the seconds gone, by which what goes
// round somebody does. over: with the first row at the foot, as in a picture that is drawn from.
export interface Sight { left: number; top: number; unit: number; canvas: readonly [number, number];
    rows: readonly [number, number]; time?: number;
    over?: boolean; eyed?: Eyed | undefined }
// Somebody: where they stand, how high off the floor, and which way they face; the two poses they are between and how
// far (Poses.at); how they look, by number; and how far they lean along the floor, so much to each of their height.
export interface Somebody { at: readonly [number, number]; up?: number; facing: number;
  pose: readonly [number, number, number]; look: number; leans?: readonly [number, number] | undefined; light?: number }
interface Given { vao: WebGLVertexArrayObject; wires: number; parts: Made['parts'] }
// Those who have a part on, as they lie in the buffer, and the faces that part is of.
interface Group { from: number; many: number; first: number; faces: number; open: boolean }

// Everybody on a floor, drawn by the card: one call to each part that a body or its clothes are made in, however many
// have it on. It is drawn in whatever surface
// it is given (web/effects, or the figure's own page), by the same depth as the pillars there; and it leaves its
// context with nothing bound and the depth's mask off.
export class FigureCrowd {
  static readonly each = 12;
  private static readonly none = [0, 0, 0, 0];
  private readonly program: WebGLProgram;
  private readonly given: Given;
  private readonly people: WebGLBuffer;
  private readonly poses: WebGLTexture;
  private readonly looks: WebGLTexture;
  private room = new Float32Array(FigureCrowd.each * 64);
  private groups: Group[] = [];
  // Where the card takes somebody's place and pose.
  private readonly own: readonly number[];
    private readonly named: Record<string, WebGLUniformLocation | null> = {};
  constructor(private readonly gl: WebGL2RenderingContext, { mesh, program = FigureCrowd.asked(gl) }:
    { mesh: Made; program?: WebGLProgram }, private readonly kept: Poses, private readonly looked: Look[]) {
    this.program = this.linked(program);
    this.plainly();
    this.people = gl.createBuffer();
    this.own = ['place', 'pose', 'leans'].map(name => gl.getAttribLocation(this.program, name));
    this.given = this.laid(mesh);
    this.poses = this.table(() => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, Bones.wide / 4, Poses.tall, 0, gl.RGBA, gl.FLOAT, null);
    });
    this.looks = this.table(() => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Looks.wide, looked.length, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        Uint8Array.from(looked.flatMap(l => Looks.row(l))));
    });
  }
  // Its tables are numbers, and not pictures to be multiplied by how clear they are, which whoever else draws with the
  // card may have asked for.
  private plainly(): void { this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
  // Has the card told of the poses that were reckoned since it last was.
  private posed(): void {
    const { kept } = this, living = kept.again();
    for (const [from, many] of [kept.fresh(), [living ?? 0, living === undefined ? 0 : 1], kept.rewritten()] as const) {
      if (many) { this.rows(from, many); }
    }
  }
  private rows(from: number, many: number): void {
    const { gl, kept } = this;
    this.plainly();
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, Bones.wide / 4, many, gl.RGBA, gl.FLOAT,
      kept.rows.subarray(from * Bones.wide, (from + many) * Bones.wide));
  }
  // Has somebody look otherwise from now on.
  dress(n: number, look: Look): void {
    const { gl } = this;
    this.looked[n] = look;
    this.haves = {};
    this.plainly();
    gl.bindTexture(gl.TEXTURE_2D, this.looks);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, n, Looks.wide, 1, gl.RGBA, gl.UNSIGNED_BYTE,
      Uint8Array.from(Looks.row(look)));
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
    private where(name: string): WebGLUniformLocation | null {
    return this.named[name] ??= this.gl.getUniformLocation(this.program, name);
  }
  // The program everybody is drawn by, asked of the card and not waited for: whoever can wait has it begun some while
  // before the crowd is made, and asks with made.
  static asked(gl: WebGL2RenderingContext): WebGLProgram {
    const program = gl.createProgram();
    for (const [kind, words] of [[gl.VERTEX_SHADER, moved], [gl.FRAGMENT_SHADER, lit]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, words);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  }
  // Whether the page would not stand still for it now, as far as the card can tell.
  static made(gl: WebGL2RenderingContext, program: WebGLProgram): boolean {
    const asked = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    return !asked || gl.isContextLost() || !!gl.getProgramParameter(program, asked.COMPLETION_STATUS_KHR);
  }
  private linked(program: WebGLProgram): WebGLProgram {
    const { gl } = this;
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) { return program; }
    const said = gl.getAttachedShaders(program)?.map(s => gl.getShaderInfoLog(s)) ?? [];
    throw new Error(`No figure can be drawn: ${[...said, gl.getProgramInfoLog(program)].join(' ')}`);
  }
  private table(fill: () => void): WebGLTexture {
    const { gl } = this, out = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, out);
    for (const how of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) { gl.texParameteri(gl.TEXTURE_2D, how,
      gl.NEAREST); }
    fill();
    gl.bindTexture(gl.TEXTURE_2D, null);
    return out;
  }
  private laid({ corners, faces, wires, parts }: Made): Given {
    const { gl, program } = this, vao = gl.createVertexArray(), four = Float32Array.BYTES_PER_ELEMENT;
    
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
        let from = 0;
    for (const [name, many] of [['corner', 3], ['middle', 3], ['way', 3], ['hung', 4], ['light', 1], ['one', 4],
      ['two', 4]] as const) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, many, gl.FLOAT, false, Mesh.wide * four, from * four);
      from += many;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.people);
    for (const at of this.own) { gl.enableVertexAttribArray(at); gl.vertexAttribDivisor(at, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    const both = new Uint16Array(faces.length + wires.length);
    both.set(faces);
    both.set(wires, faces.length);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, both, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, wires: faces.length, parts };
  }
  // Which of all the looks have a part on, looked up once for each and not for everybody in every frame.
  private having(name: string): readonly boolean[] {
    return this.haves[name] ??= this.looked.map(({ parts }) => parts.includes(name));
  }
  private haves: Record<string, readonly boolean[]> = {};
  // Everybody once for each part they have on, those with the same part together. Gives how many that is.
  private grouped(people: readonly Somebody[]): number {
    const { looked, given: { parts } } = this, { each } = FigureCrowd;
    let all = 0, n = 0;
    for (const { look } of people) { all += looked[look]!.parts.length; }
    if (this.room.length < all * each) { this.room = new Float32Array(all * each * 2); }
    const { room } = this;
    this.groups = [];
    for (const name in parts) {
      const from = n, [first, faces, open] = parts[name]!, has = this.having(name);
      // There are some thousands of these to a frame, and nothing is made for one.
      for (const one of people) {
        const { at, pose, look, leans } = one;
        if (!has[look]) { continue; }
        const i = n++ * each;
        room[i] = at[0]; room[i + 1] = at[1]; room[i + 2] = one.up ?? 0; room[i + 3] = one.facing;
        room[i + 4] = pose[0]; room[i + 5] = pose[1]; room[i + 6] = pose[2]; room[i + 7] = look;
        room[i + 8] = leans?.[0] ?? 0; room[i + 9] = leans?.[1] ?? 0; room[i + 10] = one.light ?? 1;
      }
      if (n > from) { this.groups.push({ from, many: n - from, first, faces, open }); }
    }
    return n;
  }
  // One call to each part: its faces, or the edges of them. What has an inner side to be seen has that drawn first, a
  // hair behind the outer, so that it never shows through along an edge; of the rest the inner side is left out.
  private drawn(wires = false, flat = wires): void {
    const { gl } = this;
    if (!flat) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); this.called(wires, true); gl.cullFace(gl.BACK); }
    this.called(wires);
    gl.disable(gl.CULL_FACE);
  }
  private called(wires: boolean, inner = false): void {
    const { gl, groups, given, own } = this, wide = FigureCrowd.each * 4;
    for (const { from, many, first, faces, open } of groups) {
      if (inner && !open) { continue; }
      for (const [i, at] of own.entries()) { gl.vertexAttribPointer(at, 4, gl.FLOAT, false, wide,
        from * wide + i * 16); }
      if (wires) { gl.drawElementsInstanced(gl.LINES, faces * 6, gl.UNSIGNED_SHORT, (given.wires + first * 6) * 2,
        many); }
      else { gl.drawElementsInstanced(gl.TRIANGLES, faces * 3, gl.UNSIGNED_SHORT, first * 6, many); }
    }
  }
  private begun(sight: Sight, people: readonly Somebody[]): void {
    const { left, top, unit, canvas, rows, time = 0, over = false, eyed } = sight;
    const { gl } = this, { each } = FigureCrowd;
    const many = this.grouped(people);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.given.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.people);
    gl.bufferData(gl.ARRAY_BUFFER, this.room.subarray(0, many * each), gl.DYNAMIC_DRAW);
    for (const [n, table] of [this.poses, this.looks].entries()) {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, table);
            if (!n) { this.posed(); }
      gl.uniform1i(this.where(n ? 'looks' : 'poses'), n);
    }
        gl.uniform1f(this.where('time'), time);
    gl.uniform4f(this.where('lens'), left, top, unit, over ? 1 : -1);
    // From somebody's own eyes the picture is the right way up, whichever way the page's is laid.
    gl.frontFace(over && !eyed ? gl.CW : gl.CCW);
    gl.uniform2f(this.where('canvas'), ...canvas);
    gl.uniform4fv(this.where('eyes'), eyed?.head ?? FigureCrowd.none);
    gl.uniform4fv(this.where('looks_'), eyed?.looks ?? FigureCrowd.none);
    gl.uniform1f(this.where('across'), canvas[0] / canvas[1]);
    gl.uniform2f(this.where('rows'), rows[0], rows[1] - rows[0]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
  }
  private ended(): void {
    const { gl } = this;
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.frontFace(gl.CCW);
    gl.bindVertexArray(null);
  }
  // Gives back what of the card's it has, but for the program, which another crowd may be drawn by.
  free(): void {
    const { gl } = this;
    gl.deleteVertexArray(this.given.vao);
    gl.deleteBuffer(this.people);
    for (const table of [this.poses, this.looks]) { gl.deleteTexture(table); }
  }
  // wires: with the edges of every face over it; black: their outline alone.
  draw(sight: Sight, people: readonly Somebody[], { wires = false, black = false } = {}): void {
    const { gl } = this;
    this.begun(sight, people);
    gl.depthFunc(gl.LEQUAL);
    gl.uniform3f(this.where('fall'), 0, 0, 0);
    gl.uniform4f(this.where('shade'), 0, 0, 0, 0);
    gl.uniform1f(this.where('black'), black ? 1 : 0);
    // The faces a little back, so that their edges lie over them.
    if (wires) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); }
    this.drawn();
    if (wires) {
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.uniform4f(this.where('shade'), 0.05, 0.04, 0.03, 0.6);
      this.drawn(true);
    }
    this.ended();
  }
  // Their shadows, flat on the floor and each point of it once: fall is how far one square of height reaches, east and
  // south; dark, how dark it is; and deep, its own depth just over the floor's.
  shadows(sight: Sight, people: readonly Somebody[], { fall = [0.5, 0.8], dark = 0.42, deep = 0.89 }:
    { fall?: readonly [number, number]; dark?: number; deep?: number } = {}): void {
    const { gl } = this;
    this.begun(sight, people);
    gl.depthFunc(gl.LESS);
    gl.uniform3f(this.where('fall'), ...fall, deep);
    gl.uniform4f(this.where('shade'), 0.03, 0.03, 0.05, dark);
    this.drawn(false, true);
    this.ended();
  }
}
