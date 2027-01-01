import { ArenaWell } from '../arenas/arena-well';
import { BuiltMesh } from '../built/built-mesh';
import { WardBuilt, type WardPart } from '../built/ward-built';
import type { Storeyed } from '../arenas/arena-types';
import type { GlCard, Shaders } from './gl-card';
import { ward, wardCorners } from './ward-shader';

// The numbers of one frame for all the buildings of it: as ward-shader has them. up, row: how high whoever plays is,
// and how far down the floor; rows: where the rows of the floor begin that they are on, and how many there are.
export interface WardSeen { eye: readonly number[]; page: readonly number[]; sky: readonly number[];
  fog: readonly number[]; well: readonly number[]; up: number; row: number;
  rows: readonly [top: number, high: number] }
// ground: 1 of solid ground, 0 of a building; shut: how much of it is not opened about anybody, from 0 to 1.
interface Run { first: number; many: number; ground: number; shut: number }
interface Made { ward: WardBuilt<BuiltMesh>; drawn: WebGLVertexArrayObject }

// The buildings of a ward that nobody goes into, and its stairs, drawn by the card storey by storey (WardBuilt), and
// open about whoever plays (ArenaWell).
export class WardPainter {
  // Where the light of the sky comes from, and how strong it is to what there is everywhere.
  private static readonly sun = [-0.5, 0.42, 0.757, 0.95] as const;
  // By the storeys of it: each of them tells the same buildings again.
  private readonly made = new Map<string, Made>();
  // How dark earth is that is cut open.
  private static readonly earth = 0.6;
  constructor(private readonly card: GlCard) {}
  static readonly shaders: Shaders = { source: ward, corners: wardCorners };
  // Its faces, before they are wanted.
  ahead(of: Storeyed): void { this.of(of); }
  private of(of: Storeyed): Made {
    const key = of.all.map(s => s.arena).join(' '), had = this.made.get(key);
    if (had) { return had; }
    const ward = new WardBuilt(of.masses ?? [], of.stairs ?? [], of.all, new BuiltMesh());
    const made = { ward, drawn: this.kept(ward.mesh) };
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
  // Those between one storey and the next, by its place among them.
  storey(of: Storeyed, at: number, { up, row, rows, ...seen }: WardSeen,
    field: WebGLTexture): void {
    const { ward: { parts }, drawn } = this.of(of), { card, card: { gl } } = this, { sun } = WardPainter;
    const own = parts.filter(p => p.storey === at);
    if (!own.length) { return; }
    const same = { ...seen, sun, lies: [up, ...rows, of.all[at]!.up] }, masses = of.masses ?? [];
    const runs = WardPainter.runs(own, mass => {
      const stair = of.stairs?.[mass - masses.length];
      return { ground: masses[mass]?.ground ? 1 : 0, shut: stair ? 1 - ArenaWell.behind(stair, row) : 0 };
    });
    // Where solid ground is open there is no more than dark earth behind it, and that hides nobody.
    const earth = seen.well[3] ? runs.filter(r => r.ground) : [];
    for (const [i, { first, many, ground, shut }] of [...earth, ...runs].entries()) {
      const behind = i < earth.length;
      gl.depthMask(!behind);
      card.use(ward, { ...same, who: behind ? [row, 1, WardPainter.earth, 1] : [row, ground, 0, shut] }, { field },
        wardCorners);
      gl.bindVertexArray(drawn);
      gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, first * 4);
    }
    gl.bindVertexArray(null);
    card.back();
  }
  // Those that lie one after another and are of one sort, told together.
  private static runs(parts: readonly WardPart[], sort: (mass: number) => Pick<Run, 'ground' | 'shut'>): Run[] {
    const out: Run[] = [];
    for (const { mass, first, many } of parts) {
      const last = out.at(-1), { ground, shut } = sort(mass);
      if (last?.ground === ground && last.shut === shut && last.first + last.many === first) { last.many += many; }
      else { out.push({ first, many, ground, shut }); }
    }
    return out;
  }
}
