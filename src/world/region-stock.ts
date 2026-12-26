import { Draw } from './land/draw';
import { WrittenKyr } from './written-kyr';
import { RegionDwellers } from './region-dwellers';
import { DeepSounds } from './deep/deep-sounds';
import { ModuleSource, type PersonPart } from './kyr-values';
import { RegionEcology } from './region-ecology';
import { Challenge } from './challenge';
import { RegionWeather } from './region-weather';
import type { Region, Site } from './region-writer';
import { RegionKey } from './region-key';
import { Canon } from '../canon/canon';
import type { VocabularyContext } from 'kyr-lang';

// What a makers' work holds besides what its plan wrote: its rooms had been bare but for one keeper and two
// treasures, five to nine rooms with nothing in them (the owner, 31 October: interiors thin, secrets and treasure too
// few). Of the rooms no one lives in, past the way in, one is a den of the beasts of its country, and another
// holds what someone put by there later, found only by searching it. Drawn by the work, so the same world holds the
// same.
export class RegionStock {
  static work(region: Region, site: Site, at: { great: boolean; written: string[]; values: Record<string, string>;
    vocabulary: VocabularyContext }):
    string[] {
    const kyr = WrittenKyr.of(at.written, at.vocabulary), [den, cache] = this.rooms(region, site, { ...at, kyr });
    if (!den) { return []; }
    return [...this.den(region, site, { room: den, kyr }), ...cache ? this.cache(site, cache, at.values) : []];
  }
  // Who dens in a room of a work, beside whoever its plan keeps there: none in a great one, or where no beast would.
  static denned(region: Region, site: Site, at: { great: boolean; kyr: WrittenKyr }):
    { id: string; room: string } | undefined {
    const [room] = this.rooms(region, site, at);
    return room && RegionEcology.den(region, RegionEcology.habitat(region, site))
      ? { id: `${site.id}_denned`, room } : undefined;
  }
  // The room a beast dens in and the one something was put by in, drawn from those no one lives in but the first.
  private static rooms(region: Region, site: Site, { great, kyr }: { great: boolean; kyr: WrittenKyr }): string[] {
    const rooms = great ? [] : this.bare(kyr);
    return rooms.length < 2 ? [] : new Draw(`${RegionKey.of(region)}:${site.id}:stock`).shuffle(rooms.slice(1));
  }
  // The rooms no one lives in, in the order the plan wrote them (a room with a thing of its own in it is still one a
  // beast may den in, or something be put by in): read from the written Kyr parsed, its places and who is at or lairs
  // in each, not by matching its text (the owner, 2 November: structure read as structure).
  private static bare(kyr: WrittenKyr): string[] {
    const lived = kyr.lived();
    return kyr.rooms().filter(r => !lived.has(r));
  }
  private static den(region: Region, site: Site, at: { room: string; kyr: WrittenKyr }): string[] {
    const { room, kyr } = at, id = `${site.id}_denned`;
    const habitat = RegionEcology.habitat(region, site), found = RegionEcology.den(region, habitat);
    if (!found) { return []; }
    const beast = RegionEcology.varied(found, { habitat, climate: RegionWeather.climate(region) },
      new Draw(`${site.id}:denned`));
    const count = RegionStock.numbers(beast.count, Challenge.of(beast.species));
    // One is called as one ("the cave hound", not "the hounds" said of one: the candidate journey of 6 November).
    const label = count > 1 ? beast.label : beast.role.replace(/^(a|an) /, 'the ');
    return [...ModuleSource.person({ generator: 'region-stock', construct: 'Person' }, { id, name: label,
      at: room, block: true, parts: [['Role', `${beast.role}, denned in a room of ${site.name}`],
        ['Species', RegionStock.held(beast.species)], ['Numbers', count], ['Level', 1], ['Temperament', 'territorial'],
        ['Lair', room], ...(beast.variations ?? []).map(v => ['Variant', v] as PersonPart)] }),
    ...RegionDwellers.lines(kyr, { id, room, temperament: 'territorial', ...DeepSounds.of(beast.species) })];
  }
  // A first den's skeletal beasts (iscoed's bone-hound pairs) without the SRD skeleton's reduction 5/bludgeoning and
  // proof against cold, held until a blunt weapon is on offer in the first town (srd-proving-cases.md case 53): the
  // same kind under skeletal_held, its twin without them, named beside it (data/catalog/aliases.json: bone_hound_held).
  static held(species: string): string {
    if (!Canon.resolve('species', species).split('/').includes('skeletal')) { return species; }
    const twin = `${species}_held`;
    if (!Canon.isSpecies(twin)) { throw new Error(`${species} dens in a first room, and has no held twin ${twin}`); }
    return twin;
  }
  // How many den in a work's room: half a den's number, and never one alone where two are still within a first den's
  // danger (PL-07, the lead's decision of 13 November: a first-level warrior beat every denned single in a1 every
  // time, in two to four rounds and unhurt; placements.md). Company by number, never by the kind's numbers; one too
  // dangerous to have company (beyond the budget) stays alone, as the ecology sets it.
  static numbers(den: number, challenge: number): number {
    const half = Math.max(1, Math.ceil(den / 2));
    return half < 2 && 2 * challenge <= RegionEcology.budget ? 2 : half;
  }
  private static cache(site: Site, room: string, values: Record<string, string>): string[] {
    if (!values.cache) { return []; }
    const found = `${site.id}_cache_found`, provenance = { generator: 'region-stock', construct: 'cache' };
    return [...ModuleSource.discovery(provenance, { id: found, text: `Behind a loose stone low in the wall, someone long `
      + `after the makers put by ${values.cachename}, wrapped in rotten cloth.`, found: [{ place: room,
      text: 'A stone low in the wall is loose; behind it, wrapped in rotten cloth, something put by.' }] }),
    ModuleSource.item(provenance, { id: `${site.id}_cache`, name: values.cachename!, kind: values.cache,
      place: room, hidden: found })];
  }
}
