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
      // Told, the province's heard fact is known, and the aim is its way in; the first gives a map of the district,
      // which the way across the country needs (Earned).
      const way = Provinces.way(p.country), reached = `(been(party, ${room}) or been(party, ${way}))`;
      expect(text).toContain(`On discuss { Assert knows(actor, ${room}_beyond). Assert knows(actor, ${way}_known). `
        + `Assert ${id}_led(actor).${i ? '' : ' Give map to actor.'} }`);
      expect(text).toContain(`Objective ${id}_aim when ${id}_led(party) and not ${reached} toward ${way} `);
      // Its way within the town's own hex (OR-8125): a place of the town's wild, off one of its open places by a track
      // hidden until the lead tells of it.
      expect(text).toContain(`Place ${way} "the way to ${p.name}" is room within ${t}_wood outdoors.`);
      expect(text).toContain(`Passage ${way}_track "the ${Provinces.country(p.country).side} track toward ${p.name}" is path `
        + `between ${t}_wood_${RegionGates.host(Provinces.country(p.country))} and ${way} taking 30 minutes hidden until ${way}_known.`);
    }
    // Nowhere else, and nothing of it before the first return: every lead line reads the meeting or what it set.
    expect(text.match(/_lead_sign at /g)?.length).toBe(led.length);
    // Each aim says where its way lies: the track from the place it leaves, naming no place but its province (OR-9540).
    const aims = AdventureCensus.aims(text);
    expect([aims.all, aims.astray]).toEqual([led.length, []]);
    expect(aims.astray.length).toBeLessThanOrEqual(ledger['adventure-census.s0.astray']!.value);
    // And each found without its lead (OR-9520): a sign at that place, noticed against a difficulty, only for the
    // way the town leads to now and until reached or asked (as its sign on the green), so one in the hex at a time.
    const signs = led.filter((p, i) => {
      const way = Provinces.way(p.country), host = `${t}_wood_${RegionGates.host(Provinces.country(p.country))}`;
      const before = led[i - 1] && ` and (been(party, ${Provinces.room(led[i - 1]!.country)}) or been(party, ${Provinces.way(led[i - 1]!.country)}))`;
      return text.includes(`Observe ${way}_spoor at ${host} as sign against dc_easy when ${t}_hail(party)${before ?? ''} `
        + `and not (been(party, ${Provinces.room(p.country)}) or been(party, ${way})) and not ${Provinces.room(p.country)}_lead_led(party) "A track goes `);
    });
    expect(signs.length).toBe(led.length);
    expect(signs.length).toBeGreaterThanOrEqual(ledger['adventure-census.s0.signed']!.value);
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
