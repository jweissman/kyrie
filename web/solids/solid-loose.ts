import type { Arena } from '../arenas/arena-types';
import type { Lying } from '../arenas/arena-painter';
import { GroundHeights, type Loose } from 'kyr-cartographer';
import type { SolidScene } from './solid-scene';
import type { Solids } from './solids';
import { SolidThings } from './solid-things';

interface Shape { id: number; faces: WebGLVertexArrayObject; many: number; wide: number }
// Where one is now: its middle on the place's own ground, how high, and how far it is turned.
type Moved = readonly [x: number, y: number, z: number, turn: number];

// What is loose in a place of solids, each a solid of its own that lies where it was left: the same things, pushed and
// broken by the same hand, as in any other place (ArenaLoose). Those of a floor that nobody is on lie where they lay.
export class SolidLoose {
  // A fight puts jars in every place (HallJars), and some have none of their own.
  private static readonly jar = { kind: 'urn', foot: 0.23, high: 0.83 } as const;
  private readonly shapes = new Map<string, Shape | undefined>();
  private readonly lie = new Map<string, { shape: Shape; moved: Moved }[]>();
  private readonly floors = new Map<string, number | GroundHeights>();
  private next = 0;
  private telling?: string;
  constructor(private readonly scene: Pick<SolidScene, 'shaped' | 'shape'>,
    private readonly from: readonly [number, number]) {}
  // A floor of the place as it is told of first.
  ahead({ kind, loose = [], storeyed }: Arena): void {
    if (this.lie.has(kind)) { return; }
    this.floors.set(kind, storeyed?.ground ? new GroundHeights(storeyed.ground) : storeyed?.up ?? 0);
    for (const one of [...loose, SolidLoose.jar]) { this.shape(one); }
    this.lies(kind, loose.map(one => ({ ...one, up: 0, turn: one.turn * Math.PI / 8 })));
  }
  private shape(one: Pick<Loose, 'kind' | 'foot' | 'high'>): void {
    if (this.shapes.has(one.kind)) { return; }
    const made = SolidThings.shape(one);
    this.shapes.set(one.kind, made && this.held(made, one));
  }
  private held({ floats, faces: { order } }: Solids, { foot }: Pick<Loose, 'foot'>): Shape {
    const [w, h] = typeof foot === 'number' ? [foot * 2, foot * 2] as const : foot;
    return { id: this.next++, faces: this.scene.shaped(floats, order), many: order.length, wide: Math.hypot(w, h) / 2 };
  }
  // A piece of one that is broken, made when it first lies somewhere.
  private part(key: string, one: Pick<Loose, 'kind' | 'foot' | 'high'>): Shape | undefined {
    if (!this.shapes.has(key)) {
      this.shapes.set(key, this.has(one.kind) ? this.held(SolidThings.part(one), one) : undefined);
    }
    return this.shapes.get(key);
  }
  // Whether one of a kind is drawn here, and so by no picture.
  has(kind: string): boolean { return !!this.shapes.get(kind); }
  // As they lie now on the floor that is played on.
  lies(arena: string, all: readonly Lying[]): void {
    const { from: [left, top] } = this, floor = this.floors.get(arena) ?? 0, was = this.lie.get(arena);
    let next: typeof was, at = 0;
    for (const { kind, broken, at: [x, y], up: over, turn } of all) {
      const shape = broken ? this.part(`${kind}/${broken.piece}`, { kind, ...broken }) : this.shapes.get(kind);
      const up = (typeof floor === 'number' ? floor : floor.at([x, y])) + over, dx = x - left, dy = y - top;
      if (!shape) { continue; }
      const known = was?.[at];
      if (known && known.shape === shape && Object.is(known.moved[0], dx) && Object.is(known.moved[1], dy)
        && Object.is(known.moved[2], up) && Object.is(known.moved[3], turn)) { next?.push(known); }
      else { (next ??= was?.slice(0, at) ?? []).push({ shape, moved: [dx, dy, up, turn] }); }
      at++;
    }
    if (was && !next && at === was.length) { return; }
    this.lie.set(arena, next ?? was?.slice(0, at) ?? []);
    this.telling = undefined;
  }
  each(draw: (moved: Moved) => void): void {
    for (const all of this.lie.values()) {
      for (const { shape: { faces, many }, moved } of all) { draw(moved); this.scene.shape(faces, many); }
    }
  }
  // Geometry also matters when a whole thing becomes a piece at the same place.
  get told(): string {
    if (this.telling !== undefined) { return this.telling; }
    const lines = [];
    for (const all of this.lie.values()) {
      for (const { shape, moved } of all) { lines.push(`${shape.id}:${moved.map(n => n.toFixed(2)).join()}`); }
    }
    return this.telling = lines.join(' ');
  }
}
