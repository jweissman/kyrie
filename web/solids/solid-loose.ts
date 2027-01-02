import type { Arena } from '../arenas/arena-types';
import type { Lying } from '../arenas/arena-painter';
import { GroundHeights, type Loose } from 'kyr-cartographer';
import type { SolidScene } from './solid-scene';
import type { Solids } from './solids';
import { SolidThings } from './solid-things';

interface Shape { faces: WebGLVertexArrayObject; many: number; wide: number }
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
  constructor(private readonly scene: SolidScene, private readonly from: readonly [number, number]) {}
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
    return { faces: this.scene.shaped(floats, order), many: order.length, wide: Math.hypot(w, h) / 2 };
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
    const { from: [left, top] } = this, floor = this.floors.get(arena) ?? 0;
    this.lie.set(arena, all.flatMap(({ kind, broken, at: [x, y], up: over, turn }) => {
      const shape = broken ? this.part(`${kind}/${broken.piece}`, { kind, ...broken }) : this.shapes.get(kind);
      const up = typeof floor === 'number' ? floor : floor.at([x, y]);
      return shape ? [{ shape, moved: [x - left, y - top, up + over, turn] as const }] : [];
    }));
  }
  each(draw: (moved: Moved) => void): void {
    for (const { shape: { faces, many }, moved } of [...this.lie.values()].flat()) { draw(moved);
      this.scene.shape(faces, many); }
  }
  // As one line, by which it is known whether any has moved.
  get told(): string { return [...this.lie.values()].flat().map(l => l.moved.map(n => n.toFixed(2)).join()).join(' '); }
}
