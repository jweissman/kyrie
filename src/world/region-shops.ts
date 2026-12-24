import { Draw } from './land/draw';
import { Herbals } from './herbals';
import { Foundings } from './founding';
import { Communities } from './community/community';
import { CommunityWriter } from './community/community-writer';
import type { Region, Settlement } from './region-writer';
import world from '../../data/generation/scenes/orsino-world.json';
import shops from '../../data/generation/scenes/shops.json';
import folk from '../../data/generation/scenes/folk.json';
import gems from '../../data/catalog/items/gems.json';
import { RegionKey } from './region-key';
import { ModuleSource, type Change } from './kyr-values';
import { KyrTemplates } from './kyr-template';
import settlement from '../../data/generation/town/settlement.kyrt' with { type: 'text' };

interface Kind { role: string; room: string; painting: string; scene: string; stones?: number }

// The shops of Orsino's shop table a town keeps beside its own merchant: a market town two, any other town one, of
// the kinds that have something a country's market sees (an apothecary, an armoury, a jeweller's, a potion-shop),
// each kept by someone of the town's folk, selling what Orsino says that kind of shop sells, at what it is worth.
export class RegionShops {
  static readonly kinds = shops.kinds as Record<string, Kind>;
  static readonly stocks = world.shops as unknown as Record<string, { name: string; stock: [string, number][] }>;
  // Shops that sell the same things, of which a town keeps one at most: a herb-wife's town had a dispensary and a
  // potion-shop besides, and no rope (the owner's review of Mission 18). The general kinds are its chandler's.
  static readonly families: Record<string, string> = { alchemy: 'remedies', apothecary: 'remedies',
    dispensary: 'remedies', herbs: 'remedies', potions: 'remedies', general: 'general', emporium: 'general',
    variety: 'general', provisions: 'general', tools: 'general', kitchen: 'general', armory: 'arms', weapons: 'arms',
    fabrics: 'cloth', exotician: 'rare', magic_items: 'rare', scrolls: 'rare', jewelry: 'rare' };
  static readonly merchants: Record<string, string> = { herbwife: 'remedies', chandler: 'general', smith: 'arms' };
  // What each family buys back of what it sells (data/rules/belongings.kyr, sell_ware).
  static readonly trades: Record<string, string> = { remedies: 'trade_remedies', general: 'trade_gear',
    arms: 'trade_arms', rare: 'trade_rare' };
  // A trader's house, its keeper and what they sell, in the author's words (data/generation/town/settlement.kyrt's
  // `trader`): the chandler's, a general store's and a shop of the country's.
  static readonly template = KyrTemplates.parse(settlement);
  // Each section declared alone, so that the purse's line (several declarations, written as its text) leaves the
  // house and its look made as values.
  static trader(values: Record<string, string>, generator: string): string[] {
    return this.template.sections.filter(t => t.group === 'trader' && (!t.when || values[t.when]))
      .flatMap(t => KyrTemplates.declared(t.lines, values, `${generator} trader`));
  }
  static dealsIn(who: string, family?: string): string {
    const trade = family && this.trades[family];
    return trade ? ` Initially Assert dealsIn(${who}, ${trade}).` : '';
  }
  // The same, as the fact a trader's line asserts (ModuleSource.sharing: OR-8067).
  static dealing(who: string, family?: string): Change[] {
    const trade = family && this.trades[family];
    return trade ? [ModuleSource.change('assert', 'dealsIn', who, trade)] : [];
  }
  // The kinds a town keeps, drawn for the town: none of the family its merchant or chandler already sells.
  static chosen(region: Region, i: number): string[] {
    const s = region.settlements[i]!;
    if (s.size !== 'town') { return []; }
    const fit = Object.keys(this.kinds).filter(k => this.shelves(region, i, k).length >= 3);
    const had = new Set(['general', this.merchants[s.merchantType ?? 'chandler'] ?? '']), out: string[] = [];
    for (const kind of new Draw(`${RegionKey.of(region)}:${s.id}:shops`).shuffle(fit)) {
      const family = this.families[kind] ?? kind;
      if (!had.has(family)) { out.push(kind); had.add(family); }
    }
    return out.slice(0, Foundings.of(region, i).kind === 'market' ? 2 : 1);
  }
  static lines(region: Region, i: number): string[] {
    const s = region.settlements[i]!;
    return this.chosen(region, i).flatMap((kind, n) =>
      this.shop(region, s, { kind, n, shelves: this.shelves(region, i, kind) }));
  }
  // What a town's shop of a kind has on its shelves, of all its kinds Orsino's shop would sell: the first five (what
  // anyone setting out needs, then the cheapest) and three more drawn for the town from the rest it can afford to keep,
  // cheapest first. A market town's jeweller may have a ring of protection; a small town's has what a small town buys.
  static shelves(region: Region, i: number, kind: string): [string, number][] {
    const at = { means: Foundings.of(region, i).kind === 'market' ? 800 : 300,
      key: `${RegionKey.of(region)}:${region.settlements[i]!.id}:${kind}:shelves` };
    return [...this.shelf(kind, at), ...this.stones(kind, at)].sort((a, b) => a[1] - b[1]);
  }
  // The stones a shop keeps besides what Orsino's shop of its kind sells, so many as its kind says (a jeweller's: the
  // owner's own play, 7 November, found a jeweller who sold no gems), drawn for the town among the catalog's stones
  // it can afford to keep, each at its worth.
  static stones(kind: string, at: { means: number; key: string }): [string, number][] {
    const n = this.kinds[kind]?.stones ?? 0, items = gems.items as Record<string, { value: number }>;
    if (!n) { return []; }
    const pool = Object.entries(items).filter(([, g]) => g.value <= at.means)
      .map(([id, g]) => [id, g.value] as [string, number]);
    return new Draw(`${at.key}:stones`).shuffle(pool).slice(0, n);
  }
  static shelf(kind: string, at: { means: number; key: string }): [string, number][] {
    const pool = (this.stocks[kind]?.stock ?? []).filter(([, fee]) => fee <= at.means)
      .map(([what, fee]): [string, number] => [what, Herbals.fee(what, fee)]), draw = new Draw(at.key);
    return [...pool.slice(0, 5), ...draw.shuffle(pool.slice(5)).slice(0, 3)].sort((a, b) => a[1] - b[1]);
  }
  // Who keeps a shop: a name nobody settled in the country has (see Communities.everyone).
  private static keeper(region: Region, s: Settlement, kind: string): { name: string; pronoun: string; draw: Draw } {
    const draw = new Draw(`${RegionKey.of(region)}:${s.id}_${kind}`), ancestry = s.folk ?? region.ancestry;
    const pronoun = draw.pick(['she', 'he']), given = folk.given as unknown as Record<string, Record<string, string[]>>;
    const names = (given[ancestry] ?? given.human!)[pronoun] ?? given.human!.she!;
    const name = Communities.distinct(names, ancestry,
      { draw, taken: Communities.everyone(region), reserved: region.reserved });
    return { name, pronoun, draw };
  }
  // Everyone who keeps a shop in the country, by name.
  static keepers(region: Region): string[] {
    return region.settlements.flatMap((s, i) => this.chosen(region, i).map(kind => this.keeper(region, s, kind).name));
  }
  // What a settlement's merchant has of their trade besides what anyone setting out needs (a smith's swords and coats
  // of mail, a herb-wife's comfrey): three things drawn for the settlement from Orsino's shops of that trade, one of
  // each, within what it can afford to keep; a village smith had sold a dagger, and nothing else to fight with.
  static wares(region: Region, s: Settlement, of: { trades: string[]; have: string[] }): [string, number, number][] {
    const means = ({ town: 300, village: 80 } as Record<string, number>)[s.size] ?? 25;
    const pool = [...new Map(of.trades.flatMap(k => this.stocks[k]?.stock ?? [])
      .filter(([what, fee]) => fee <= means && !of.have.includes(what))).entries()];
    return new Draw(`${RegionKey.of(region)}:${s.id}:wares`).shuffle(pool).slice(0, 3).sort((a, b) => a[1] - b[1])
      .map(([what, fee]) => [what, Herbals.fee(what, fee), 1]);
  }
  private static shop(region: Region, s: Settlement, at: { kind: string; n: number; shelves: [string, number][] }):
    string[] {
    const k = this.kinds[at.kind]!, id = `${s.id}_${at.kind}`, keeper = `${id}_keeper`;
    const ancestry = s.folk ?? region.ancestry, { name, pronoun, draw } = this.keeper(region, s, at.kind);
    const room = k.room.replace('{keeper}', name);
    // Two of what is cheap; one of what is dear (a jeweller has one ring of protection, not a pair).
    const sells = at.shelves.map(([what, fee]) => `Sells ${what} for ${fee} coin from ${fee > 100 ? 1 : 2}.`).join(' ')
      + (RegionShops.families[at.kind] === 'remedies' ? ` ${Herbals.buys().map(([what, fee]) => `Buys ${what} for ${fee} coin.`).join(' ')}` : '');
    const likeness = CommunityWriter.likenessOf(region, { pronoun, painting: k.painting, id: keeper,
      said: { role: k.role, folk: ancestry } });
    return RegionShops.trader({ t: s.id, id, room, x: '3', y: `${1 + at.n}`, keeper, name, role: k.role, ancestry,
      likeness, pronoun, manner: draw.pick(['proud', 'cheerful', 'acerbic', 'stoic', 'jovial']), sells, purse: '300',
      deals: RegionShops.dealsIn(keeper, RegionShops.families[at.kind]), scene: k.scene }, 'shops');
  }
}
