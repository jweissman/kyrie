import { Content } from '../content';
import { RandomStreams } from '../rules/random-streams';
import { GenerationSetting } from '../canon/generation-setting';
import type { Atlas } from './land/atlas';
import type { Seat as Seated } from './land/settling';
import type { Region, Settlement } from './region-writer';
import { RegionKey } from './region-key';
import { StrategicAtlas } from './strategic-atlas';

// Where a region's people live and what they live by: a settlement on each seat its atlas found (the first the
// town), each living by what lies around it.
export class Livelihoods {
  // The region's settlements where its atlas settled people, the first the town; each lives by what lies around it.
  static seat(region: Region, atlas: Atlas, seed: string): Region {
    const used = new Set<string>();
    const settlements = atlas.seats.map((seat, i) => {
      const drawn = region.settlements[i] ?? new Content(RandomStreams.key(seed, 'world', 'settlement', i))
        .generate('settlement', { terrain: region.terrain, ancestry: region.ancestry, _index: i }) as unknown as Settlement;
      return { ...drawn, id: `s${i + 1}`, size: seat.size, cell: seat.cell, ...this.livelihood(region, seat, { drawn, used }) };
    });
    return { ...region, atlas, settlements };
  }
  // What an inn can spare, by the settlement's size: Deem's innStock template, drawn by the settlement's own key, so
  // that what it draws can vary by place without moving any other draw.
  static larder(s: Settlement, region: Region): { price: number; stock: number } {
    return new Content(RandomStreams.key(RegionKey.of(region), 'innStock', s.id)).generate('innStock', { size: s.size }) as
      unknown as { price: number; stock: number };
  }
  // What a settlement lives by, from what lies around it: the sea, a fen, the fells, woods, moor or fields.
  static readonly livelihoods: Record<string, Partial<Record<Seated['lie'][number], string>>> = {
    forest: { harbour: 'salt', coast: 'salt', fen: 'reed', fells: 'slate', woods: 'timber', heath: 'honey', meadows: 'honey' },
    marsh: { harbour: 'salt', coast: 'salt', fen: 'eels', fells: 'slate', woods: 'charcoal', meadows: 'reed' },
    mountain: { harbour: 'salt', coast: 'salt', fen: 'peat', fells: 'tin', woods: 'charcoal', heath: 'wool', meadows: 'wool' },
    frost: { harbour: 'whale oil', coast: 'whale oil', fen: 'peat', fells: 'slate', woods: 'furs', heath: 'furs' } };
  // A deposit as the trade that digs it.
  static readonly dug: Record<string, string> = { iron: 'iron', tin: 'tin', slate: 'slate', salt: 'salt', peat: 'peat' };
  // The most telling of what lies around it (the sea before the fen, the fen before the fells, the fells before the
  // woods), and one its neighbours do not already live by when it can.
  private static livelihood(region: Region, seat: Seated, at: { drawn: Settlement; used: Set<string> }):
    Pick<Settlement, 'trade' | 'merchantType'> {
    // A country of the strategic atlas lives by its own (see StrategicAtlas).
    const table = StrategicAtlas.livelihoods(region) ?? this.livelihoods[region.terrain] ?? {};
    // A settlement that lives by the fells digs what the ground there holds (see Geology): the iron, tin or slate in
    // its reach, where there are words for that trade, else what its country's fells are worked for.
    const dug = (seat.dug ?? []).map(m => this.dug[m]).find((t): t is string => !!t);
    const fits = (Object.keys(table) as Seated['lie'][number][]).filter(l => seat.lie.includes(l))
      .map(l => l === 'fells' && dug ? dug : table[l]!);
    const trade = fits.find(t => !at.used.has(t)) ?? fits[0] ?? at.drawn.trade;
    at.used.add(trade);
    const merchants = (GenerationSetting.tables as unknown as { tradeMerchant: { groups: Record<string, string[]> } })
      .tradeMerchant.groups[trade];
    return { trade, merchantType: merchants?.[0] ?? at.drawn.merchantType ?? 'chandler' };
  }
}
