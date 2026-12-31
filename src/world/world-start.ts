import type { BundleSource } from '../campaign/bundle-source';
import type { BundleRequest } from '../campaign/module-bundle';
import type { CreatureGenerationContext } from '../content';
import type { Contact, Region } from './region-writer';
import type { Placement } from './world-assembler';
import type { FirstTurn } from '../first-turn';
import { Origins } from './origins';
import { StockOpenings } from './stock-openings';
import { Career } from './career';
import { FirstAims } from './first-aims';
import { RegionRecruits, type Looking } from './region-recruits';
import { TownHires } from './town-hires';
import { OldTies } from './old-ties';
import { Standings } from './standings';
import { ReferenceSettlement } from './reference-settlement';
import { OpeningHeld } from './opening-held';

type Begun = NonNullable<ReturnType<typeof Origins.write>>;
// Where the life begins: its origin's, or an opening's alone (no origin's module to install).
type Told = Omit<Begun, 'request'> & { request?: Begun['request'] };
interface At { seed: string; region: Region; placements: Placement[]; party: CreatureGenerationContext[];
  contacts: Contact[]; root: string; files: Record<string, string>; modules: BundleRequest[] }

// Where one life begins in a drawn world, as the assembler installs it (WorldAssembler.built): its origin's module; a
// stock opening chosen at creation, begun in ahead of it (StockOpenings: none, unless chosen); the Rì's commission on
// the notice of the town the life begins in (Career); the First Aims, an undertaking it may take up (FirstAims,
// OR-443); and, for one who comes alone, who at the first inn would come along (RegionRecruits.arrival, PT-11).
export class WorldStart {
  // A company for tests and tools that supply none, never a player's life.
  static readonly fixture: CreatureGenerationContext[] = [
    { name: 'Elen', raceId: 'elf', classId: 'ranger', backgroundId: 'hunter' },
    { name: 'Bran', raceId: 'human', classId: 'warrior', backgroundId: 'locksmith', traits: ['toughness'] },
    { name: 'Dori', raceId: 'dwarf', classId: 'cleric', backgroundId: 'medic', traits: ['vitalist'],
      spells: ['cure', 'bless', 'anoint', 'owls_wisdom', 'cure_moderate', 'cure_serious'] }];
  static async begun(base: BundleSource, origin: Parameters<typeof Origins.write>[0] | undefined,
    first: { opening?: string | undefined; turn?: FirstTurn | undefined }, at: At): Promise<Told | undefined> {
    const { opening, turn } = first, stock = opening ? await StockOpenings.load(base, opening) : undefined;
    // An opening that takes the company's gear: each begins with nothing in hand, and what they carried is the
    // opening's, kept in the thing it names (OpeningHeld).
    const box = stock?.manifest.holds, held = box ? at.party.flatMap(m => OpeningHeld.gear(m)) : [];
    if (box) { at.party.splice(0, at.party.length, ...at.party.map(m => OpeningHeld.taken(m))); }
    const written = origin && Origins.write(origin, { region: at.region, placements: at.placements,
      protagonist: at.party[0]!.name ?? 'you', root: at.root, files: at.files, life: at.party[0],
      ...stock ? { opening: stock } : {}, ...turn ? { turn } : {} });
    // An opening asked without an origin is still begun in (a begin of the opening alone had landed the life on the
    // town's landing): its way out leads to the reference town's green, the start a life without an origin has.
    const opened = stock && StockOpenings.write(stock, { region: at.region, start: written ? written.start
      : { place: `${(ReferenceSettlement.of(at.region) ?? at.region.settlements[0]!).id}_green` },
      root: at.root, files: at.files, placements: at.placements, held: box ? OpeningHeld.lines(held, box) : [],
      lying: OpeningHeld.lying(held.length, box ?? ''), ...origin ? { origin: origin.manifest.id } : {} });
    const told: Told | undefined = opened ? { ...written ?? { coin: 12 }, start: opened.start } : written;
    const career = Career.first(at.seed, at.region, { root: at.root, files: at.files, start: told?.start });
    const home = FirstAims.home(at.region, told?.start), aims = told && FirstAims.write(at.region, home,
      { root: at.root, files: at.files, career: career.length > 0 });
    // The standing the life begins in, for one protagonist (Standings): its station, its work and its clocks.
    const standing = told && at.party.length === 1 ? Standings.modules(at.region, home, { base, member: at.party[0] })
      : [];
    at.modules.push(...opened ? [opened.request] : [], ...told?.request ? [told.request] : [], ...career,
      ...aims ? [aims] : [], ...standing, ...told && at.party.length === 1 ? OldTies.modules(at.region, home,
        { member: at.party[0], root: at.root, files: at.files, seed: at.seed }) : []);
    if (!written || at.party.length === 1) { this.arrival(at.region, { size: at.party.length, contacts: at.contacts,
      start: told?.start.place, calling: at.party[0]?.classId,
      another: home && at.party.length === 1 ? TownHires.other(at.region, home, told?.start.place) : undefined }, at); }
    return told;
  }
  // The protagonist as their standing outfits them, and the coin the company sets out with (Standings).
  static kit(member: CreatureGenerationContext): CreatureGenerationContext { return Standings.kit(member); }
  static started(told: Told | undefined, member: CreatureGenerationContext | undefined) {
    return Standings.started(told, member);
  }
  // Why the company came, written as a module of its own (see RegionRecruits.arrival).
  private static arrival(region: Region,
    company: { size: number; contacts: Contact[]; start?: string; another?: Looking | undefined;
      calling?: string | undefined },
    at: { files: Record<string, string>; root: string; modules: BundleRequest[] }) {
    const arrival = RegionRecruits.arrival(region, company);
    if (!arrival) { return; }
    at.files[`${at.root}/arrival/module.json`] = JSON.stringify(arrival.manifest);
    at.files[`${at.root}/arrival/arrival.kyr`] = arrival.source;
    if (arrival.ir) { at.files[`${at.root}/arrival/arrival.kyr.ir.json`] = arrival.ir; }
    at.modules.push({ id: 'arrival', bundle: `${at.root}/arrival/module.json`, imports: arrival.imports });
  }
}
