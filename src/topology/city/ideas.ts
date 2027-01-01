import { GreatGatehouse } from './great-gatehouse';
import { MarketBasin } from './market-basin';
import type { WardSite } from './ward-site';

// One thing that a ward is made about, which the eye keeps of it; and how well it suits a cell: not at all, from
// nothing down.
interface Idea { id: string; principle: string; suits(site: WardSite): number; lay(site: WardSite): void }

export class Ideas {
  private static readonly all: readonly Idea[] = [
    { id: 'great-gatehouse', principle: GreatGatehouse.principle,
      suits: ({ edges: [, , , north], cell }) => north!.great && north!.through.length && cell.levels.length > 2 ? 3
        : 0,
      lay: site => GreatGatehouse.lay(site) },
    { id: 'market-basin', principle: MarketBasin.principle,
      suits: ({ cell: { water, levels, use } }) => !water?.narrow || water.sides.includes(3) || levels.length < 4 ? 0
        : 1 + (['market', 'quays'].includes(use) ? 1 : 0), lay: site => MarketBasin.lay(site) },
  ];
  static of(site: WardSite): Idea {
    const best = this.all.reduce((a, b) => b.suits(site) > a.suits(site) ? b : a);
    if (best.suits(site) <= 0) { throw new Error(`no idea suits ${site.cell.id}, of ${site.cell.use}`); }
    return best;
  }
}
