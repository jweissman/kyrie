import { Extent } from './extent';
import type { StructureMass } from 'kyr-cartographer';
import type { Flight } from '../arenas/arena-types';
import type { Faces } from './built-mesh';
import { BuiltForms } from './built-forms';
import { BuiltRoofs } from './built-roofs';
import { BuiltStairs } from './built-stairs';
import type { BuiltMass } from './built-types';
import { BuiltWalls } from './built-walls';
import { Flat } from './flat';

interface Storey { floor: number; up: number }
// So much of one building as stands between one storey and the next: which building, by its place among them all, the
// stairs after the rest; which storey it stands on; and where its faces are in the mesh.
export interface WardPart { mass: number; storey: number; first: number; many: number }

// The buildings of a ward that nobody goes into, made into faces once, storey by storey from the lowest, and on each
// those furthest from the eye first: what is over a storey is laid after all that stands on it.
export class WardBuilt<Mesh extends Faces> {
  readonly parts: readonly WardPart[];
  readonly masses: readonly BuiltMass[];
  // storeys: which floor each is, and how high that lies, the lowest first. mesh: who takes its faces.
  constructor(all: readonly StructureMass[], stairs: readonly Flight[], storeys: readonly Storey[],
    readonly mesh: Mesh) {
    this.masses = all.map(m => WardBuilt.built(m));
    const order = [...all.map((m, i) => ({ i, last: Extent.of(m.outline.map(p => p[1]))[1] })),
      ...stairs.map(({ at: [, y, , h] }, i) => ({ i: all.length + i, last: y + h }))].sort((a, b) => a.last - b.last);
    this.parts = storeys.flatMap(({ up, floor }, storey) => order.flatMap(({ i }) => {
      const first = this.mesh.faces, from = storey ? up : -Infinity;
      const flight = stairs[i - all.length];
      if (!flight) { this.storey(all[i]!, { i, from, to: storeys[storey + 1]?.up ?? Infinity, up, floor }); }
      else if (flight.from === up) {
        new BuiltStairs(mesh).of(flight, { thing: i + 1, own: WardBuilt.own(flight.id) });
      }
      return this.mesh.faces > first ? [{ mass: i, storey, first, many: this.mesh.faces - first }] : [];
    }));
  }
  private storey(all: StructureMass, { i, from, to, up, floor }: Storey & { i: number; from: number;
    to: number }): void {
    const { id, doors = [], form } = all;
    if (form) { new BuiltForms(this.mesh, { thing: i + 1, own: WardBuilt.own(id) }, [from, to]).put(form,
      all); return; }
    const mass = this.masses[i]!, top = mass.foot + mass.high, walls = new BuiltWalls(this.mesh);
    if (top <= from || mass.foot >= to) { return; }
    const how = { thing: i + 1, own: WardBuilt.own(id) };
    walls.of(mass, [from, to], how);
    for (const { at, floor: on } of doors) { if (on === floor) { walls.door(at, mass, up, how); } }
    if (top > to) { return; }
    new BuiltRoofs(this.mesh).on(mass, top, how);
    for (const at of WardBuilt.chimneys(mass, how.own)) { walls.chimney(at, [top, top + mass.rise + 0.7], how); }
  }
  // A number from 0 to 255 that is the same one's for ever.
  private static own(id: string): number {
    let n = 2166136261;
    for (const c of id) { n = Math.imul(n ^ c.codePointAt(0)!, 16777619); }
    return (n ^ n >>> 13) & 255;
  }
  // How it is built, by what is told of it: how steep its roof is goes by how wide it is.
  private static built({ ground, blind, outline, from, to, roof, along, stuff,
    cover = stuff === 'stone' ? 'slate' : 'tile' }: StructureMass): BuiltMass {
    if (ground) { return { outline, foot: from, high: to - from, rise: 0, roof: 'none', walls: 'rubble',
      covered: 'earth',
      storeys: 1, windows: 'none' }; }
    const walls = stuff === 'stone' ? 'ashlar' : stuff;
    if (blind) { return { outline, foot: from, high: to - from, rise: 0, roof: 'none', walls, covered: walls,
      storeys: 1,
      windows: 'none' }; }
    const high = to - from, turned = along === undefined ? {} : { along: along / 4 };
    const { half } = BuiltRoofs.ridge({ outline, ...turned });
    const rise = { gable: half * 1.05, hip: half * 0.9, flat: 0.4, spire: 3 + half * 3.2 }[roof];
    return { outline, foot: from, high, rise, roof, ...turned, walls, covered: cover,
      storeys: Math.max(1, Math.round(high / 2)), windows: 'small' };
  }
  // One or two to a house, near the ends of its ridge.
  private static chimneys(mass: BuiltMass, own: number): (readonly [number, number])[] {
    const { outline, roof, walls } = mass, [x, y] = Flat.middle(outline);
    if (roof !== 'gable' && roof !== 'hip' || walls === 'ashlar' && own % 3) { return []; }
    const { across: [a, b] } = BuiltRoofs.ridge(mass), along = outline.map(p => p[0] * b - p[1] * a);
    const [from, to] = Extent.of(along), long = (to - from) / 2 - 1.1, side = own % 2 ? 1 : -1;
    const at = [side, ...long > 3.5 && own % 5 ? [-side] : []];
    return at.map(s => [x + b * long * s + a * 0.5, y - a * long * s + b * 0.5] as const);
  }
}
