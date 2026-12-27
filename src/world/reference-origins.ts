import { ReferenceSettlement } from './reference-settlement';
import { RegionFaith } from './region-faith';
import { RegionUndertown } from './region-undertown';
import { SettlementWriter } from './settlement-writer';
import tables from '../../data/origins/tables.json';
import text from '../../data/origins/reference.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { DeepPurposes } from './deep/deep-purposes';
import { FirstDeep } from './deep/first-deep';
import { RegionWoods } from './region-woods';
import type { OriginBound } from './origins';
import type { Region, Settlement } from './region-writer';

type Start = OriginBound['start'];
// What Origins lends the reference game's lives: how a settlement is come into (its start and the approach imported)
// and the words of its way in.
export interface Arrive {
  arriving(region: Region, s: Settlement): { start: Start; approach: [string, string] };
  approach(region: Region, s: Settlement): Record<string, string>;
}
// A life's reason, in the reference game's country, leads to the deep place under the old woods and nowhere else (the
// owner, 26 November: "we're being sent on random pointless fetchquests that don't have meaningful combat or
// resistance; … ideally in the starting area, I'd like the First Town and the Big Dungeon and not much else around at
// all"). Every life the first country offered had been sent away from it: a dead man's map and a lost sister to the
// nearest of the makers' works two hexes off, the brothers' errand to another, the debt to the old places the inn
// counted off, the sealed letter to the next town; and come over the hills, to an inn that had no work to tell of. Here
// each is the same story told of the stones in the old woods: what the map marks, where she went down, where the old
// writing is cut, what pays the debt. The way down is seen there, between the stones (RegionWoods). The sealed letter
// is a road to another town, and is not offered here; it is told as ever in a country whose first town is not this one.
// What each opens is the author's Kyr, in data/origins/reference.kyrt; this binds it to the country (OR-2560).
// undefined: the country has no reference settlement (Origins binds as ever); null: the life is not begun here.
export class ReferenceOrigins {
  static readonly template = KyrTemplates.parse(text);
  static bind(binder: string, region: Region, by: Arrive): OriginBound | null | undefined {
    const s = ReferenceSettlement.of(region);
    if (!s) { return undefined; }
    switch (binder) {
      case 'map': case 'lost': case 'wager': return this.delve(region, s, by, binder);
      case 'order': return this.order(region, s, by);
      case 'debt': return this.debt(region, s, by);
      case 'wanderer': return this.wanderer(region, s, by);
      case 'courier': return null;
      default: return undefined;
    }
  }
  // The deep place under the woods: its stair (the room come down to between the fallen stones), the facts of its name
  // and of where it is, and the deer-path to the stones known, so that the aim is on the map as far as the stones.
  // at: where what the life looks for lies (the stones themselves, where the way down is found by searching, or the
  // stair below them); door: the way down between the stones known too (told by the shrine-keeper, who knows it).
  // at 'top': the deep's second door, its vent's head in the woods, where the lost sister went in (OR-7353), and its
  // way known.
  // at 'top', the way known is the vent's head (woods.kyrt's top_known), which teaches the vent's way within too.
  static down(s: Settlement, at: 'stones' | 'stair' | 'top', door = false, vent?: string):
    Record<'delving' | 'named' | 'found', [string, string]> {
    const t = s.id, w = `${t}_ud`, place = { stones: `${t}_wood_stones`, stair: w, top: `${t}_wood_top` }[at];
    const found = `${t}_wood_${at === 'top' && vent ? 'top_known' : door ? 'door' : 'stones_known'}`;
    return { delving: [`region.${place}`, 'place'], named: [`region.${w}_named`, 'fact'], found: [`region.${found}`, 'fact'] };
  }
  // What the life's reason says of the deep the world drew (DeepPurpose.woods, OR-7353): its prize, the shrine-keeper's
  // reading, what pays a debt; and the way up through the woods to it (RegionWoods.said).
  static told(region: Region): Record<string, string> {
    const words = RegionUndertown.purpose(region)?.woods ?? DeepPurposes.of('bone')!.woods!;
    const { story, short, word, sought, shrine, owed } = words;
    return { story, short, word, sought, shrine, owed, route: RegionWoods.said(FirstDeep.approach(region), ReferenceSettlement.archetype(region)).route ?? '',
      ...this.wild(region) };
  }
  // The wild beside the town, as the reasons say it: the old woods (under the woods), or the headland.
  static wild(region: Region): Record<'wild' | 'wilds', string> {
    const wild = ReferenceSettlement.archetype(region).words.wild;
    return { wild, wilds: wild === 'the old woods' ? 'the woods' : wild };
  }
  // Where it is, said after its name: not "the barrow under the old woods, out in the old woods above" a town.
  static where(region: Region, s: Settlement): string {
    const wild = ReferenceSettlement.archetype(region).words.wild;
    if (wild !== 'the old woods') { return `${wild} above ${s.name}`; }
    return `${/woods/.test(RegionUndertown.called(region, s)) ? 'the' : 'the old'} woods above ${s.name}`;
  }
  private static delve(region: Region, s: Settlement, by: Arrive, why: 'map' | 'lost' | 'wager'): OriginBound {
    const { start, approach } = by.arriving(region, s);
    // The map marks the stones over the stair; her letter, the other door she went in by, the deep's vent's head in
    // the woods (OR-7353: the two had walked the same way to the same stair). Where the deep has no vent, the stones.
    // The wager's bell hangs at the foot of that stair, the door to it known to all the town.
    const lost = why === 'lost', vent = lost ? RegionUndertown.vent(region, s) : undefined;
    const outside = why === 'wager' ? undefined : this.outside(region, s, !!vent);
    return { values: { ...by.approach(region, s), work: RegionUndertown.called(region, s), where: this.where(region, s),
      ...outside, then: this.then(region, s, why), ...lost ? { ended: 'knows(party, her_word)', pinworth: '400' } : {} },
      start, imports: { approach, ...why === 'wager' ? this.down(s, 'stair', true)
        : this.down(s, vent ? 'top' : 'stones', false, vent), story: [`region.${s.id}_ud_story`, 'fact'],
        ...lost ? { bottom: [`region.${RegionUndertown.heart(region, s)}`, 'place'] as [string, string] } : {},
        ...why !== 'map' ? { keeper: [`region.${s.id}_innkeeper`, 'group'] as [string, string] } : {} } };
  }
  // What a life is sent to in the woods above the deep, by the one name its place is drawn under, and what that is gone
  // into by, in words that fit it (OR-11565: she had gone into "the old workings", the aim named "the old air shaft",
  // and her pin lay "at the door" of a shaft that has none): the vent's head, or the fallen stones.
  private static outside(region: Region, s: Settlement, vent: boolean): Record<'work' | 'mouth' | 'where', string> {
    const words = vent ? RegionUndertown.purpose(region)?.woods : undefined, where = `${this.wild(region).wild} above ${s.name}`;
    return words ? { work: words.top, mouth: words.mouth, where }
      : { work: 'the fallen stones', mouth: 'the gap between the stones', where };
  }
  // What a reason's find opens in the reference country (OR-1505: a find decomposed into understanding, not an end):
  // the dead man's box holds his note of what lies with the old king, the sister's pin her mark and what she went
  // down for, and her last sheet where that lies; and whoever pays the wager says what lies further down; in each the
  // story of the crown is known, and the aim to bring it up (the deep's own) is held.
  private static then(region: Region, s: Settlement, why: 'map' | 'lost' | 'wager'): string {
    return KyrTemplates.written(this.template, { map: 'cache', lost: 'pin', wager: 'wager' }[why],
      { ...this.told(region), deep: RegionUndertown.called(region, s) });
  }

  // The brothers want the makers' marks at the door under the stones copied, which the shrine-keeper shows the way to.
  private static order(region: Region, s: Settlement, by: Arrive): OriginBound {
    const makers = RegionUndertown.makers(region), holy = `${s.id}_shrine`;
    const cult = RegionFaith.cults(region)[region.settlements.indexOf(s)]!;
    // The copies shown, the shrine-keeper reads in them what the makers feared below (OR-1505), and the way to the
    // stones is told with the letter (OR-1972).
    const then = KyrTemplates.written(this.template, 'order', this.told(region));
    return { values: { ...by.approach(region, s), work: RegionUndertown.called(region, s), cult: cult.name,
      where: this.where(region, s), priestly: SettlementWriter.called(region, s), then }, start: { place: holy },
    imports: { shrine: [`region.${holy}`, 'place'], priest: [`region.${s.id}_priest`, 'group'], ...this.down(s, 'stair', true),
      history: [`region.history_${makers.art}`, 'fact'], fate: [`region.history_${makers.art}_fate`, 'fact'],
      bane: [`region.${s.id}_ud_bane`, 'fact'], stones: [`region.${s.id}_wood_stones_known`, 'fact'] } };
  }
  // The debt is paid from what lies with the barrow's dead under the stones: asked about the old woods (the stones then
  // known), the aim is the deep place. No load to carry to another town, nor an old place two hexes off.
  private static debt(region: Region, s: Settlement, by: Arrive): OriginBound {
    // A life of the town knows the house the woods' trade comes in at, and the way to it (OR-2036's walk of every
    // origin); between, the woods' own aims lead, to the shrine-keeper (RegionWoods).
    const out = KyrTemplates.written(this.template, 'debt', this.told(region));
    return { values: { ...by.approach(region, s), merchant: s.merchant, after: '', out,
      lost: (tables.lost as Record<string, string>)[s.trade] ?? 'a cartload of goods' },
    start: { place: `${s.id}_shop` }, imports: { shop: [`region.${s.id}_shop`, 'place'],
      inn: [`region.${s.id}_taproom`, 'place'], keeper: [`region.${s.id}_innkeeper`, 'group'],
      indoor: [`region.${s.id}_inn_door`, 'passage'], told: [`region.${s.id}_wood_stones_known`, 'fact'],
      near: [`region.${s.id}_ud`, 'place'], door: [`region.${s.id}_wood_door`, 'fact'],
      creditor: [`region.${s.id}_merchant`, 'group'] } };
  }
  // Come over the hills: the work is heard of at the house of the one who buys what the woods give: it is the woods.
  private static wanderer(region: Region, s: Settlement, by: Arrive): OriginBound {
    const { start, approach } = by.arriving(region, s), keeper = `${s.id}_innkeeper`;
    // Where work is heard of is known from the first, and the way to it from the landing (OR-1689).
    const incident = KyrTemplates.written(this.template, 'wanderer', this.wild(region)).replace(/\n$/, '');
    // The town has no inn: where work is heard of is said as the aim says it, the house the woods' trade comes in at,
    // by its name (OR-1688: the opening had said the inn, and the aim Finnan's house).
    const hear = ` The first town is ${s.name}. It has no inn. Ask at {inn}: {keeper} buys what people bring back from ${this.wild(region).wilds}, and knows what work there is.`;
    return { values: { ...by.approach(region, s), incident, hear }, start,
      imports: { approach, inn: [`region.${s.id}_taproom`, 'place'], keeper: [`region.${keeper}`, 'group'],
        indoor: [`region.${s.id}_inn_door`, 'passage'],
        stones: [`region.${s.id}_wood_stones_known`, 'fact'] } };
  }
}
