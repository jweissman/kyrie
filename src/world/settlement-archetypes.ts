import woods from '../../data/generation/town/woods.kyrt' with { type: 'text' };
import { KyrTemplates, type KyrTemplate } from './kyr-template';
import type { DeepPurpose } from './deep/deep-purposes';

// The first town's archetypes (OR-7590; the owner, 5 December: "the thing I keep asking for is fundamental variability,
// but I feel like nothing changes"). The reference settlement (ReferenceSettlement) had been written for one terrain,
// and every unnamed new life drawn again until its first country was a forest (FreshSeeds): every start the same town
// beside the same old woods. Now it is one template among archetypes chosen by the first country's terrain. Each keeps
// the reference rules (two real traders and a shrine; one obvious dungeon readable from the town, within its hex; jobs
// uncovered, never handed out); its shape, people, trouble and dungeon kind are its own.
//   - woods: the forest's, the reference game as it was (the old woods, the fallen stones under the beeches).
//   - coast: the frost country's, a fishing town on a cold shore: a chandler and a net-maker, a shrine to the sea's
//     god, and the headland beyond the strand, with the stones on its back and the deep under it (woods.kyrt's
//     `coast` groups). The
//     first country has no shore on the world's shape (WorldShape.coast: none for the first country, whose land is its
//     seed's), so the sea is the hex's own: the strand, the headland and the deep are all within the town's hex.
//   - marsh: the fen country's (OR-7591), a town of staithes and reed thatch: a chandler on piles and a reed-cutter
//     who sells eels, and the fen beyond the last staithe, its old causeway, the reed-cutters' staithe, the pike's mere
//     and the island of fallen stones with the deep under it (woods.kyrt's `marsh` groups), all within the town's hex.
//   - mountain: the fell country's (OR-8753), a village of slate roofs under a pass: a chandler of dry stone and a
//     shepherd who sells fleeces, and the fell above it, its drove-way, the slate quarry, the bear's cave under the
//     crag and the fallen stones on its shoulder with the deep under them (woods.kyrt's `mountain` groups), all within
//     the town's hex. A dwarven mountain is that people's home, as a lizardfolk marsh is.
// Each archetype's wild beside the town is written with the woods' ids ({t}_wood_*), so that what reads them (the
// origins, the tally, the counsel, the deep's second door) reads any of them.
export interface ArchetypeWords {
  // The wild beside the town, as it is named after the deep place's name ("the old woods above Ashby").
  wild: string;
  // What the store sells for, and what the house trades in.
  merchant: string; dealer: string;
  // The store and the house, as they are seen.
  shop: string; tap: string;
  // What each of the three says the matter is in the town (TownMatters.plain): the house's, the store's, the shrine's.
  matters: [string, string, string];
  // The way down said of the town: where it is ({town}), and its sight of awe ({town}).
  named: string; found: string; awe: string;
  // The house's role, where the trade the town lives by is not the archetype's own.
  role?: string;
  // What the town's heart shows of the archetype by day, after what its founding shows (the sea, for the coast).
  green?: string;
  // Who sees a band go down into the deep while the company is up, and says so in the town.
  witness: string;
}
export interface SettlementArchetype {
  id: string; terrains: string[]; template: KyrTemplate; approaches: string[]; words: ArchetypeWords;
  // Its groups' prefix in the template (woods.kyrt: the woods' own groups bare, the coast's `coastbase` and the rest).
  prefix: string;
  // The god the shrine keeps, where it is the archetype's (the sea's), not the country's.
  god?: { deity: string; domain: string };
  // What made the town (Foundings), where the archetype says (a fishing town).
  founding?: 'fishing';
  // The peoples whose own country of its terrain it is not written for: a lizardfolk marsh is that people's home, begun
  // in at home (FreshSeeds.home), never the reference game's human first town.
  unless?: string[];
}
export class SettlementArchetypes {
  // The wilds beside the first towns, every archetype's (data/generation/town/woods.kyrt).
  static readonly wilds = KyrTemplates.parse(woods);
  static readonly woods: SettlementArchetype = {
    id: 'woods', terrains: ['forest'], template: SettlementArchetypes.wilds, prefix: '', approaches: ['ride', 'burners', 'hollow'],
    words: {
      wild: 'the old woods', witness: 'A charcoal-burner',
      merchant: 'sells what the woods ask for and buys what comes out of them',
      dealer: 'trades in what the woods give and hears what is seen in them',
      shop: 'A long low room under the eaves, sacks and coils of rope along one wall and arms on pegs along the other. A lamp burns over the counter, and the scales on it are kept bright.',
      tap: 'A fire in the middle of the floor, and the smoke going up through the thatch. Bunches of herbs hang from the rafters, and skins are stretched on frames by the door. Whoever comes out of the woods comes here first, to sell what they found and say what they saw. What the house has bought of them is kept in an iron-bound chest under the bench.',
      matters: ["'Rain on the thatch, and the price of skins,' says {keeper}. 'What comes out of the woods comes through here.'",
        "'Trade is slow,' says {merchant}. 'Folk buy rope and lamp-oil to go up the hill, and sell me what they bring down.'",
        "'Births and burials,' says {priest}. 'Now and then a sprain from the woods.'"],
      named: 'Under the fallen stones in the old woods above {town} a stair goes down, into {site}.',
      found: 'The way down into {site} is between the fallen stones under the beeches, in the old woods.',
      awe: 'The steps come out on a ledge over a hall that could hold the whole of {town}. Its pillars go down past your light, and far down water lies still.',
    } };
  static readonly coast: SettlementArchetype = {
    id: 'coast', terrains: ['frost'], template: SettlementArchetypes.wilds, prefix: 'coast', approaches: ['cliff', 'strand', 'gully'],
    god: { deity: 'lir', domain: 'oceans' }, founding: 'fishing',
    words: {
      wild: 'the headland', witness: 'A boy at the nets',
      merchant: 'sells what the boats and the headland ask for and buys what comes up out of it',
      dealer: 'mends nets, sells the catch, and hears what is seen along the shore',
      role: 'net-maker and fishmonger',
      green: 'Past the last house the grey sea comes in over the shingle.',
      shop: 'A chandlery under a turf roof: coils of rope and cork floats along one wall, tar in pots, and arms on pegs along the other. A lamp burns over the counter, and the scales on it are kept bright.',
      tap: 'A fire of driftwood in the middle of the floor, and the smoke going up through the turf. Nets hang drying from the rafters, and split fish on a line by the door. Whoever comes in off the boats or the headland comes here first, to sell the catch and say what they saw. What the house has bought of them is kept in an iron-bound chest under the bench.',
      matters: ["'Wind, and the price of fish,' says {keeper}. 'What comes in off the sea comes through here.'",
        "'Trade is slow,' says {merchant}. 'Folk buy rope and lamp-oil for the boats, and now and then for the headland.'",
        "'Births and drownings,' says {priest}. 'The sea gives, and the sea takes back.'"],
      named: 'Under the fallen stones on the headland above {town} a stair goes down, into {site}.',
      found: 'The way down into {site} is between the fallen stones on the headland, beyond the strand.',
      awe: 'The steps come out on a ledge over a sea-cave that could hold the whole of {town}. Its walls go down past your light, and far down the sea moves in the dark, rising and falling.',
    } };
  static readonly marsh: SettlementArchetype = {
    id: 'marsh', terrains: ['marsh'], template: SettlementArchetypes.wilds, prefix: 'marsh', unless: ['lizardfolk'],
    approaches: ['causeway', 'staithe', 'dyke'],
    words: {
      wild: 'the fen', witness: 'A reed-cutter',
      merchant: 'sells what the fen asks for and buys what comes out of it',
      dealer: 'cuts reed, sells eels, and hears what is seen out on the fen',
      role: 'reed-cutter and eel-seller',
      green: 'Past the last staithe the reeds begin, and open water shines among them.',
      shop: 'A long room on piles over the water: coils of rope and eel-traps along one wall, poles and arms on pegs along the other. A lamp burns over the counter, and the scales on it are kept bright.',
      tap: 'A peat fire in the middle of the floor, and the smoke going up through the reed thatch. Eel-traps hang from the rafters, and bundles of cut reed stand by the door. Whoever comes in off the fen comes here first, to sell what they cut or caught and say what they saw. What the house has bought of them is kept in an iron-bound chest under the bench.',
      matters: ["'Water, and the price of eels,' says {keeper}. 'What comes in off the fen comes through here.'",
        "'Trade is slow,' says {merchant}. 'Folk buy rope and lamp-oil for the punts, and now and then for the island.'",
        "'Births and fevers,' says {priest}. 'The fen breathes them in and out.'"],
      named: 'Under the fallen stones on the island in the fen beyond {town} a stair goes down, into {site}.',
      found: 'The way down into {site} is between the fallen stones on the island in the fen.',
      awe: 'The steps come out on a ledge over a hall that could hold the whole of {town}. Black water fills it from wall to wall, still as glass, and your light lies on it and does not sink.',
    } };
  static readonly mountain: SettlementArchetype = {
    id: 'mountain', terrains: ['mountain'], template: SettlementArchetypes.wilds, prefix: 'mountain',
    unless: ['dwarf'], approaches: ['drove', 'quarry', 'gill'],
    words: {
      wild: 'the fell', witness: 'A shepherd',
      merchant: 'sells what the fell asks for and buys what comes down off it',
      dealer: 'keeps sheep, sells fleeces, and hears what is seen up on the fell',
      role: 'shepherd and wool-seller',
      green: 'Above the last roof the fell goes up in grey scree to the sky.',
      shop: 'A long low room of dry stone under a slate roof: coils of rope and crooks along one wall, picks and arms on pegs along the other. A lamp burns over the counter, and the scales on it are kept bright.',
      tap: 'A fire of peat and heather in the middle of the floor, and the smoke going up through a gap in the slates. Fleeces are piled on the benches, and crooks lean by the door. Whoever comes down off the fell comes here first, to sell what they found and say what they saw. What the house has bought of them is kept in an iron-bound chest under the bench.',
      matters: ["'Snow, and the price of wool,' says {keeper}. 'What comes down off the fell comes through here.'",
        "'Trade is slow,' says {merchant}. 'Folk buy rope and lamp-oil for the high pasture, and now and then for the stones.'",
        "'Births and falls,' says {priest}. 'The fell takes its tithe in broken legs.'"],
      named: 'Under the fallen stones on the shoulder of the fell above {town} a stair goes down, into {site}.',
      found: 'The way down into {site} is between the fallen stones on the shoulder of the fell.',
      awe: 'The steps come out on a ledge over a hall that could hold the whole of {town}. Its far wall is the bare rock of the fell, and cold air pours past you down into the dark.',
    } };
  static readonly all: SettlementArchetype[] = [this.woods, this.coast, this.marsh, this.mountain];
  // Every terrain an archetype is written for.
  static readonly terrains = new Set(this.all.flatMap(a => a.terrains));
  static of(terrain: string): SettlementArchetype | undefined {
    return this.all.find(a => a.terrains.includes(terrain));
  }
  // Whether a first town is written for a country of this terrain and people.
  static written(terrain: string, ancestry?: string): boolean {
    const a = this.of(terrain);
    return !!a && !(ancestry && a.unless?.includes(ancestry));
  }
  // A deep purpose as it is told beside an archetype's town: its own words over the woods' (the purpose's `coast`, its
  // name, its stair, its rooms' and the ledge's scenes, and the words of its second door), as made where it has none.
  static dress(purpose: DeepPurpose, archetype: SettlementArchetype): DeepPurpose {
    const over = (purpose as DeepPurpose & Record<string, unknown>)[archetype.id];
    return over && typeof over === 'object' ? this.merge(purpose, over as Record<string, unknown>) as DeepPurpose : purpose;
  }
  private static merge(base: unknown, over: Record<string, unknown>): unknown {
    const out: Record<string, unknown> = { ...base as Record<string, unknown> };
    for (const [k, v] of Object.entries(over)) {
      const was = out[k];
      out[k] = v && typeof v === 'object' && !Array.isArray(v) && was && typeof was === 'object' && !Array.isArray(was)
        ? this.merge(was, v as Record<string, unknown>) : v;
    }
    return out;
  }
}
