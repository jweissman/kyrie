import gems from '../../../data/catalog/items/gems.json';
import { LootTables } from '../../canon/loot-tables';
import { Canon } from '../../canon/canon';
import { Content } from '../../content';
import { Draw } from '../land/draw';
import { ItemNames } from 'kyr-lang';

// A stone found in a deep site: a stone of the catalog's kind, drawn by Orsino's gemstone (its cut, size and quality)
// and worth what its rank is, by what those make of it (data/catalog/items/gems.json), so that no two rubies found are
// the same ruby.
// Its kind is named by what it is (rose_quartz_large_brilliant_good), so that the same stone is the same kind wherever
// it is found, in any country of a world.
export interface DeepStone { kind: string; type: string; name: string; worth: number; text: string }
interface Way { worth?: number; says?: string; name?: string; unsaid?: boolean }

export class Stones {
  // What a room may hold, by tier: the catalog's own kinds by their worth, Orsino's choices among them the more often
  // (LootTables). The made wands and rings are dealt besides, by `loot` alone.
  static readonly tiers = LootTables.loose;
  static readonly kinds = new Set(Object.keys(gems.items));
  static readonly ranks = gems.ranks as Record<string, { worth: number }>;
  static readonly cuts = gems.cuts as Record<string, Way>;
  static readonly sizes = gems.sizes as Record<string, Way>;
  static readonly qualities = gems.qualities as Record<string, Way>;
  // The most one loose thing or stone lying in a deep is worth, by depth. While every world had the one draw, none was
  // dear on the first level; drawn by the world, one start of a hundred had a fire opal there worth seven times all its
  // second level (OR-11175).
  static readonly dear = [100, 400, 2000];
  static dearest(depth: number): number { return this.dear[depth] ?? Infinity; }
  static worth(kind?: string): number { return Canon.items[kind ?? '']?.value ?? 0; }
  // What is drawn under a key, or drawn again while it is worth more than that; nothing, if it never is within it.
  static readonly tries = 12;
  static within<T>(key: string, most: number, drawn: (key: string) => T, worth: (x: T) => number): T | undefined {
    for (let n = 0; n < this.tries; n++) {
      const x = drawn(n ? `${key}:again${n}` : key);
      if (worth(x) <= most) { return x; }
    }
    return undefined;
  }
  // A stone lying in a room, of a kind or of any.
  static lying(key: string, depth: number, kind?: string): DeepStone | undefined {
    return this.within(key, this.dearest(depth), k => this.drawn(k, kind), s => s.worth);
  }
  // Orsino's loot of a tier: what was left lying in a room by those who came after the makers; one time in ten a made
  // wand or ring, where the tier has one.
  static loot(tier: string, key: string): string | undefined {
    try {
      const made = !!LootTables.worked[tier] && new Draw(`${key}:implements`).chance(0.1);
      const stock = made ? `worked_${tier}` : tier;
      const kind = (new Content(`${key}:loot`).generate('loot', { tier: stock }) as { key: string }).key;
      return LootTables.unnamable.has(kind) ? undefined : kind;
    }
    catch (error) { if (/No matching options/.test(String(error))) { return undefined; } throw error; }
  }
  // What a band carries (Deem's `possessions` template, by its kind and depth: DeepCarried). Drawn under the key it
  // was drawn under when the template was called `carried`, so that every band carries what it carried.
  static possessions(key: string, context: { kind: string; depth: number; deep: string }): Record<string, unknown> {
    return new Content(`${key}:carried`).generate('possessions', context) as Record<string, unknown>;
  }
  // A stone of a kind, or of whatever kind Orsino's gemstone draws.
  static drawn(key: string, kind?: string): DeepStone {
    const g = new Content(`${key}:stone`).generate('gemstone', kind ? { type: kind } : {}) as
      { rank: string; type: string; cut: string; size: string; quality: string };
    const type = g.type, base = Canon.items[type]!, cut = this.cuts[g.cut]!, size = this.sizes[g.size]!;
    const clarity = this.qualities[g.quality]!;
    const stone = cut.name!.replace('{stone}', base.name.toLowerCase());
    const worth = (this.ranks[g.rank]?.worth ?? base.value ?? 1) * (size.worth ?? 1) * (clarity.worth ?? 1);
    const rank = (base.description ?? 'A gemstone').split(',')[0]!;
    return { kind: `${type}_${g.size}_${g.cut}_${g.quality}`, type, name: ItemNames.called(size.unsaid ? stone : `${g.size} ${stone}`),
      worth: Math.max(1, Math.round(worth)), text: `${rank}, ${cut.says}, ${clarity.says}.` };
  }
}
