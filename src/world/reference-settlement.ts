import { SettlementWriter } from './settlement-writer';
import { ModuleSource, type PersonPart } from './kyr-values';
import { SettlementScenes } from './settlement-scenes';
import { RegionFaith } from './region-faith';
import { RegionRecruits } from './region-recruits';
import { RegionShops } from './region-shops';
import { Herbals } from './herbals';
import { Foundings } from './founding';
import { RegionGeography } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionZones } from './region-zones';
import { Atlases } from './land/atlas';
import { StrategicAtlas } from './strategic-atlas';
import { Communities } from './community/community';
import type { Region, Settlement } from './region-writer';
import chest from '../../data/generation/town/chest.json';
import making from '../../data/origins/making.json';
import { LifeOffers, type LifeOffered } from './life-offers';
import { CompanySitters } from '../paintings/company-sitters';
import neighbours from '../../data/generation/town/neighbours.kyrt' with { type: 'text' };
import { KyrTemplates, type KyrSection } from './kyr-template';
import { RegionKey } from './region-key';
import { ColdHouses } from './cold-houses';
import { TownStanding } from './town-standing';
import { Surveyors } from './surveyors';
import { Village } from './village';
import { DeepWrong } from './deep/deep-wrong';
import { Held } from './held';
import { SettlementArchetypes, type SettlementArchetype } from './settlement-archetypes';
import uneasy from '../../data/generation/town/uneasy.kyrt' with { type: 'text' };

// The reference game's settlement (the owner, 25 November: doc/design/direction-2026-11-25-reference-game.md §2;
// register OR-611): the farming village the first country begins in (DR-510), made almost absurdly small. A trader at
// its gate sells provisions and buys whatever was found; a healer sells what the country itself gives, hears
// everything, and has someone at the fire who would come along; its church is where to rest, recover and reflect; and a
// smith has arms (Village). What had made it a full town is written for the country's town (beyond). The old woods are
// beside it (see RegionWoods), and the way down into what lies under them is under its church (Village.crypt).
//
// One terrain done thoroughly first (§6: "implement one terrain thoroughly, with contracts that let a second be tried
// cheaply"): the forest, the terrain the first country draws most often. A second terrain is one more archetype
// (SettlementArchetypes, OR-7590: the coast's, on the frost country), each with its own town, wild and deep.
export class ReferenceSettlement {
  static readonly terrains = SettlementArchetypes.terrains;
  // The archetype a country's first town is written as, by its terrain: the woods' where none is written for it.
  static archetype(region: Region): SettlementArchetype {
    return SettlementArchetypes.of(region.terrain) ?? SettlementArchetypes.woods;
  }
  // Whether a settlement is the reference game's: the first town of the first country of a world, of a terrain done.
  static is(region: Region, s: Settlement): boolean {
    const at = (region as Region & { at?: [number, number] }).at;
    return !!at && at[0] === 0 && at[1] === 0 && region.settlements[0] === s
      && SettlementArchetypes.written(region.terrain, region.ancestry) && !StrategicAtlas.keepsFirstTown(region.world);
  }
  // Whether a world's country, at its place on the world's grid and of its terrain, has the reference game's first
  // town: as is() asks of a region once it is drawn.
  static country(world: string, at: [number, number], terrain: string, ancestry?: string): boolean {
    return at[0] === 0 && at[1] === 0 && SettlementArchetypes.written(terrain, ancestry)
      && !StrategicAtlas.keepsFirstTown(world);
  }
  // What lies within two hexes of the reference game's town (Atlas.clear), as facts a kit reads (quiet(?place)): the
  // town and its heart, the rooms of the roads and of the wild country there, so that no raiders' hold, toll or price
  // is set about it (the owner, 26 November: "the First Town and the Big Dungeon and not much else around at all").
  static quiet(region: Region): string[][] {
    const s = this.of(region);
    if (!s || s.cell === undefined) { return []; }
    const atlas = RegionGeography.atlas(region), clear = { ...atlas, clear: [s.cell] };
    const ways = RegionGeography.roads(region).filter(r => !Atlases.clear(clear, r.route.cells[RegionRoads.room(r)]!))
      .map(r => r.way);
    const wild = atlas.zones.flatMap(z => z.parts.flatMap((cells, i) => cells.every(c => Atlases.clear(clear, c)) ? []
      : [RegionZones.room(z, i)]));
    return [s.id, `${s.id}_green`, ...ways, ...wild].map(id => ['quiet', id]);
  }
  // What a life begun in a country may be (data/origins/making.json): in the reference game's, a human (the owner, 28
  // November); in every other, of a people who has sat for a company, read from the sitters themselves (DR-487,
  // OR-12854: rain had begun a life as a dwarf, whom nobody had sat for), so that the day one of another people sits,
  // theirs is offered; and in each the same callings (the owner, 28 November, evening: "just figure out four classes
  // for now, not seven"). The other callings stay the world's, its people's and its foes', and
  // are not offered to a new life. Any perk offered at creation, in each (the owner, 28 December: "Still no perks page
  // during creation"; DR-383): the reference game had asked none since 28 November.
  // No drawn country asks what the life did before, nor its trade (the owner, 28 November, evening, OR-2227: "must be
  // answered diegetically or not at all"): drawn, as a life set out at once draws them.
  // Either may begin with one of the black cards, or none (the arcana: making.json's cards); and either asks the
  // standing the life begins in (making.json's standings:
  // doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)).
  static offers(region: Region): LifeOffered {
    return this.of(region) ? LifeOffers.reference() : LifeOffers.elsewhere([...CompanySitters.peoples]);
  }
  // The country's settlements but the reference game's.
  // A calling's small figure, where the owner's sheet has one (making.json's figures; FigureMark draws it, OR-2512).
  static figure(id: string): { sheet: string; at: number; of: number } | undefined {
    const { sheet, cells } = making.figures, at = cells.indexOf(id);
    return at < 0 ? undefined : { sheet, at, of: cells.length };
  }
  // A calling's emblem, the owner's picture of it, where there is one (making.json's emblems): its path among the
  // paintings, for the instrument that asks the calling.
  static emblem(id: string): string | undefined {
    const { path, cells } = making.emblems;
    return cells.includes(id) ? `${path}/${id}.webp` : undefined;
  }
  static others(region: Region): Settlement[] { return region.settlements.filter(s => !this.is(region, s)); }
  static of(region: Region): Settlement | undefined {
    const s = region.settlements[0];
    return s && this.is(region, s) ? s : undefined;
  }
  // The room a settlement is left and come home by: the village's gate, where its trader is, so that no road, nor the
  // open country, nor a way into the wild is a row of its green (the lead, 28 December, DR-510, OR-13419); of any
  // other settlement, its heart.
  static gate(region: Region, s: { id: string }): string {
    return this.of(region)?.id === s.id ? `${s.id}_shop` : `${s.id}_green`;
  }
  // Trader 1's goods: provisions, light, the gear for going under ground, and plain arms and armour, enough to be
  // ready for the woods and the dark.
  static readonly provisions: [string, number, number][] = [['rations', 2, 8], ['torch', 1, 8], ['candle', 1, 6],
    ['lantern', 7, 2], ['lamp_oil', 1, 6], ['rope', 1, 4], ['crowbar', 3, 2], ['pole', 1, 2], ['sack', 2, 4],
    ['bedroll', 1, 3], ['waterskin', 2, 3], ['chalk', 1, 4], ['iron_spikes', 1, 4], ['bandages', 1, 4], ['oil_firebomb', 2, 3],
    // And one scroll, for a company with no one to read the old letters under the woods (OR-1099).
    ['scroll_of_comprehend_languages', 10, 1]];
  static readonly arms: [string, number, number][] = [['dagger', 2, 2], ['club', 1, 2], ['spear', 2, 2],
    ['javelin', 1, 4], ['sling', 1, 2], ['handaxe', 6, 1], ['shortbow', 15, 1], ['hide_armor', 10, 1],
    ['leather', 12, 1]];
  // Trader 1's dearer shelf, the economy's first rung (OR-1124, OR-1127; the owner, 26 November: "an economy that can
  // only support 200 gold in purchases is not a serious adventuring economy"): arms and armour a company saves a trip
  // or two below for, at the catalog's worth (Canon.items), one of each, up to plate. The rest of the store is had from
  // the start's purse; these are two to eight times it.
  static readonly dearer: [string, number, number][] = [['longbow', 30, 1], ['greatsword', 30, 1], ['scale', 40, 1],
    ['healing_potion', 40, 1], ['chainmail', 50, 1], ['banded', 60, 1], ['splint', 70, 1], ['plate', 100, 1]];
  // The chest the keeper of the town's inn has under the bench (OR-1124), one of each at catalog worth. The second rung
  // runs from 300 to 1,200. The ring and boots bridge the gap between the potion and wand (OR-7390).
  static readonly chest: [string, number, number][] = Object.entries(chest).map(([id, price]) => [id, price, 1]);
  // Trader 2's: what the country gives (the settlement's own trade's stock) and the woods' remedies.
  static readonly remedies: [string, number, number][] = [['herbs', 1, 4], ['yarrow_poultice', 2, 2],
    ['antidote', 3, 2], ['minor_healing_potion', 18, 1]];
  // What the trader has that is worth saving for (DR-510, OR-12260): the village's plate is had from a first trip's
  // coin, and nothing in it had cost more, so that a second trip's bought nothing the first's could not. A wand that
  // blesses a whole company for a fight, in anybody's hand; boots for whoever is quick; a ring for whoever stands in
  // front, which opens the ladder's second rung; gauntlets for whoever hits hardest, for one good trip had bought that
  // rung out while the ring was all of it (465 coin to its 300: the world gate, 29 December); and a belt for the long
  // haul, which nobody in the village has ever had the coin for. Each at the catalog's worth; the rest of such things
  // are the town's (chest).
  static readonly dear: [string, number, number][] = [['wand_of_bless', 150, 1], ['boots_of_swiftness', 200, 1],
    ['ring_of_protection', 300, 1], ['gauntlets_of_ogre_power', 400, 1], ['belt_of_giant_strength', 2500, 1]];
  // The three working places off the heart, and where each of its three stands (SettlementWriter.standing reads these).
  static rooms(): { taproom: boolean; shrine: boolean; shop: boolean } {
    return { taproom: true, shrine: true, shop: true };
  }
  private static readonly provenance = { generator: 'reference-settlement', construct: 'Initially' };
  private static readonly placed = { generator: 'reference-settlement', construct: 'Place' };
  static lines(s: Settlement, i: number, region: Region): string[] {
    const t = s.id, cult = RegionFaith.cults(region)[i]!, f = Foundings.of(region, i);
    return [
      ModuleSource.place(this.placed, { id: t, name: s.name, kind: 'settlement', parent: 'region' }),
      ModuleSource.asserted(this.provenance, 'townSize', t, `size_${s.size}`),
      ModuleSource.place(this.placed, { id: `${t}_green`, name: f.heart, kind: 'room', parent: t }),
      ModuleSource.place(this.placed, { id: `${t}_shop`, name: `the gate of ${s.name}`, kind: 'room', parent: t }),
      ModuleSource.door(this.placed, { id: `${t}_shop_door`, name: 'the lane to the gate', kind: 'path',
        sides: [`${t}_shop`, `${t}_green`] }),
      SettlementWriter.observe(`${t}_shop_scene`, `${t}_shop`, { aspect: 'fixture', when: 'true',
        text: this.archetype(region).words.shop }),
      ModuleSource.place(this.placed, { id: `${t}_taproom`, name: this.house(s), kind: 'room', parent: t }),
      ModuleSource.door(this.placed, { id: `${t}_inn_door`, name: `${s.innkeeper}'s door`, kind: 'door',
        sides: [`${t}_taproom`, `${t}_green`] }),
      SettlementWriter.observe(`${t}_tap`, `${t}_taproom`, { aspect: 'fixture', when: 'true',
        text: this.archetype(region).words.tap }),
      // Whose the house is, as its door says.
      ModuleSource.asserted(this.provenance, 'homeOf', `${t}_innkeeper`, `${t}_taproom`),
      ModuleSource.place(this.placed, { id: `${t}_shrine`, name: `the church of ${cult.name}`, kind: 'room', parent: t }),
      ModuleSource.door(this.placed, { id: `${t}_shrine_door`, name: 'the church door', kind: 'doorway',
        sides: [`${t}_shrine`, `${t}_green`] }),
      ModuleSource.asserted(this.provenance, 'restful', `${t}_shrine`),
      ...this.trader(s, f, region), ...this.dealer(s, f, region), ...this.keeper(s, f, region),
      ...Village.lines(region, s),
      // Someone at the fire who would come along: the country's own traveller, at Trader 2's.
      ...RegionRecruits.traveller(s, i, region, `${t}_taproom`),
      ...DeepWrong.seen(region, s),
      SettlementWriter.observe(`${t}_day`, `${t}_green`, { aspect: 'fixture', when: 'not dark()',
        text: [SettlementScenes.green(region, i, cult.name), this.archetype(region).words.green].filter(Boolean).join(' '), teaches: `${t}_why` }),
      SettlementWriter.observe(`${t}_night`, `${t}_green`, { aspect: 'fixture', when: 'dark()',
        // It keeps no inn, as the first page says: a lamp had burned over the Howling Eagle's door (OR-12504).
        text: `${s.name} is shuttered for the night. A lamp burns in ${this.house(s)}.` }),
      ModuleSource.entity(this.placed, `${t}_why`, 'fact', `${f.why} ${this.oldest(region, s)}`.trim()),
      ...RegionFaith.lines(s, cult, `${t}_shrine`),
      // A path to companionship with the town's people, proved on its shrine's keeper (OR-2520).
      ...TownStanding.lines(region, s, f, cult), ...ColdHouses.lines(region, s),
    ];
  }
  // What had made the first town full, written for the country's town (DR-510): its encounters; the arcana's card table
  // at the inn's window (OR-2582); and one who draws the maps of the country, found by asking after the map pinned up
  // in the inn, who pays for word of its sides (Surveyors, RegionBounds).
  static beyond(region: Region, town: Settlement): string[] {
    return [...this.uneasy(town, region), ...this.table(town.id), ...Surveyors.sought(region, town)];
  }
  // What Trader 2 keeps back, for one who reads feeling (a telepath's Empathy: data/rules/minds.kyr's feels): unease
  // over a ring in the chest, come up off a dead hand. Once it is read, it can be asked after, and the ring is let go
  // at half its price (the mystic's first hour, OR-2440). Nobody else is told: the town stays thin to everyone else.
  // And the town's own encounters (uneasy.kyrt), each found by noticing or asking: one of each kind drawn for the
  // town (encounters).
  private static uneasy(s: Settlement, region: Region): string[] {
    const village = region.settlements[0]!, { wild } = this.archetype(region).words;
    return [...KyrTemplates.declared(this.encounters(region).flatMap(x => x.lines), { s: s.id, innkeeper: s.innkeeper,
      t: s.id, town: s.name, wild: `the pastures above ${s.name}`, wilds: s.id, edge: `${s.id}_green`,
      wilddeep: `${wild} by ${village.name}` }, 'uneasy ring'),
    ...KyrTemplates.declared(this.shapes(region).flatMap(x => x.lines), { t: s.id, terrain: region.terrain },
      'town shapes')];
  }
  // And a story-shape of the authored adventures, decomposed into a kit of the library (uneasy.kyrt's shape group: a
  // beast in the mill-race, a debt come due), or none: drawn by the world's seed under a salt of its own, so that the
  // encounters above are drawn as before; the salt was chosen so that the gates' reference lives and the worlds the
  // specs most walk (s0, s4, s7, g1, bakelo, journey, s and the rest of test/small/town-shapes-drawn's) draw none.
  static readonly written = KyrTemplates.parse(uneasy);
  private static readonly shaped = { ...ReferenceSettlement.written,
    sections: ReferenceSettlement.written.sections.filter(x => x.group === 'shape') };
  static readonly shapeSalt = 'shapes:6323';
  static shapes(region: Region): KyrSection[] {
    return KyrTemplates.choose(this.shaped, `${region.world ?? RegionKey.of(region)}:${this.shapeSalt}`);
  }
  private static readonly ring = { ...ReferenceSettlement.written,
    sections: ReferenceSettlement.written.sections.filter(x => x.group !== 'shape') };
  // The town's encounters, drawn from a repertoire (OR-8754: every start had had the antler tavern, the fading hero
  // and the Wizard of the Wicks): the ring, and one of each kind (a room of the house, a trouble in the wild beside the
  // town, a door off the green), keyed by the world's seed, so that one world always has the same town and two starts
  // differ in what is found in theirs. The salt was chosen so that the world gate's reference lives (s0, s4, s7) and
  // the specs' most walked first towns (g1, bakelo, journey, s) keep the owner's three they were written and measured
  // on, as FirstDeep's salts keep their deeps.
  static readonly salt = 'uneasy:1832844';
  static encounters(region: Region): KyrSection[] {
    return KyrTemplates.choose(this.ring, `${region.world ?? RegionKey.of(region)}:${this.salt}`);
  }
  // The window table (neighbours.kyrt's table section), its game dealt where the town's people sit.
  private static readonly dealt = KyrTemplates.parse(neighbours).sections.filter(x => x.group === 'table');
  static table(t: string): string[] {
    return ReferenceSettlement.dealt.flatMap(x => KyrTemplates.declared(x.lines, { t }, 'neighbours table'));
  }
  // Trader 2's house, by what the place lives by.
  static house(s: Settlement): string { return `${s.innkeeper}'s house`; }
  private static oldest(region: Region, s: Settlement): string {
    const family = Communities.plan(region, s).residents[0]?.family;
    return family ? `The ${family}s are the oldest family in ${s.name}.` : '';
  }
  static sells(wares: [string, number, number][]): PersonPart[] {
    return wares.map(([what, fee, n]) => ['Sells', what, Herbals.fee(what, fee), n]);
  }
  // A townsperson of the reference town made as a value (OR-8067).
  private static readonly made = { generator: 'reference-settlement', construct: 'Person' };
  // The trader at the gate: provisions, and one buyer for whatever of value comes up out of the ground, wonders among
  // it, as far as their purse goes (OR-13292).
  private static trader(s: Settlement, f: ReturnType<typeof Foundings.of>, region: Region): string[] {
    const t = s.id;
    return SettlementWriter.purse(ModuleSource.person(this.made, { id: `${t}_merchant`, name: s.merchant, at: `${t}_shop`,
      parts: [['Role', `the trader at the gate of ${s.name}, who ${this.archetype(region).words.merchant}`],
        SettlementWriter.of(s, 'merchant', region), ['Peaceable'], ...SettlementWriter.pronoun(s, 'merchant', f),
        ...this.sells([...this.provisions, ...this.dear]), ['Buys', 'grave_rings', 8],
        ['Buys', 'chapel_plate', 12]] }), { who: `${t}_merchant`, coin: 600, generator: 'reference-settlement',
      deals: [...RegionShops.dealing(`${t}_merchant`, 'general'), ...RegionShops.dealing(`${t}_merchant`, 'arms'),
        ...RegionShops.dealing(`${t}_merchant`, 'rare')] });
  }
  // The healer: remedies, and what the country gives; whatever is gathered or hunted in the woods is bought here, and
  // everything heard of them is told here (the rumours of the country are this one's, as an innkeeper's are).
  private static dealer(s: Settlement, f: ReturnType<typeof Foundings.of>, region: Region): string[] {
    const t = s.id, own = SettlementWriter.trade(s), words = this.archetype(region).words;
    const buys = [...new Map([...own.buys, ...Herbals.buys()]).entries()]
      .map(([what, fee]) => ['Buys', what, fee] as PersonPart);
    return SettlementWriter.purse(ModuleSource.person(this.made, { id: `${t}_innkeeper`, name: s.innkeeper,
      at: `${t}_taproom`, parts: [['Role', `healer at ${s.name}, who ${words.dealer}`],
        SettlementWriter.of(s, 'innkeeper', region), ['Profession', 'herbalist'],
        ...Held.parts(words.dealer), ['Peaceable'],
        ...SettlementWriter.pronoun(s, 'innkeeper', f), ...this.sells(this.remedies),
        ...buys] }), { who: `${t}_innkeeper`, coin: 200, generator: 'reference-settlement',
      deals: RegionShops.dealing(`${t}_innkeeper`, 'remedies'), treasure: false });
  }
  // The shrine: rest (a pallet by its fire for a coin, or a night on its floor for a ration), recovery (a dressing,
  // and the old learning of a restoration) and reflection, at its altar (RegionFaith).
  private static keeper(s: Settlement, f: ReturnType<typeof Foundings.of>, region: Region): string[] {
    const t = s.id;
    // A cleric: one the company may come to ask along (TownStanding).
    return ModuleSource.person(this.made, { id: `${t}_priest`, name: s.priest, at: `${t}_shrine`,
      parts: [['Role', SettlementWriter.called(region, s)],
        SettlementWriter.of(s, 'priest', region), ['Profession', 'priest'], ['Calling', 'cleric'], ['Peaceable'], ...SettlementWriter.pronoun(s, 'priest', f),
        ['Offers', 'lodging', 'a pallet by the church\'s stove, and a bowl of what is in the pot', 1],
        ['Offers', 'healing', 'a dressing, and a prayer said over it', 2], ['Offers', 'restoring', 'a restoration', 100]] });
  }
}
