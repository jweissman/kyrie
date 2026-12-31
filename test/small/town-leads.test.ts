import { NarratorWords } from '../../src/presentation/narrator-words';
import { describe, expect, it } from 'bun:test';
import { WorldDrawings } from '../../src/world/world-drawings';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionWriter } from '../../src/world/region-writer';
import { RegionGates } from '../../src/world/region-gates';
import { Provinces } from '../../src/world/provinces';
import { Countries } from '../../src/world/countries';
import { RegionIds } from '../../src/region-ids';
import { ClauseLoad } from '../../src/presentation/clause-load';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { AdventureHearsay } from '../../src/world/adventure-hearsay';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { ModuleSource } from 'kyr-lang';
import { AdventureCensus } from '../../scripts/adventure-census';
import kept from '../../ratchets.json';

const ledger = kept as unknown as Record<string, { value: number }>;

// What the reference game's town gives of the country's provinces (the owner, 1 December: one grounded lead per
// province, seen in town, asked of one person, only after the company's first return from the deep;
// data/generation/town/notice.kyrt's returnlead, RegionGates.leads). The countries drawn only, no world built; the
// life led by one into its province is CI's walk (test/features/world/the-second-expedition).
const lead = (id: string) => Countries.provinces.find(c => c.id === id)!.lead;
describe('the town\'s leads', () => {
  it('on s0 writes one for each province that has one, nearest first, each read only after the first return', async () => {
    const { region } = await WorldDrawings.of('s0', NodeBundleSource.shared);
    const town = ReferenceSettlement.of(region)!, t = town.id;
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    // Those placed after the country filled (countries.json's late) after the rest (OR-5910).
    const led = RegionGates.led(region, town);
    expect(led.length).toBe(Countries.provinces.filter(c => c.lead).length);
    // The nearest by the road first: the Lull, whose road leaves the first town's own green.
    expect(led[0]!.country).toBe('lull');
    for (const [i, p] of led.entries()) {
      const room = Provinces.room(p.country), id = `${room}_lead`, l = lead(p.country)!, way = Provinces.way(p.country);
      // Seen on the green, and only from the first homecoming out of the deep (the start stays empty); after the first,
      // only once the way in of the one before has been reached. It had waited on the meeting at the board (hail): six
      // of nine led lives went home to the store or the shrine, and were met only after two more trips (OR-8125).
      // A way in reached is either: its gate, or its way within the hex.
      const before = led[i - 1]?.country ?? '', prev = Provinces.room(before), was = Provinces.way(before);
      const sign = new RegExp(`Observe ${id}_sign at ${t}_green as sign when ${t}_deepest\\(party\\) >= 1 and not ${id}_led\\(party\\)`
        + (i ? ` and \\(been\\(party, ${prev}\\) or been\\(party, ${was}\\)\\)` : ' and not \\(been'));
      expect([p.country, sign.test(text)]).toEqual([p.country, true]);
      // Seen, an aim to ask about it, by the place its asker keeps: who that is, a company may not have met, and it had
      // then known "of no way there" (OR-12372).
      const at = { innkeeper: 'taproom', merchant: 'shop', priest: 'shrine' }[l.ask];
      expect(text).toContain(`Objective ${id}_asking when knows(party, ${id}_seen) and not `
        + `(been(party, ${room}) or been(party, ${way})) until ${id}_led(party) toward ${t}_${l.ask} by ${t}_${at} "Ask at {${t}_${at}} about ${l.about}.".`);
      expect([`region__${id}_asking`, `region__${id}_aim`, `region__${t}_job1_aim`].map(a => RegionIds.leadTo(a)))
        .toEqual([Provinces.install(p.country), Provinces.install(p.country), undefined]);
      // Asked of one person of the town's three, on the grounds seen.
      expect(text).toContain(`Topic ${id}_ask with ${t}_${l.ask} "Ask {${t}_${l.ask}} about ${l.about}" when knows(actor, ${id}_seen)`);
      // Told, the province's heard fact is known, and the aim is its way in, within the hex: no map is given, which
      // had earned the world map unsaid and led the life beyond the hex (OR-9746).
      const reached = `(been(party, ${room}) or been(party, ${way}))`;
      expect(text).toContain(`On discuss { Assert knows(actor, ${room}_beyond). Assert knows(actor, ${way}_known). `
        + `Assert ${id}_led(actor). }`);
      // The first alone is also led to by the smith's lantern, answered there (OR-13724).
      expect(text).toContain(`Objective ${id}_aim when (${id}_led(party)${i ? '' : ` or knows(party, ${t}_answered)`}) `
        + `and not ${reached} toward ${way} `);
      // Its way within the town's own hex (OR-8125): a place of the town's wild, off one of its open places by a track
      // hidden until the lead tells of it.
      expect(text).toContain(`Place ${way} "the way to ${p.name}" is room within ${t}_wood outdoors.`);
      expect(text).toContain(`Passage ${way}_track "the ${Provinces.country(p.country).side} track toward ${p.name}" is path `
        + `between ${t}_wood_${RegionGates.host(Provinces.country(p.country))} and ${way} taking 30 minutes hidden until ${way}_known.`);
    }
    // And each found without its lead (OR-9520): a waymark at the place its track leaves, noticed against a difficulty
    // after the first return, one at a time a place: each once the way in before it off that same place is reached.
    const host = (id: string) => RegionGates.host(Provinces.country(id));
    for (const [i, p] of led.entries()) {
      const way = Provinces.way(p.country), before = led.slice(0, i).findLast(x => host(x.country) === host(p.country));
      const reached = (id: string) => `(been(party, ${Provinces.room(id)}) or been(party, ${Provinces.way(id)}))`;
      expect(text).toContain(`Observe ${way}_mark at ${t}_wood_${host(p.country)} as sign against dc_easy when ${t}_due(party)`
        + `${before ? ` and ${reached(before.country)}` : ''} and not ${reached(p.country)} and not knows(party, ${way}_known) `
        + `"A waymark lies fallen where a track goes off ${Provinces.country(p.country).side}. Its arm reads: ${p.name}." `
        + `teaches ${way}_known.`);
    }
    expect(AdventureCensus.second(text).length).toBe(led.length);
    // Nowhere else, and nothing of it before the first return: every lead line reads the meeting or what it set.
    expect(text.match(/_lead_sign at /g)?.length).toBe(led.length);
    // Each aim says where its way lies: the track from the place it leaves, naming no place but its province (OR-9540).
    const aims = AdventureCensus.aims(text);
    expect([aims.all, aims.astray]).toEqual([led.length, []]);
    expect(aims.astray.length).toBeLessThanOrEqual(ledger['adventure-census.s0.astray']!.value);
  });
  it('gives every province of the country a lead', () => {
    expect(Countries.provinces.filter(c => !c.lead).map(c => c.id)).toEqual([]);
  });
  it('is terse: each says what is seen and what is told in a sentence or three, none chaining clause on clause', () => {
    for (const c of Countries.provinces.filter(x => x.lead)) {
      const l = c.lead!;
      expect([c.id, l.says.includes('{who}')]).toEqual([c.id, true]);
      for (const text of [l.seen, l.says]) {
        const load = ClauseLoad.said([text.replaceAll('{who}', 'Finnan').replaceAll('{heart}', 'the green')]);
        expect([c.id, load.sentences <= 3, load.heavy]).toEqual([c.id, true, []]);
        expect([c.id, /\b(someone|something)\b/i.test(text)]).toEqual([c.id, false]);
      }
    }
  });
});
// What the town's people have heard of the adventures in the country round (OR-8125), from the first day: hearsay had
// for the asking, each adventure told of once, by one of the three. Asked in a world, and the way followed:
// test/aims-across-the-hex.
describe('what the town has heard of the country round', () => {
  const written = async () => {
    const { region } = await WorldDrawings.of('s0', NodeBundleSource.shared), town = ReferenceSettlement.of(region)!;
    const text = AdventureHearsay.source(region, town);
    return { t: town.id, text, all: (re: RegExp) => [...text.matchAll(re)].map(m => m[1]!) };
  };
  it('tells of every adventure once, two new to each of the three a day, and gives no aim', async () => {
    const { t, text, all } = await written(), ids = Countries.provinces.map(c => c.id).sort();
    expect(all(/Entity (\w+)_told: fact/g).sort()).toEqual(ids);
    expect(all(/testimony\(\w+, (\w+)_word\)/g).sort()).toEqual(ids);
    // Each puts its way in on the map, shows the track there and tells the ways to it from the green.
    for (const id of ids) {
      expect(text).toContain(`leadsTo(${id}_told, ${Provinces.way(id)})`);
      expect(text).toContain(`revealedBy(${Provinces.way(id)}_track, ${id}_told)`);
      expect(text).toContain(`leadsVia(${id}_told, ${t}_wood_path)`);
    }
    const first = all(/Initially Assert noticeable\((\w+)_word\)/g), who = new Map([...text
      .matchAll(/testimony\((\w+), (\w+)_word\)/g)].map(m => [m[2]!, m[1]!]));
    const tellers = AdventureHearsay.tellers.map(x => `${t}_${x}`).sort();
    const day = (told: string[]) => told.map(id => who.get(id)!).sort();
    expect(day(first)).toEqual(tellers.flatMap(x => [x, x]));
    const later: string[][] = [];
    for (const m of text.matchAll(/Rule (\w+)_word_fresh when day\(clock\) >= (\d+) /g)) {
      (later[+m[2]! - 2] ??= []).push(m[1]!);
    }
    for (const told of later.slice(0, -1)) { expect(day(told)).toEqual(tellers.flatMap(x => [x, x])); }
    expect([...first, ...later.flat()].sort()).toEqual(ids);
    // One of a day's to each is told unasked, to a company they know.
    for (const told of [first, ...later.slice(0, -1)]) {
      expect(day(told.filter(id => text.includes(`Observe ${id}_told_heard near `)))).toEqual(tellers);
    }
    // And says who tells it (OR-10822): "‘They say…’" had come unsigned as the company took its leave.
    const unasked = [...text.matchAll(/_told_heard near (\w+) as .*? "(.*)" teaches/g)];
    expect(unasked.length).toBeGreaterThan(3);
    for (const [, who, said] of unasked) {
      expect(said).toMatch(new RegExp(`^\\{${who}\\} has news for you: 'They say .+ That is .+\\.'$`));
      // And is not noted again under it: the thing learned is said whole in it.
      expect(NarratorWords.heard(said!.split("'").slice(1, -1).join("'"), new Set([said!]), [])).toBe(true);
    }
    // One at a time (test/small/known-on-return): a later day's comes in its turn, after the same one's of the day
    // before.
    const last = new Map<string, string>();
    for (const [, id, by, when] of text.matchAll(/Observe (\w+)_told_heard near (\w+) as hearsay when (.*?) "\{/g)) {
      const before = last.get(by!);
      expect([id, when!.includes(`inTurn(${id}_told)`), text.includes(`Rule ${id}_told_in_turn when `
        + `(knows(party, ${before}_told) or stale(${before}_told)) and not together(${by}, party)`)])
        .toEqual([id, !!before, !!before]);
      last.set(by!, id!);
    }
    // No aim, but one the player chooses of what was asked after (DR-541).
    expect(all(/Objective (\w+)_told_go when seeks\(party, \1_told\) until /g).sort()).toEqual(ids);
    expect(text.replaceAll(/Objective \w+_told_go when seeks/g, '')).not.toMatch(/Objective |Topic /);
  });
  it('is a module whose every file is there, its declarations written as values or as their Kyr', async () => {
    const { region } = await WorldDrawings.of('s0', NodeBundleSource.shared);
    const heads = Countries.provinces.map(c => ({ id: Provinces.install(c.id), bundle: '', head: true as const }));
    const beside = [false, true].map(asText => {
      const files: Record<string, string> = {}, was = ModuleSource.asText;
      ModuleSource.asText = asText;
      try { AdventureHearsay.into([{ id: 'region', bundle: 'w/region/module.json' }, ...heads], region, files); }
      finally { ModuleSource.asText = was; }
      const { ir = {} } = JSON.parse(files['w/hearsay/module.json']!) as { ir?: Record<string, string> };
      const named = Object.values(ir).map(f => `w/hearsay/${f}`);
      expect([...Object.keys(files), ...named].filter(f => !files[f])).toEqual([]);
      return named.length;
    });
    expect(beside).toEqual([1, 0]);
  });
  it('says each as hearsay, tersely, with what is said of it and where its track leaves the wild', async () => {
    const { t, text } = await written();
    for (const c of Countries.provinces) {
      const said = JSON.parse(/: fact (".*")\.$/m.exec(text.slice(text.indexOf(`Entity ${c.id}_told`)))![1]!) as string;
      expect(said).toBe(AdventureHearsay.said(c, `${t}_wood_${RegionGates.host(c)}`));
      expect(said).toMatch(/^They say .+\. That is (in|at) .+, by the \w+ track off \{\w+\}\.$/);
      expect([c.id, said.includes(c.name), said.includes('_seat}')]).toEqual([c.id, true, !c.eponym]);
      const load = ClauseLoad.said([said.replace(/\{\w+\}/g, 'Quillet')]);
      expect([c.id, load.sentences <= 3, load.heavy]).toEqual([c.id, true, []]);
    }
  });
});
