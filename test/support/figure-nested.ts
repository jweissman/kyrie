import { Bones } from '../../web/arenas/figure/bones';
import type { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Space, type V } from '../../web/arenas/figure/space';

// Whether what is worn over a body lies outside it: each closed limb, trunk and skirt is told as solids of four
// corners, and a place is so deep in it as it is from the nearest of its outer faces.
type Four = readonly [V, V, V, V];
type Mesh = ReturnType<typeof FigureMesh.mesh>;

export class Nested {
  private readonly at: V[];
  constructor(private readonly mesh: Mesh, rows: Float32Array) {
    this.at = Array.from({ length: mesh.corners.length }, (_, n) => {
      const { at, bones: [one, two = one, part = 0] } = mesh.told(n);
      return Space.between(Bones.moved(rows, one, at), Bones.moved(rows, two, at), part);
    });
  }
  // Every corner of a part, and the middle of each of its faces.
  places(part: string): V[] {
    return this.mesh.faced(part).flatMap(face => {
      const [a, b, c] = face.map(n => this.at[n]!) as [V, V, V];
      return [a, b, c, Nested.middle([a, b, c])];
    });
  }
  // How deep a place is in the solids of some parts: 0 outside them all.
  deep(places: readonly V[], parts: readonly string[]): { deep: number; of: string } {
    let most = { deep: 0, of: '' };
    for (const { of, a, b } of this.mesh.limbs) {
      if (!parts.includes(of)) { continue; }
      const [one, two] = [a, b].map(ring => ring.map(n => this.at[n]!)) as [V[], V[]], around = [...one, ...two];
      const low = [0, 1, 2].map(k => Math.min(...around.map(p => p[k]!))),
        high = [0, 1, 2].map(k => Math.max(...around.map(p => p[k]!)));
      const near = places.filter(p => p.every((n, k) => n > low[k]! && n < high[k]!));
      if (!near.length) { continue; }
      for (const four of Nested.solids(one, two)) {
        for (const place of near) {
          const deep = Nested.within(place, four);
          if (deep > most.deep) { most = { deep, of }; }
        }
      }
    }
    return most;
  }
  private static middle(all: readonly V[]): V {
    return all.reduce<V>((sum, at) => Space.plus(sum, at, 1 / all.length), [0, 0, 0]);
  }
  // The corners 1, 2 and 3 of each are its outer face; or a solid has none, and its first two are the axis.
  private static solids(a: readonly V[], b: readonly V[]): Four[] {
    const [one, two] = [this.middle(a), this.middle(b)];
    return a.flatMap((_, i): Four[] => {
      const k = (i + 1) % a.length;
      return [[one, a[i]!, a[k]!, b[i]!], [one, a[k]!, b[k]!, b[i]!], [one, two, b[i]!, b[k]!]];
    });
  }
  private static within(place: V, [o, a, b, c]: Four): number {
    const [x, y, z, p] = [a, b, c, place].map(at => Space.from(o, at)) as [V, V, V, V],
      all = Space.dot(x, Space.cross(y, z));
    if (Math.abs(all) < 1e-6) { return 0; }
    const parts = [Space.dot(p, Space.cross(y, z)) / all, Space.dot(x, Space.cross(p, z)) / all,
      Space.dot(x, Space.cross(y, p)) / all];
    const left = 1 - parts[0]! - parts[1]! - parts[2]!;
    if (left < 0 || parts.some(n => n < 0)) { return 0; }
    const face = Space.cross(Space.from(a, b), Space.from(a, c)), high = Math.abs(all) / (Math.hypot(...face) || 1);
    return Math.max(left * high, 1e-3);
  }
}
