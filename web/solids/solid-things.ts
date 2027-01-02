import type { StructureFixture } from 'kyr-cartographer';
import type { Loose } from 'kyr-cartographer';
import type { Finish, Line, SolidStuff, U, V } from './solid-types';
import { Solids } from './solids';

// What a thing is drawn in: how far it goes across and down from its middle when it faces the foot of the page, and how
// high it stands.
interface Room { a: number; b: number; high: number }
type Foot = readonly [x: number, y: number, wide: number, deep: number];
const wood = { stuff: 'wood', round: 0.02, fine: 1.4 } as const, stone = { stuff: 'wall', round: 0.05, rough: 0.03, fine: 1.4 } as const;

// Every thing of a place's record, made of solids as its record has it (DR-756): of its kind, on its own foot, facing
// its side and as high as it stands. What is loose is made by itself, about its own middle, and moved by the card.
export class SolidThings {
  private readonly drawn: Partial<Record<StructureFixture['kind'], (room: Room) => void>> = {
    counter: this.counter.bind(this), table: this.table.bind(this), bench: this.seat.bind(this),
      stool: this.stool.bind(this),
    barrel: this.barrel.bind(this), urn: this.urn.bind(this), crate: this.crate.bind(this),
      chest: this.chest.bind(this),
    shelf: this.shelf.bind(this), settle: this.settle.bind(this), pew: this.settle.bind(this),
      altar: this.altar.bind(this),
    bed: this.bed.bind(this), candlestand: this.stand.bind(this), coffin: this.coffin.bind(this),
      sacks: this.sacks.bind(this),
    hay: this.hay.bind(this), manger: this.manger.bind(this), trough: this.trough.bind(this),
      handpump: this.pump.bind(this),
    tomb: this.grave.bind(this), milestone: this.grave.bind(this), graveslab: this.slab.bind(this),
      wayside: this.cross.bind(this),
    millstone: this.millstone.bind(this), mooringpost: this.post.bind(this), hearth: this.hearth.bind(this) };
  // Where the one that is being made has its middle, how high that floor is, and how many quarters it is turned.
  private at: V = [0, 0, 0];
  private turn = 0;
  constructor(private readonly of: Solids) {}
  // Whether there is a way to make one; what has none is made by whoever makes the place.
  has(kind: string): boolean { return kind in this.drawn; }
  put({ kind, facing, high = 0 }: Pick<StructureFixture, 'kind' | 'facing' | 'high'>, [x, y, w, h]: Foot, up: number): boolean {
    const make = this.drawn[kind], turn = (facing + 3) % 4;
    if (!make) { return false; }
    [this.at, this.turn] = [[x + w / 2, y + h / 2, up], turn];
    make(turn % 2 ? { a: h / 2, b: w / 2, high } : { a: w / 2, b: h / 2, high });
    return true;
  }
  // One that is loose, lying as it is told of first (Loose); nothing where there is no way to make it.
  static shape({ kind, foot, high }: Pick<Loose, 'kind' | 'foot' | 'high'>): Solids | undefined {
    const of = new Solids(), [w, h] = typeof foot === 'number' ? [foot * 2, foot * 2] as const : foot;
    const made = new SolidThings(of).put({ kind: kind.split('-')[0] as StructureFixture['kind'], facing: 1, high: high / 1.15 }, [-w / 2, -h / 2, w, h], 0);
    return made ? of : undefined;
  }
  // A piece of one that is broken: a shard of it, or a board.
  static part({ kind, foot, high }: Pick<Loose, 'kind' | 'foot' | 'high'>): Solids {
    const of = new Solids(), [w, h] = typeof foot === 'number' ? [foot * 2, foot * 2] as const : foot;
    const clay = kind.startsWith('urn'), up = Math.max(0.025, high / 2.3);
    of.piece({ at: [0, 0, up], half: [w / 2, h / 2, up], ...clay ? { stuff: 'clay', round: 0.03, taper: 0.35 } as const
      : { ...wood, shade: 0.95 } });
    return of;
  }
  private on([x, y, z]: V): V {
    const { at: [a, b, c], turn } = this, [p, q] = ([[x, y], [-y, x], [-x, -y], [y, -x]] as const)[turn]!;
    return [a + p, b + q, c + z];
  }
  private box(at: V, [a, b, c]: V, look: Finish): void { this.of.piece({ at: this.on(at), half: this.turn % 2
    ? [b, a, c] : [a, b, c], ...look }); }
  private beam(from: V, to: V, size: U, look: Finish): void { this.of.beam(this.on(from), this.on(to), size, look); }
  // What is turned on a wheel: of what, how light, and of how many sides.
  private round(at: V, line: Line, [stuff, shade = 1, sides = 16]: readonly [SolidStuff, number?, number?]): void {
    this.of.turned(this.on(at), line, stuff, { sides, shade });
  }
  private counter({ a, b, high }: Room): void {
    this.box([0, 0, high / 2 - 0.05], [a - 0.06, b - 0.1, high / 2 - 0.05], { ...wood, shade: 0.75 });
    this.box([0, 0, high - 0.05], [a, b, 0.05], { ...wood, shade: 1.1 });
    for (let x = -a + 0.3; x < a; x += 0.7) { this.box([x, b - 0.09, high / 2 - 0.05], [0.04, 0.03, high / 2 - 0.1],
      { ...wood, shade: 0.9 }); }
  }
  private table({ a, b, high }: Room): void {
    this.box([0, 0, high - 0.05], [a, b, 0.05], wood);
    for (const s of [-1, 1]) { for (const t of [-1, 1]) { this.box([s * (a - 0.1), t * (b - 0.1), high / 2 - 0.05],
      [0.06, 0.06, high / 2 - 0.05], wood); } }
    this.box([0, 0, 0.2], [a - 0.12, 0.05, 0.05], wood);
  }
  private seat({ a, b, high }: Room): void {
    this.box([0, 0, high - 0.04], [a, b, 0.045], wood);
    for (const s of [-1, 1]) { this.box([s * (a - 0.2), 0, high / 2 - 0.04], [0.05, b * 0.8, high / 2 - 0.04], wood); }
  }
  private stool({ a, high }: Room): void {
    this.round([0, 0, high - 0.07], [[a * 0.94, 0], [a, 0.02], [a, 0.06], [0, 0.07]], ['wood', 1.05]);
    for (let i = 0; i < 3; i++) {
      const [c, s] = [Math.cos(i * 2.094 + 0.5), Math.sin(i * 2.094 + 0.5)];
      this.beam([c * a * 0.95, s * a * 0.95, 0], [c * a * 0.5, s * a * 0.5, high - 0.06], [0.06, 0.06], wood);
    }
  }
  private barrel({ a, high }: Room): void {
    this.round([0, 0, 0], [[a * 0.8, 0], [a * 0.95, high * 0.25], [a, high * 0.5], [a * 0.95, high * 0.75], [a * 0.8, high], [a * 0.74, high - 0.03], [0, high - 0.03]], ['wood', 0.9, 18]);
    for (const z of [0.16, 0.78]) { this.round([0, 0, high * z], [[a * 0.9, 0], [a * 0.97, 0.01], [a * 0.97, 0.05], [a * 0.9, 0.06]], ['iron', 0.9, 18]); }
  }
  private urn({ a, high }: Room): void {
    this.round([0, 0, 0], [[a * 0.5, 0], [a * 0.85, high * 0.22], [a, high * 0.5], [a * 0.8, high * 0.76],
      [a * 0.46, high * 0.88], [a * 0.6, high], [a * 0.44, high - 0.02],
      [a * 0.4, high * 0.86]], ['clay', this.of.chance.of(0.55, 0.7)]);
    // Its mouth is dark, and a band goes about its shoulder, by which it is told from above as a jar.
    this.round([0, 0, high * 0.9], [[a * 0.42, 0], [0, 0.002]], ['iron']);
    this.round([0, 0, high * 0.62], [[a * 0.9, 0], [a * 0.97, 0.015], [a * 0.93, 0.05], [a * 0.86, 0.06]], ['clay', 0.32]);
  }
  private crate({ a, b, high }: Room): void {
    this.box([0, 0, high / 2], [a - 0.03, b - 0.03, high / 2 - 0.03], { ...wood, shade: 0.85 });
    for (const z of [0.05, high - 0.05]) {
      for (const s of [-1, 1]) { this.box([0, s * (b - 0.02), z], [a, 0.025, 0.05], wood);
        this.box([s * (a - 0.02), 0, z], [0.025, b, 0.05], wood); }
    }
    for (const s of [-1, 1]) { for (const t of [-1, 1]) { this.box([s * (a - 0.02), t * (b - 0.02), high / 2],
      [0.04, 0.04, high / 2], wood); } }
  }
  private chest({ a, b, high }: Room): void {
    this.box([0, 0, high * 0.35], [a, b, high * 0.35], { ...wood, shade: 0.8 }); this.box([0, 0, high * 0.84],
      [a + 0.01, b + 0.01, high * 0.16], { ...wood, round: 0.08 });
    for (const s of [-0.6, 0.6]) { this.box([a * s, 0, high / 2], [0.035, b + 0.02, high / 2 + 0.01], { stuff: 'iron' }); }
  }
  // Its back is to the wall, and there are crocks on it.
  private shelf({ a, b, high }: Room): void {
    const { of: { chance: r } } = this;
    for (const s of [-1, 1]) { this.box([s * (a - 0.04), 0, high / 2], [0.04, b, high / 2], wood); }
    this.box([0, -b + 0.03, high / 2], [a, 0.03, high / 2], { ...wood, shade: 0.7 });
    for (let z = 0.15; z < high; z += (high - 0.2) / 3) {
      this.box([0, 0, z], [a - 0.06, b, 0.03], wood);
      for (let x = -a + 0.3; x < a - 0.2 && z < high - 0.3; x += r.of(0.36, 0.5)) {
        this.round([x, 0.02, z + 0.03], [[0.08, 0], [0.13, 0.12], [0.08, 0.26], [0.1, 0.3], [0, 0.28]], ['clay', r.of(0.8, 1.2), 10]);
      }
    }
  }
  private settle({ a, b, high }: Room): void {
    this.box([0, 0.05, 0.46], [a, b - 0.05, 0.04], wood); this.box([0, -b + 0.04, high / 2], [a, 0.04, high / 2],
      { ...wood, shade: 0.85 });
    for (const s of [-1, 1]) { this.box([s * (a - 0.04), 0, high * 0.32], [0.04, b, high * 0.32], wood); }
  }
  private altar({ a, b, high }: Room): void {
    this.box([0, 0, high / 2 - 0.05], [a - 0.08, b - 0.06, high / 2 - 0.04], { ...stone, shade: 1.3 });
      this.box([0, 0, high - 0.05], [a, b, 0.05], { ...stone, shade: 1.5 });
    this.box([0, 0, high + 0.14], [0.05, 0.05, 0.14], { stuff: 'salt' }); this.box([0, 0, high + 0.33], [0.03, 0.03, 0.05], { stuff: 'flame', round: 0, cast: false });
  }
  private bed({ a, b, high }: Room): void {
    this.box([0, 0, high * 0.45], [a, b, 0.1], wood); this.box([0, 0.03, high * 0.75], [a - 0.05, b - 0.08, high * 0.2], { stuff: 'sack', shade: 1.3, round: 0.09 });
    this.box([0, -b + 0.28, high], [a - 0.15, 0.2, 0.08], { stuff: 'salt', round: 0.07 });
    for (const s of [-1, 1]) { for (const t of [-1, 1]) { this.box([s * (a - 0.05), t * (b - 0.05),
      high * (t < 0 ? 0.65 : 0.5)], [0.05, 0.05, high * (t < 0 ? 0.65 : 0.5)], wood); } }
  }
  private stand({ a, high }: Room): void {
    this.round([0, 0, 0], [[a, 0], [a, 0.04], [0.04, 0.1], [0.035, high - 0.12], [a * 0.8, high - 0.07], [a * 0.9, high - 0.02], [0, high - 0.05]], ['iron', 1.1, 12]);
  }
  // On its end, against the wall.
  private coffin({ a, high }: Room): void {
    this.of.piece({ at: this.on([0, 0, high * 0.72]), half: [Math.min(a, 0.38), 0.2, high * 0.28], ...wood, shade: 1.1,
      taper: 0.3 });
    this.of.piece({ at: this.on([0, 0, high * 0.22]), half: [Math.min(a, 0.38), 0.2, high * 0.22],
      ways: [[1, 0, 0], [0, -1, 0], [0, 0, -1]], ...wood, shade: 1.1, taper: 0.4 });
  }
  private sacks({ a, b, high }: Room): void {
    const { of: { chance: r } } = this, wide = Math.min(a, b, 0.4);
    for (let x = -a + wide; x <= a - wide + 0.01; x += wide * 1.7) {
      for (let y = -b + wide; y <= b - wide + 0.01; y += wide * 1.7) {
        this.round([x, y, 0], [[wide * 0.8, 0], [wide, high * 0.35], [wide * 0.85, high * 0.75], [wide * 0.25, high * 0.9], [wide * 0.35, high]], ['sack', r.of(0.85, 1.15), 12]);
      }
    }
  }
  private hay({ a, b, high }: Room): void { this.box([0, 0, high / 2], [a, b, high / 2], { stuff: 'sack', shade: 1.1, round: 0.2, rough: 0.08, fine: 0.5 }); }
  private manger({ a, b, high }: Room): void {
    for (const s of [-1, 1]) { this.box([0, s * (b - 0.04), high * 0.6], [a, 0.04, high * 0.4], wood);
      this.box([s * (a - 0.05), 0, high / 2], [0.05, b, high / 2], wood); }
    this.box([0, 0, high * 0.7], [a - 0.1, b - 0.08, high * 0.2], { stuff: 'sack', round: 0.08, rough: 0.04 });
  }
  private trough({ a, b, high }: Room): void {
    for (const s of [-1, 1]) { this.box([0, s * (b - 0.08), high / 2], [a, 0.08, high / 2], { ...stone, shade: 1.1 });
      this.box([s * (a - 0.08), 0, high / 2], [0.08, b - 0.14, high / 2], { ...stone, shade: 1.1 }); }
    this.box([0, 0, high * 0.4], [a - 0.1, b - 0.1, high * 0.38], { stuff: 'pool', round: 0 });
  }
  private pump({ high }: Room): void {
    this.beam([0, 0, 0], [0, 0, high], [0.34, 0.34], wood); this.box([0, 0, high - 0.02], [0.22, 0.22, 0.04],
      { ...wood, shade: 0.8 });
    this.beam([0, 0, high * 0.7], [0, 0.42, high * 0.64], [0.12, 0.12], { stuff: 'iron' }); this.beam([0, -0.1, high * 0.9], [0.1, -0.44, high * 0.45], [0.06, 0.06], { stuff: 'iron' });
  }
  private grave({ a, high }: Room): void {
    const { of: { chance: r } } = this;
    this.of.piece({ at: this.on([0, 0, high / 2 - 0.05]), half: [Math.min(a, 0.34), 0.1, high / 2 + 0.05],
      ways: [[1, 0, r.of(-0.06, 0.06)], [0, 1, 0], [r.of(-0.06, 0.06), 0, 1]], ...stone,
      shade: r.of(0.9, 1.25), round: 0.09 });
  }
  private slab({ a, b, high }: Room): void { this.box([0, 0, high / 2 - 0.02], [a, b, high / 2 + 0.02],
    { ...stone, shade: 1.1, round: 0.08 }); }
  // Two steps, and a shaft that is broken off.
  private cross({ a, high }: Room): void {
    this.box([0, 0, 0.12], [a, a, 0.16], { ...stone, shade: 1.1 }); this.box([0, 0, 0.42], [a * 0.68, a * 0.68, 0.16],
      { ...stone, shade: 1.15 });
    this.of.piece({ at: this.on([0, 0, 0.55 + (high - 0.65) / 2]), half: [0.2, 0.17, (high - 0.65) / 2], ...stone,
      shade: 1.2, taper: 0.12 });
    this.of.piece({ at: this.on([0.05, 0, high - 0.09]), half: [0.15, 0.13, 0.09], ways: [[0.94, 0, 0.34], [0, 1, 0],
      [-0.34, 0, 0.94]], ...stone, shade: 1.25 });
  }
  private millstone({ a, high }: Room): void {
    for (const [z, tall] of [[0.1, 0.3], [0.5, high - 0.5]] as const) { this.round([0, 0, z], [[a, 0], [a, tall], [0.3, tall + 0.03], [0, tall]], ['wall', 1.1, 26]); }
    this.beam([0, 0, high], [0, 0, 2.8], [0.22, 0.22], wood);
  }
  private post({ high }: Room): void { this.beam([0, 0, 0], [0, 0, high], [0.28, 0.28], wood); }
  // Open to the front; whoever builds the house builds its stack over it.
  private hearth({ a, b, high }: Room): void {
    for (const s of [-1, 1]) { this.box([s * (a - 0.3), 0, high / 2 - 0.15], [0.3, b, high / 2 - 0.15],
      { ...stone, shade: 0.9 }); }
    this.box([0, 0, high - 0.16], [a + 0.04, b + 0.04, 0.16], { ...stone, shade: 1.1 });
      this.box([0, -b + 0.05, high / 2], [a - 0.5, 0.05, high / 2], { ...stone, shade: 0.4 });
    for (const s of [-0.16, 0.16]) { this.beam([-0.4, s, 0.12], [0.4, -s, 0.16], [0.15, 0.15], { ...wood, shade: 0.5 });
      }
    for (const [x, tall] of [[-0.2, 0.3], [0.02, 0.48], [0.22, 0.34]] as const) { this.round([x, 0, 0.18], [[0.1, 0], [0.13, tall * 0.25], [0.07, tall * 0.65], [0, tall]], ['flame', 1, 8]); }
  }
}
