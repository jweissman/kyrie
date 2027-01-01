import { Chance, FloorPlanner, type AskedPlace, type AskedWay, type Degree, type Made, type PlanAsked,
  type Point } from 'kyr-cartographer';
import { RoomUses, type RoomUse } from '../room-uses';
import type { Laid } from './arena-types';
import { FloorGround } from './floor-ground';

// The floors under the hall, one below another for as long as anybody goes down, each laid from the hall's key and how
// deep it is, and nothing of them kept: the first built by whoever built the hall, those under it older, cut in the
// rock and at last not made by anybody.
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
    const plan = FloorPlanner.plan(this.asked(key, deep), RoomUses.book);
    return FloorGround.of(plan, { key, kind: this.named(deep), name: deep > 1 ? `Under the hall, floor ${deep}`
      : 'Under the hall',
      asks: 'Small rooms and narrow ways between: whoever stands in a door has nobody behind them, and nowhere to run.' }, {
      up: deep > 1 ? { arena: this.named(deep - 1), way: 'down' } : { arena: 'hall-of-the-tree', way: 'stair' },
      down: { arena: this.named(deep + 1), way: 'up' } });
  }
  private static asked(key: string, deep: number): PlanAsked {
    const seed = `under ${key} ${deep}`, c = new Chance(seed), places = this.places(c), last = places.length - 1;
    const made: Made = deep < 3 ? 'built' : deep < 5 ? 'cut' : c.pick<Made>('made', ['built', 'cut', 'cave']);
    return { seed, made, age: Math.min(3, deep) as Degree, wet: c.whole('wet', 0, 2) as Degree, places,
      ways: this.ways(c, places), leaving: [{ id: 'up', from: places[0]!.id, goes: 'up', by: 'stair' },
        { id: 'down', from: places[last]!.id, goes: 'down', by: 'stair' }] };
  }
  // Its rooms on their cells, but for a cell or two with none; a stair in the first and in the last.
  private static places(c: Chance): AskedPlace[] {
    const [wide, tall] = this.size, turned = c.of('turned') < 0.5;
    const cells = Array.from({ length: wide * tall }, (_, i): Point => [i % wide, Math.floor(i / wide)])
      .filter((_, i) => i === 0 || i === wide * tall - 1 || c.of(`cell ${i}`) < 0.88);
    const uses = this.uses.map((use, i) => [c.of(`use ${i}`), use] as const).sort((a, b) => a[0] - b[0]).map(u => u[1]);
    return cells.map(([x, y], i): AskedPlace => ({ id: `r${i}`, at: turned ? [wide - 1 - x, y] : [x, y],
      use: i === 0 || i === cells.length - 1 ? 'stair' : uses[(i - 1) % uses.length]! }));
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
