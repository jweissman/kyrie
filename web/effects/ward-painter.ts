import { BuiltMesh } from '../built/built-mesh';
import { WardBuilt, type WardPart } from '../built/ward-built';
import type { Storeyed } from '../arenas/arena-types';
import type { GlCard } from './gl-card';
import { ward, wardCorners } from './ward-shader';

// The numbers of one frame for all the buildings of it: as ward-shader has them.
export interface WardSeen { eye: readonly number[]; page: readonly number[]; sky: readonly number[];
  fog: readonly number[]; rows: readonly [top: number, high: number] }
interface Run { first: number; many: number; part: number; ground: boolean }
interface Made { ward: WardBuilt<BuiltMesh>; drawn: WebGLVertexArrayObject }

// The buildings of a ward that nobody goes into, drawn by the card storey by storey (WardBuilt), each thinned by itself
// where it stands before somebody.
export class WardPainter {
  // Where the light of the sky comes from, and how strong it is to what there is everywhere.
  private static readonly sun = [-0.5, 0.42, 0.757, 0.95] as const;
  private static readonly foot = 0.7;
  private static readonly none = [0, 0, 1, 0] as const;
  // By the storeys of it: each of them tells the same buildings again.
  private readonly made = new Map<string, Made>();
  private program?: WebGLProgram;
  private readonly at = new Map<string, WebGLUniformLocation | null>();
  constructor(private readonly card: GlCard) {}
  // Its program and its faces, before they are wanted.
  ahead(of: Storeyed): void { this.of(of); this.program ??= this.compiled(); }
  private of(of: Storeyed): Made {
    const key = of.all.map(s => s.arena).join(' '), had = this.made.get(key);
    if (had) { return had; }
    const ward = new WardBuilt(of.masses ?? [], of.all, new BuiltMesh()), made = { ward, drawn: this.kept(ward.mesh) };
    this.made.set(key, made);
    return made;
  }
  private kept(mesh: BuiltMesh): WebGLVertexArrayObject {
    const { gl } = this.card, drawn = gl.createVertexArray(), { wide } = BuiltMesh;
    gl.bindVertexArray(drawn);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    for (const [i, [many, from]] of ([[3, 0], [2, 12], [2, 20]] as const).entries()) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, many, gl.FLOAT, false, wide, from);
    }
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.BYTE, true, wide, 28);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, wide, 32);
    gl.bindVertexArray(null);
    this.card.back();
    return drawn;
  }
  private compiled(): WebGLProgram {
    const { gl } = this.card, made = gl.createProgram();
    for (const [kind, words] of [[gl.VERTEX_SHADER, wardCorners], [gl.FRAGMENT_SHADER, ward]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, words); gl.compileShader(shader); gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    return made;
  }
  private told(name: string, all: readonly number[]): void {
    const { gl } = this.card, { at } = this;
    if (!at.has(name)) { at.set(name, gl.getUniformLocation(this.program!, name)); }
    gl.uniform4fv(at.get(name)!, all);
  }
  // Those between one storey and the next, by its place among them. left: how much of each building is to be seen, by
  // its place, all of it where nothing is said; thinned: those alone that are less than whole, or those that are.
  storey(of: Storeyed, at: number, seen: WardSeen, { field, left, thinned, about }: { field: WebGLTexture;
    left: ReadonlyMap<number, number>; thinned?: boolean; about: readonly number[] }): void {
    const { ward: { parts }, drawn } = this.of(of), { gl } = this.card;
    const own = parts.filter(p => p.storey === at && (thinned === undefined || left.has(p.mass) === thinned));
    if (!own.length) { return; }
    gl.useProgram(this.program ??= this.compiled());
    gl.bindVertexArray(drawn);
    gl.bindTexture(gl.TEXTURE_2D, field);
    for (const name of ['eye', 'page', 'sky', 'fog'] as const) { this.told(name, seen[name]); }
    this.told('lies', [of.up, ...seen.rows, of.all[at]!.up]);
    this.told('sun', WardPainter.sun);
    // The ground stays where it is, but for what is open about somebody.
    for (const { first, many, part, ground: low } of WardPainter.runs(own, left, of.masses!)) {
      this.told('thin', [low ? 1 : part, WardPainter.foot, 0, 0]);
      this.told('hole', low && part < 1 ? [...about, 0.85 * (1 - part)] : WardPainter.none);
      gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, first * 4);
    }
    gl.bindVertexArray(null);
    this.card.back();
  }
  // Those that lie one after another and are as whole as each other, told together.
  private static runs(parts: readonly WardPart[], left: ReadonlyMap<number, number>,
    masses: NonNullable<Storeyed['masses']>): Run[] {
    const out: Run[] = [];
    for (const { mass, first, many } of parts) {
      const part = left.get(mass) ?? 1, last = out.at(-1), own = !!masses[mass]!.ground;
      const goes = last?.part === part && last.ground === own && last.first + last.many === first;
      if (goes) { last.many += many; } else { out.push({ first, many, part, ground: own }); }
    }
    return out;
  }
}
