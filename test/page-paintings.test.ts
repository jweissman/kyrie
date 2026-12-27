import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { ScreenModel } from '../src/ui/screen-model';
import { Portraits } from '../src/ui/portraits';
import { Frontier } from '../src/world/frontier';
import { Canon } from '../src/canon/canon';
import { Joiners } from '../src/paintings/joiners';
import { Likeness } from '../src/paintings/likeness';
import { CompanyPortraits } from '../src/paintings/company-portraits';
import { RegionIds } from '../src/region-ids';
import { GeneratedWorld } from './support/generated';

// Whom each painting a world's people are met in is of: every one person of a people the paintings are of, but the
// company itself.
class Census {
  static take(s: PlaySession): Map<string, string[]> {
    const c = s.campaign, read = c.readout, held = new Map<string, string[]>();
    for (const [id, members] of Object.entries(read.inhabitants)) {
      const member = members.length === 1 ? read.creatures.find(x => x.id === members[0]) : undefined;
      if (!member || Canon.ancestries[member.raceId]?.playable !== true || id === c.playerActor) { continue; }
      const src = Portraits.of(c, id)?.src;
      if (src) { held.set(src, [...held.get(src) ?? [], id]); }
    }
    return held;
  }
  // The country someone begins in: the region of where they first stand, or a country of their own where they begin
  // nowhere (see Sittings.countries).
  static country(s: PlaySession, id: string): string {
    const m = s.campaign.module, parent = new Map(m.entities.map(e => [e.id, e.space?.parent]));
    const kind = new Map(m.entities.map(e => [e.id, e.space?.kind]));
    const start = m.initial.find(c => c.kind === 'assert' && c.call.name === 'at' && c.call.args[0] === id);
    let place = start?.kind === 'assert' ? start.call.args[1]! : '';
    for (let up = parent.get(place); up && kind.get(place) !== 'region'; up = parent.get(place)) { place = up; }
    return place || `@${id}`;
  }
  static twice(held: Map<string, string[]>): [string, string[]][] {
    return [...held].filter(([, ids]) => ids.length > 1);
  }
  static async generated(seed: string, origin = 'kin', library?: string) {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin, ...library ? { library } : {} });
    return PlaySession.start(w.path, seed, w.source);
  }
}

// No two people on one page are shown in the same painting: a fresh play at a tablet's size met a carpenter and a
// child's elder sister in one painting on one quay, and a farmer and the child's mother in another (play 5). The
// folk of a country are each given their own; anyone else (a story's people, cast in a town) is given one no one on
// the page has.
describe('the people on a page', () => {
  it('are each in a painting of their own', async () => {
    for (const seed of ['kite', 'wren']) {
      const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'wanderer',
        party: [{ name: 'Aud', raceId: 'human', classId: 'ranger' }] });
      const s = await PlaySession.start(w.path, seed, w.source), c = s.campaign;
      const rooms = c.module.entities.filter(e => /^region__s\d+_/.test(e.id) && e.type === 'place');
      for (const room of rooms) {
        GeneratedWorld.put(s, room.id.replace(/^region__/, ''));
        // People, that is: an animal is painted as its kind, and two dogs are both dogs (the menagerie, 6 November).
        const shown = ScreenModel.build(c).people.flatMap(p => p.kind === 'person' && p.portrait ? [p.portrait.src] : []);
        expect([room.id, shown.length - new Set(shown).size]).toEqual([room.id, 0]);
      }
      // Nor any two of one country, of whatever stories: three people of three had been one detective in kite
      // (OR-11098).
      expect([seed, Census.twice(Census.take(s)).filter(([, ids]) =>
        new Set(ids.map(id => Census.country(s, id))).size < ids.length)]).toEqual([seed, []]);
    }
  }, 180000);
  // Nor are two people of one country, whichever village each is met in: a widow in black and a sick child's mother
  // had been one smiling woman gutting a fish (the cold evaluation's M17-65). Each home had been painted apart: cov11
  // hung the child's mother in a merchant's painting two towns off, the drover's wife in a chandler's and the drover's
  // son in another town's shepherd's; Carth's Joby and Cuthbert, Low Water's Dov and Basset and Wrayford's Jennet
  // and Honoria were one painting each.
  it('are each in a painting no one else of their country is in', async () => {
    // Both women's stories drawn, from a library that holds them (OR-10361: cov11's own rank draws no fever now).
    const cov11 = await Census.generated('cov11', 'kin', 'test/fixtures/fever-and-drover/library.json');
    const held = Census.take(cov11);
    // Nor in one an adventure's person is in, in their own country within this one, where any else fits them; each of
    // whom is in the world from its start (AdventureHeads, OR-9541), more than the paintings there are for all.
    const has = Set.prototype.has.bind(new Set(cov11.campaign.module.entities.map(e => e.id)));
    const own = new Map([...held].map(([src, ids]) => [src, ids.filter(id => !RegionIds.province(id, has))]));
    // One who begins nowhere is a country of their own (Sittings.countries), and may be: the sergeant who comes to the
    // walk's gathering and the robbers' captain at the barrow's back-stone, whom the captain's own painting passed by
    // (OR-11176: it is one captain's in a world, by a hash of where they live).
    const country = (id: string) => Census.country(cov11, id);
    expect(Census.twice(own).filter(([, ids]) => !ids.some(id => country(id).startsWith('@')))).toEqual([]);
    expect([...own.values()].flat().length).toBeGreaterThan(45);
    expect(Census.twice(held).filter(([, ids]) => new Set(ids.map(country)).size < ids.length)).toEqual([]);
    // The child's mother and the drover's wife are still painted, as women of their years: by the old masters, or
    // (one not of the folk they painted) in a portrait of her own people (CompanyPortraits, none of them a girl).
    for (const id of ['fever__mother', 'drover__wife']) {
      const painting = /([\w-]+)\.webp$/.exec(Portraits.of(cov11.campaign, id)?.src ?? '')?.[1] ?? '';
      const own = CompanyPortraits.all.find(p => p.id === painting)?.presentation;
      expect([id, Likeness.sitter(painting)?.sex ?? own, Likeness.sitter(painting)?.age === 'young']).toEqual([id, 'woman', false]);
    }
    for (const book of ['a-winter-in-carth', 'low-water', 'the-third-night']) {
      const s = await PlaySession.start(`data/campaigns/${book}.campaign.json`, 'census', NodeBundleSource.shared);
      expect([book, Census.twice(Census.take(s))]).toEqual([book, []]);
    }
  }, 120000);
  // A country drawn beyond the march is painted apart from the one the company comes from, and takes from no one
  // there the painting they were met in: a1 and the country west of it had hung seven paintings in common. Its own
  // people (`xm1y0__`) avoid every painting the world holds; a story's person there may take one held a country away
  // only where nothing else of their kind is left (with the circus's forty people in a1, the fever's mother west of
  // it is in a resident's painting), and never one held in their own country (M17-65's remains).
  it('are painted apart across the march, and keep their faces when the country beyond is drawn', async () => {
    const s = await Census.generated('a1', 'wanderer'), before = Census.take(s);
    GeneratedWorld.put(s, 'edge_west');
    expect((await new Frontier('a1', NodeBundleSource.shared).expand(s.campaign))?.rid).toBe('xm1y0');
    const after = Census.take(s), beyond = [...after.values()].flat().filter(id => id.startsWith('xm1y0__'));
    expect(beyond.length).toBeGreaterThan(20);
    // Each by the country they begin in, as the census reads it: the outermost place they start at (the circus's
    // cook, Aggie Nunn, begins aboard the Sundial, a place of its own, and may share a painting a country away).
    const country = (id: string) => Census.country(s, id);
    const shared = Census.twice(after);
    // But for one who could come along (DR-487): they must be a sitter's, and with every one held, are drawn as one of
    // the townsfolk's at home, never as another who could come (Sittings.joiner).
    const joining = Joiners.of(s.campaign);
    expect(shared.filter(([, ids]) => ids.some(id => id.startsWith('xm1y0__') && !joining.has(id)))).toEqual([]);
    expect(shared.filter(([, ids]) => ids.filter(id => joining.has(id)).length > 1)).toEqual([]);
    expect(shared.filter(([, ids]) => new Set(ids.map(country)).size < ids.length)).toEqual([]);
    expect([...before].filter(([src, ids]) => after.get(src)?.[0] !== ids[0])).toEqual([]);
  }, 120000);
});
