import { Chance, FloorPlanner, type AskedLeaving, type AskedPlace, type AskedWay, type Box, type Degree, type Made,
  type PlanAsked, type Point, type Side } from 'kyr-cartographer';
import { RoomUses, type RoomUse } from '../room-uses';
import type { Laid } from './arena-types';
import { FloorGround } from './floor-ground';
import { HallOfTheTree } from './hall-of-the-tree';

// The floors under the hall, one below another for as long as anybody goes down, each laid from the hall's key and how
// deep it is, and nothing of them kept: the first built by whoever built the hall, those under it older, cut in the
// rock and at last not made by anybody. Each hangs by its stair: where one floor goes down is where the next comes up,
// square for square and the same way on, and all of them are told from the corner that the hall is.
export class UnderTheHall {
  static readonly kind = 'under-the-hall';
  // The rooms of a floor are dealt from these, so that no two are alike before all have been had.
  private static readonly uses: readonly RoomUse[] = ['hall', 'gallery', 'chapel', 'tomb', 'cell', 'store', 'cache',
    'guard', 'camp', 'work', 'books', 'pool', 'den', 'leader', 'cell', 'store', 'tomb', 'plain'];
  private static readonly size: Point = [4, 3];
  static named(deep: number): string { return deep > 1 ? `${this.kind}-${deep}` : this.kind; }
  // How deep a floor of that name is; nothing, where it is none of these.
  static deep(kind: string): number {
    const [, n] = new RegExp(`^${this.kind}(?:-(\\d+))?$`).exec(kind) ?? [];
    return n ? Number(n) : kind === this.kind ? 1 : 0;
  }
  static laid(key: string, deep = 1): Laid {
    const over = this.down(key, deep - 1), plan = FloorPlanner.plan(this.asked(key, deep, over), RoomUses.book);
    const [x, y] = plan.leaving.find(l => l.id === 'up')!.at, [left, top] = over.at;
    const leaving = plan.leaving.map(l => l.goes === 'down' ? { ...l, lit: true as const } : l);
    return FloorGround.of({ ...plan, leaving }, { key, kind: this.named(deep), from: [x - left, y - top],
      name: deep > 1 ? `The old cellars, floor ${deep}` : 'The old cellars',
      asks: 'Small rooms and narrow ways between: whoever stands in a door has nobody behind them, and nowhere to run.' }, {
      up: deep > 1 ? { arena: this.named(deep - 1), way: 'down' } : { arena: HallOfTheTree.kind, way: 'stair' },
      down: { arena: this.named(deep + 1), way: 'up' } });
  }
  // The stair that goes down from a floor, told from the hall's corner: where it lies, and the side it goes down to.
  private static down(key: string, deep: number): { at: Box; side: Side } {
    if (!deep) { return HallOfTheTree.stair; }
    const { plan: { leaving }, from: [left, top] = [0, 0] } = this.laid(key, deep);
    const { at: [x, y, w, h], side } = leaving.find(l => l.id === 'down')!;
    return { at: [x - left, y - top, w, h], side };
  }
  private static asked(key: string, deep: number, { at: [, , w, h], side }: { at: Box; side: Side }): PlanAsked {
    const seed = `under ${key} ${deep}`, c = new Chance(seed), places = this.places(c, side), last = places.length - 1;
    const made: Made = deep < 3 ? 'built' : deep < 5 ? 'cut' : c.pick<Made>('made', ['built', 'cut', 'cave']);
    // One comes up against the way that one went down, and goes on down through a wall on the far side.
    const up: AskedLeaving = { id: 'up', from: places[0]!.id, goes: 'up', by: 'stair', side: (side + 2) % 4 as Side,
      size: side % 2 ? [w, h] : [h, w] };
    const [x] = places[last]!.at, on = c.of('down') < 0.5 ? x ? 0 : 2 : places[last]!.at[1] ? 1 : 3;
    return { seed, made, age: Math.min(3, deep) as Degree, wet: c.whole('wet', 0, 2) as Degree, places,
      ways: this.ways(c, places), leaving: [up, { id: 'down', from: places[last]!.id, goes: 'down', by: 'stair',
        side: on, size: [2, 3] }] };
  }
  // Its rooms on their cells, but for a cell or two with none; a stair in the first and in the last, which are at
  // corners across from one another. side: where the stair from over it goes, so that its room is the first that way.
  private static places(c: Chance, side: Side): AskedPlace[] {
    const [wide, tall] = this.size, other = c.of('turned') < 0.5;
    const [left, top] = side % 2 ? [other, side === 3] : [side === 2, other];
    const cells = Array.from({ length: wide * tall }, (_, i): Point => [i % wide, Math.floor(i / wide)])
      .filter((_, i) => i === 0 || i === wide * tall - 1 || c.of(`cell ${i}`) < 0.88);
    const uses = this.uses.map((use, i) => [c.of(`use ${i}`), use] as const).sort((a, b) => a[0] - b[0]).map(u => u[1]);
    return cells.map(([x, y], i): AskedPlace => ({ id: `r${i}`, at: [left ? wide - 1 - x : x, top ? tall - 1 - y : y],
      use: i === 0 || i === cells.length - 1 ? 'stair' : uses[(i - 1) % uses.length]!,
      // What is seen from the head of the stair.
      ...i === 0 && { has: [{ id: 'foot_of_the_stair', kind: 'brazier' as const }] } }));
  }
  // Every room come to from one that was before it, the nearest most often; and some ways round.
  private static ways(c: Chance, places: readonly AskedPlace[]): AskedWay[] {
    const pairs = places.flatMap((b, j) => places.slice(0, j).map((a, i) => ({ i, j, far: Math.abs(a.at[0] - b.at[0])
      + Math.abs(a.at[1] - b.at[1]) + c.of(`pair ${i} ${j}`) * 0.6 }))).sort((a, b) => a.far - b.far);
    const part = places.map((_, i) => i);
    return pairs.filter(({ i, j, far }) => {
      const [a, b] = [part[i]!, part[j]!];
      if (a === b) { return far < 1.6 && c.of(`round ${i} ${j}`) < 0.4; }
      for (const [k, p] of part.entries()) { if (p === b) { part[k] = a; } }
      return true;
    }).map(({ i, j }, n): AskedWay => ({ id: `w${n}`, a: `r${i}`, b: `r${j}`,
      kind: c.pick(`kind ${n}`, ['passage', 'arch', 'arch', 'door', 'door', 'gate']) }));
  }
}
