import { ArenaLevel } from '../../web/arenas/arena-level';
import { ArenaLens } from '../../web/arenas/arena-lens';
import type { ArenaPainter, Thing } from '../../web/arenas/arena-painter';
import { ArenaPerson } from '../../web/arenas/arena-person';
import { ArenaPlay } from '../../web/arenas/arena-play';
import { ArenaStanding } from '../../web/arenas/arena-standing';
import type { Arena, Strip } from '../../web/arenas/arena-types';

// A small hall with a barrel in it and two crystals, one awake and one dark, and what of it is told to a painter.
export class Both {
  static strip(file: string): Strip { return { file, size: [4, 4], unit: 8, foot: [2, 3], turns: 1 }; }
  static readonly kinds = { barrel: this.strip('barrel'),
    'gem-spire': { ...this.strip('spire'), lit: this.strip('spire-lit') },
    'gem-fan': { ...this.strip('fan'), lit: this.strip('fan-lit') } };
  // A canvas or a card that does whatever is asked of it, and keeps the pictures it is asked to draw.
  static any(told: Record<string, unknown> = {}): never {
    return new Proxy(told, { get: (of, name) => of[name as string] ?? (() => undefined), set: () => true }) as never;
  }
  static async things(): Promise<Thing[]> {
    const barrel = { name: 'a', kind: 'barrel', at: [12, 9], turn: 0, foot: 0.3, high: 0.6, of: 'wood', weight: 70 };
    const crystals = [['mage', 'spire'], ['thief', 'fan']]
      .map(([of, cut], i) => ({ name: of, of, cut, at: [10 + i * 10, 5], reach: 0.4 }));
    const arena = { kind: 'hall', box: [0, 0, 30, 20], picture: { units: [8] }, start: { at: [15, 10] }, wide: 30,
      tall: 20, fine: 2, step: [30 * 20 * 4], pointed: [], kinds: this.kinds, loose: [barrel],
      crystals } as unknown as Arena;
    const mage = { hp: 4, ac: 10, hit: 0, die: 6, plus: 0, holds: 'staff', says: '' } as const;
    const rules = { rat: mage, commoner: mage, mage } as never, lens = new ArenaLens(true);
    lens.of([0, 0, 30, 20], [300, 200]);
    const standing = new ArenaStanding(new ArenaPlay(arena, new ArenaPerson(rules)), new ArenaLevel(lens),
      { bitmaps: true } as ArenaPainter, () => undefined);
    await new Promise(done => { setTimeout(done, 0); });
    return [...standing.loose([300, 200]), ...standing.crystals([300, 200])];
  }
}
