import { describe, expect, it } from 'bun:test';
import { FreshSeeds } from '../src/world/fresh-seeds';
import { FirstChoice } from '../src/creation/first-choice';
import { WorldAssembler } from '../src/world/world-assembler';
import { RegionWriter } from '../src/world/region-writer';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { SettlementArchetypes } from '../src/world/settlement-archetypes';

// Every new life begins in the reference game (the owner's playtest, 25 November: "it takes way too long to start up a
// new world; and once you do it's all very sweaty and unclear how to get to the dungeon, if there is one"): the seed
// an unnamed new life rolls (the engine's { kind: 'seed' }, and the terminal's) is drawn again until its first
// country's first town is the reference game's settlement, with the old woods beside it and the way down found there
// by searching the fallen stones. Gate worlds and seeds named keep theirs (Iscoed is a marsh). The countries' texts
// only, no world.
describe('a new life\'s world', () => {
  it('always begins in the reference game\'s settlement, with the way down findable in its woods', () => {
    let n = 0;
    const seeds = Array.from({ length: 6 }, () => FreshSeeds.seed(() => `fresh${n++}`));
    expect(n).toBeGreaterThan(6);
    for (const seed of seeds) {
      const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region);
      expect([seed, town?.name]).toEqual([seed, expect.any(String)]);
      const t = town!.id, text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
      expect([seed, new RegExp(`Passage ${t}_wood_down .* hidden until ${t}_wood_door`).test(text),
        text.includes(`Discovery ${t}_wood_door `)]).toEqual([seed, true, true]);
    }
  });
  // OR-772: s7's first town was founded as a fortress, whose gate-tower is climbed to see the country from; the
  // reference settlement written in its place has no gate-tower, and the sights from it are not written either.
  it('sees no country from a founding\'s height the reference settlement does not have', () => {
    const region = WorldAssembler.region('s7', [0, 0]), t = ReferenceSettlement.of(region)!.id;
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    expect(text).not.toContain(`Place ${t}_gate `);
    expect(text.match(new RegExp(`Observe \\w+ at ${t}_gate `, 'g')) ?? []).toEqual([]);
  });
  it('is drawn at random for a life with no seed named, and never changes one that is named', () => {
    expect(FreshSeeds.referenced(FreshSeeds.seed(FirstChoice.seed))).toBe(true);
    // Iscoed is a marsh; kite, a forest, is one of the worlds the specs walk by name, which keep their first town.
    expect([FreshSeeds.referenced('iscoed'), FreshSeeds.referenced('kite')]).toEqual([false, false]);
  });
});

// Settlement archetypes (OR-7590; the owner, 5 December: "the thing I keep asking for is fundamental variability, but
// I feel like nothing changes"): the reference settlement is one template among archetypes chosen by the first
// country's terrain, the woods' on a forest and the coast's on the frost country. Proved by properties over a pool of
// coast seeds, never by one world pinned: every coast town has its two traders and a shrine to the sea's god, its
// dungeon one obvious way from the strand within its hex, its gold leading there, and none of the woods' words. Its
// walks (the gold to the deep from every life offered, a first expedition home) are test/first-deep-held's.
const coasts = ['coast2', 'coast6', 'coast9', 'coast12', 'coast18', 'coast21'];
describe('the coast\'s first town, over a pool of seeds', () => {
  const drawn = coasts.map(seed => {
    const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region);
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    return { seed, region, town, text, t: town?.id ?? '' };
  });
  it('is the coast archetype on every seed, drawn as a fresh life draws', () => {
    expect(drawn.map(x => [x.seed, x.town && ReferenceSettlement.archetype(x.region).id])).toEqual(coasts.map(s => [s, 'coast']));
    expect(coasts.every(s => FreshSeeds.referenced(s))).toBe(true);
    // A fresh life draws every archetype: over sixty draws each comes up.
    let n = 0;
    const kinds = new Set(Array.from({ length: 60 }, () => FreshSeeds.seed(() => `fresh${n++}`))
      .map(seed => ReferenceSettlement.archetype(WorldAssembler.region(seed, [0, 0])).id));
    expect([...kinds].sort()).toEqual(['coast', 'marsh', 'mountain', 'woods']);
  });
  it('has a trader at its gate, a healer, and a church to the sea\'s god to rest at', () => {
    for (const { seed, text, t } of drawn) {
      const person = (who: string) => text.split('\n').find(l => l.startsWith(`  Person ${t}_${who} `)) ?? '';
      expect([seed, /Sells lantern .* Sells rope /.test(person('merchant')), /Role "healer at .* who mends whoever is carried in and hears what is seen along the shore/.test(person('innkeeper')),
        /Sells \w+ for \d+ coin/.test(person('innkeeper'))]).toEqual([seed, true, true, true]);
      expect([seed, text.includes(`Place ${t}_shrine "the church of Lir"`), text.includes(`Initially Assert restful(${t}_shrine).`)])
        .toEqual([seed, true, true]);
      expect(text).toContain(`Place ${t}_green "the strand at ${drawn.find(x => x.seed === seed)!.town!.name}"`);
    }
  });
  it('shows its dungeon from the strand, one way out to the headland and down, within the town\'s hex', () => {
    for (const { seed, text, t } of drawn) {
      const has = (re: string) => new RegExp(re).test(text);
      expect([seed, has(`Observe ${t}_wood_above at ${t}_green .* teaches ${t}_wood_seen`),
        has(`Place ${t}_wood "the headland above .*" is site within ${t}\\.`),
        has(`Passage ${t}_wood_path .* between ${t}_green and ${t}_wood_edge`),
        has(`Place ${t}_wood_stones "the fallen stones on the headland" is room within ${t}_wood `),
        has(`Passage ${t}_wood_down .* between ${t}_wood_stones and ${t}_ud hidden until ${t}_wood_door`),
        has(`Objective ${t}_wood_go when .* toward ${t}_wood_stones`), has(`Objective ${t}_wood_below after ${t}_wood_go when .* toward ${t}_ud `),
        has(`Initially Assert leadsTo\\(${t}_wood_stones_known, ${t}_wood_stones\\)`)])
        .toEqual([seed, true, true, true, true, true, true, true, true]);
    }
  });
  it('says none of the woods\' words in its own places', () => {
    for (const { seed, text, t } of drawn) {
      const own = text.split('\n').filter(l => new RegExp(`\\b${t}_(wood|ud\\b|green|shop|taproom|shrine|innkeeper|merchant|priest|tr_)`).test(l));
      const said = own.flatMap(l => l.match(/"[^"]*"/g) ?? [])
        .filter(x => /\bwoods\b|beech|holly|charcoal|burners'/i.test(x));
      expect([seed, said]).toEqual([seed, []]);
    }
  });
});

// The marsh's first town (OR-7591), over a pool of marsh seeds a fresh life draws: a town of staithes, a chandler and
// a reed-cutter who sells eels, its dungeon under the island in the fen one obvious way from its heart within its hex,
// and none of the woods' or the headland's words. Its start whole (basics, an unusual site, the dungeon held in the
// hex) is test/start-census's.
const marshes = ['subotegi', 'kobokedo', 'hetujedo', 'tafofuwe'];
describe('the marsh\'s first town, over a pool of seeds', () => {
  const drawn = marshes.map(seed => {
    const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region);
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    return { seed, region, town, text, t: town?.id ?? '' };
  });
  it('is the marsh archetype on every seed, its trader, its healer and a church to rest at', () => {
    expect(drawn.map(x => [x.seed, x.town && ReferenceSettlement.archetype(x.region).id]))
      .toEqual(marshes.map(s => [s, 'marsh']));
    for (const { seed, text, t } of drawn) {
      const person = (who: string) => text.split('\n').find(l => l.startsWith(`  Person ${t}_${who} `)) ?? '';
      expect([seed, /Sells lantern .* Sells rope /.test(person('merchant')),
        /Role "healer at .* what is seen out on the fen/.test(person('innkeeper')), text.includes(`Initially Assert restful(${t}_shrine).`)])
        .toEqual([seed, true, true, true]);
    }
  });
  it('shows its dungeon from the town, one way out into the fen and down, within the town\'s hex', () => {
    for (const { seed, text, t } of drawn) {
      const has = (re: string) => new RegExp(re).test(text);
      expect([seed, has(`Observe ${t}_wood_above at ${t}_green .* teaches ${t}_wood_seen`),
        has(`Place ${t}_wood "the fen beyond .*" is site within ${t}\\.`),
        has(`Place ${t}_wood_stones "the fallen stones on the island" is room within ${t}_wood `),
        has(`Passage ${t}_wood_down .* between ${t}_wood_stones and ${t}_ud hidden until ${t}_wood_door`),
        has(`Objective ${t}_wood_below after ${t}_wood_go when .* toward ${t}_ud `),
        has(`Initially Assert leadsTo\\(${t}_wood_stones_known, ${t}_wood_stones\\)`)])
        .toEqual([seed, true, true, true, true, true, true]);
    }
  });
  it('says none of the woods\' or the headland\'s words in its own places', () => {
    for (const { seed, text, t } of drawn) {
      const own = text.split('\n').filter(l => new RegExp(`\\b${t}_(wood|ud\\b|green|shop|taproom|shrine|innkeeper|merchant|priest|tr_)`).test(l));
      const said = own.flatMap(l => l.match(/"[^"]*"/g) ?? [])
        .filter(x => /\bwoods\b|beech|\bholly\b|charcoal|burners'|headland|strand|conger|salt-boil/i.test(x));
      expect([seed, said]).toEqual([seed, []]);
    }
  });
});

// The mountain's first town (OR-8753), over a pool of mountain seeds a fresh life draws: a village of slate roofs under
// a pass, a chandler and a shepherd who sells fleeces, its dungeon under the shoulder of the fell one obvious way from
// its heart within its hex, and none of the woods', the headland's or the fen's words. A dwarven mountain is that
// people's home, never the reference game's town. Its start whole is test/start-census's.
const mountains = ['taloruwa', 'suramoja', 'tapagado', 'fagagaja'];
describe('the mountain\'s first town, over a pool of seeds', () => {
  const drawn = mountains.map(seed => {
    const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region);
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    return { seed, region, town, text, t: town?.id ?? '' };
  });
  it('is the mountain archetype on every seed, its trader, its healer and a church to rest at', () => {
    expect(drawn.map(x => [x.seed, x.town && ReferenceSettlement.archetype(x.region).id]))
      .toEqual(mountains.map(s => [s, 'mountain']));
    for (const { seed, text, t } of drawn) {
      const person = (who: string) => text.split('\n').find(l => l.startsWith(`  Person ${t}_${who} `)) ?? '';
      expect([seed, /Sells lantern .* Sells rope /.test(person('merchant')),
        /Role "healer at .* what is seen up on the fell/.test(person('innkeeper')), text.includes(`Initially Assert restful(${t}_shrine).`)])
        .toEqual([seed, true, true, true]);
    }
    // A dwarven mountain is that people's own (SettlementArchetypes.mountain.unless).
    expect(SettlementArchetypes.written('mountain', 'dwarf')).toBe(false);
  });
  it('shows its dungeon from the town, one way up the fell and down, within the town\'s hex', () => {
    for (const { seed, text, t } of drawn) {
      const has = (re: string) => new RegExp(re).test(text);
      expect([seed, has(`Observe ${t}_wood_above at ${t}_green .* teaches ${t}_wood_seen`),
        has(`Place ${t}_wood "the fell above .*" is site within ${t}\\.`),
        has(`Place ${t}_wood_stones "the fallen stones on the shoulder of the fell" is room within ${t}_wood `),
        has(`Passage ${t}_wood_down .* between ${t}_wood_stones and ${t}_ud hidden until ${t}_wood_door`),
        has(`Objective ${t}_wood_below after ${t}_wood_go when .* toward ${t}_ud `),
        has(`Initially Assert leadsTo\\(${t}_wood_stones_known, ${t}_wood_stones\\)`)])
        .toEqual([seed, true, true, true, true, true, true]);
    }
  });
  it('says none of the woods\', the headland\'s or the fen\'s words in its own places', () => {
    for (const { seed, text, t } of drawn) {
      const own = text.split('\n').filter(l => new RegExp(`\\b${t}_(wood|ud\\b|green|shop|taproom|shrine|innkeeper|merchant|priest|tr_)`).test(l));
      const said = own.flatMap(l => l.match(/"[^"]*"/g) ?? [])
        .filter(x => /\bwoods\b|beech|\bholly\b|charcoal-burn|burners'|headland|strand|conger|salt-boil/i.test(x)
          || /\bfen\b|staithe|causeway/i.test(x));
      expect([seed, said]).toEqual([seed, []]);
    }
  });
});
