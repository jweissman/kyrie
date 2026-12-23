import { describe, expect, it } from 'bun:test';
import { WorldDrawings } from '../../src/world/world-drawings';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionWriter } from '../../src/world/region-writer';
import { RegionGates } from '../../src/world/region-gates';
import { Provinces } from '../../src/world/provinces';
import { Countries } from '../../src/world/countries';
import { ClauseLoad } from '../../src/presentation/clause-load';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { AdventureCensus } from '../../scripts/adventure-census';
import kept from '../../ratchets.json';

const ledger = kept as unknown as Record<string, { value: number }>;

// What the reference game's town gives of the country's provinces (the owner, 1 December: one grounded lead per
// province, seen in town, asked of one person, only after the company's first return from the deep;
// data/generation/town/notice.kyrt's returnlead, RegionGates.leads). The countries drawn only, no world built; the
// life led by one into its province is CI's walk (test/features/world/the-town-leads-out).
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
      const room = Provinces.room(p.country), id = `${room}_lead`, l = lead(p.country)!;
      // Seen on the green, and only once the first return has been met (the start stays empty); after the first, only
      // once the way in of the one before has been reached.
      // A way in reached is either: its gate, or its way within the hex.
      const before = led[i - 1]?.country ?? '', prev = Provinces.room(before), was = Provinces.way(before);
      const sign = new RegExp(`Observe ${id}_sign at ${t}_green as sign when ${t}_hail\\(party\\)`
        + (i ? ` and \\(been\\(party, ${prev}\\) or been\\(party, ${was}\\)\\)` : ' and not \\(been'));
      expect([p.country, sign.test(text)]).toEqual([p.country, true]);
      // Asked of one person of the town's three, on the grounds seen.
      expect(text).toContain(`Topic ${id}_ask with ${t}_${l.ask} "Ask {${t}_${l.ask}} about ${l.about}" when knows(actor, ${id}_seen)`);
      // Told, the province's heard fact is known, and the aim is its way in, within the hex: no map is given, which
      // had earned the world map unsaid and led the life beyond the hex (OR-9746).
      const way = Provinces.way(p.country), reached = `(been(party, ${room}) or been(party, ${way}))`;
      expect(text).toContain(`On discuss { Assert knows(actor, ${room}_beyond). Assert knows(actor, ${way}_known). `
        + `Assert ${id}_led(actor). }`);
      expect(text).toContain(`Objective ${id}_aim when ${id}_led(party) and not ${reached} toward ${way} `);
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
      expect(text).toContain(`Observe ${way}_mark at ${t}_wood_${host(p.country)} as sign against dc_easy when ${t}_hail(party)`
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
