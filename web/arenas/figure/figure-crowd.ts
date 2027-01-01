import { lit, moved } from './crowd-words';
import { Looks, type Look } from './inks';
import { Mesh, type Made } from './mesh';
import type { Poses } from './poses';

// What of the floor is seen: the place at the canvas's upper left, in squares; its points to a square, and its size;
// and the first and last rows of the floor there are, by which depth is told.
export interface Sight { left: number; top: number; unit: number; canvas: readonly [number, number]; rows: readonly [number, number] }
// Somebody: where they stand, how high off the floor, and which way they face; the two poses they are between and how
// far (Poses.at); and how they look, by number.
export interface Somebody { at: readonly [number, number]; up?: number; facing: number; pose: readonly [number, number, number]; look: number }
interface Given { vao: WebGLVertexArrayObject; faces: number; wires: number; off: number }

// Everybody on a floor, drawn by the card: one mesh, one call, however many they are. It is drawn in whatever surface
// it is given (web/effects, or the figure's own page), by the same depth as the pillars there; and it leaves its
// context with nothing bound and the depth's mask off.
export class FigureCrowd {
  static readonly each = 8;
  private readonly program: WebGLProgram;
  private readonly given: Given;
  private readonly people: WebGLBuffer;
  private readonly poses: WebGLTexture;
  private readonly looks: WebGLTexture;
  private room = new Float32Array(FigureCrowd.each * 64);
  private readonly where: (name: string) => WebGLUniformLocation | null;
  constructor(private readonly gl: WebGL2RenderingContext, mesh: Made, poses: Poses, looks: readonly Look[]) {
    this.program = this.linked();
    const named: Record<string, WebGLUniformLocation | null> = {};
    this.where = name => named[name] ??= gl.getUniformLocation(this.program, name);
    this.people = gl.createBuffer();
    this.given = this.laid(mesh);
    this.poses = this.table(() => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, poses.rows.length / poses.tall / 4, poses.tall, 0, gl.RGBA, gl.FLOAT, poses.rows);
    });
    this.looks = this.table(() => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Looks.wide, looks.length, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        Uint8Array.from(looks.flatMap(l => Looks.row(l))));
    });
  }
  private linked(): WebGLProgram {
    const { gl } = this, program = gl.createProgram();
    for (const [kind, words] of [[gl.VERTEX_SHADER, moved], [gl.FRAGMENT_SHADER, lit]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, words);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(shader) ?? 'No figure can be drawn'); }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { throw new Error(gl.getProgramInfoLog(program) ?? 'No figure can be drawn'); }
    return program;
  }
  private table(fill: () => void): WebGLTexture {
    const { gl } = this, out = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, out);
    for (const how of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) { gl.texParameteri(gl.TEXTURE_2D, how, gl.NEAREST); }
    fill();
    gl.bindTexture(gl.TEXTURE_2D, null);
    return out;
  }
  private laid({ corners, faces, wires }: Made): Given {
    const { gl, program } = this, vao = gl.createVertexArray(), four = Float32Array.BYTES_PER_ELEMENT;
    const take = (names: readonly (readonly [string, number])[], wide: number, each: number): void => {
      let from = 0;
      for (const [name, many] of names) {
        const at = gl.getAttribLocation(program, name);
        if (at >= 0) {
          gl.enableVertexAttribArray(at);
          gl.vertexAttribPointer(at, many, gl.FLOAT, false, wide * four, from * four);
          gl.vertexAttribDivisor(at, each);
        }
        from += many;
      }
    };
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    take([['corner', 3], ['middle', 3], ['way', 3], ['hung', 4], ['light', 1], ['one', 4], ['two', 4]], Mesh.wide, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.people);
    take([['place', 4], ['pose', 4]], FigureCrowd.each, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    const both = new Uint16Array(faces.length + wires.length);
    both.set(faces);
    both.set(wires, faces.length);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, both, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, faces: faces.length, wires: wires.length, off: faces.length * 2 };
  }
  private begun({ left, top, unit, canvas, rows }: Sight, people: readonly Somebody[]): void {
    const { gl, where } = this, { each } = FigureCrowd;
    if (this.room.length < people.length * each) { this.room = new Float32Array(people.length * each * 2); }
    for (const [n, { at, up = 0, facing, pose, look }] of people.entries()) {
      this.room.set([at[0], at[1], up, facing, pose[0], pose[1], pose[2], look], n * each);
    }
    gl.useProgram(this.program);
    gl.bindVertexArray(this.given.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.people);
    gl.bufferData(gl.ARRAY_BUFFER, this.room.subarray(0, people.length * each), gl.DYNAMIC_DRAW);
    for (const [n, table] of [this.poses, this.looks].entries()) {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, table);
      gl.uniform1i(where(n ? 'looks' : 'poses'), n);
    }
    gl.uniform4f(where('lens'), left, top, unit, 0);
    gl.uniform2f(where('canvas'), ...canvas);
    gl.uniform2f(where('rows'), rows[0], rows[1] - rows[0]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
  }
  private ended(): void {
    const { gl } = this;
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.bindVertexArray(null);
  }
  // wires: with the edges of every face over it; black: their outline alone.
  draw(sight: Sight, people: readonly Somebody[], { wires = false, black = false } = {}): void {
    const { gl, where, given } = this;
    this.begun(sight, people);
    gl.depthFunc(gl.LEQUAL);
    gl.uniform3f(where('fall'), 0, 0, 0);
    gl.uniform4f(where('shade'), 0, 0, 0, 0);
    gl.uniform1f(where('black'), black ? 1 : 0);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    gl.drawElementsInstanced(gl.TRIANGLES, given.faces, gl.UNSIGNED_SHORT, 0, people.length);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (wires) {
      gl.uniform4f(where('shade'), 0.05, 0.04, 0.03, 0.6);
      gl.drawElementsInstanced(gl.LINES, given.wires, gl.UNSIGNED_SHORT, given.off, people.length);
    }
    this.ended();
  }
  // Their shadows, flat on the floor and each point of it once: fall is how far one square of height reaches, east and
  // south; dark, how dark it is; and deep, its own depth just over the floor's.
  shadows(sight: Sight, people: readonly Somebody[], { fall = [0.5, 0.8], dark = 0.42, deep = 0.89 }:
    { fall?: readonly [number, number]; dark?: number; deep?: number } = {}): void {
    const { gl, where, given } = this;
    this.begun(sight, people);
    gl.depthFunc(gl.LESS);
    gl.uniform3f(where('fall'), ...fall, deep);
    gl.uniform4f(where('shade'), 0.03, 0.03, 0.05, dark);
    gl.drawElementsInstanced(gl.TRIANGLES, given.faces, gl.UNSIGNED_SHORT, 0, people.length);
    this.ended();
  }
}
