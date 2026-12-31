import type { BundleRequest } from '../campaign/module-bundle';
import type { BundleSource } from '../campaign/bundle-source';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import { Content } from '../content';
import { Costs } from '../costs';
import { Countries } from './countries';
import { RegionStructures } from './region-structures';
import { CountryWritten } from './country-written';
import { RegionWriter, type Region } from './region-writer';
import { StoryPeople } from './story-people';
import { StrategicAtlas } from './strategic-atlas';
import { Turns } from './turns';
import { WorldAssembler } from './world-assembler';
import { WorldGrid } from './world-grid';

// The country beyond a border, drawn the first time a company goes there (see Frontier): a region of its own where
// it lies in the world, with its own scenarios (none placed anywhere already), and no company of its own. The
// names of the regions already drawn on either side are as they are, not as they would have been drawn; its works
// are named apart from the works already drawn (`taken`), and its people painted apart from the paintings the
// world's people hold (`held`). (first: the terrain of the world's first country, which with the seed decides where
// its authored countries lie: see Countries.plan. turns: drawn ahead while the player reads, a part at a time with
// the loop given its turns between them, OR-8500; what is drawn is the same.)
export class CountryBeyond {
  static async drawn(seed: string, base: BundleSource, at: { x: number; y: number; calendar?: Region['calendar'];
    exclude: string[]; named?: Region['beyond']; taken?: string[]; held?: string[]; first: string }, turns?: Turns):
    Promise<{ requests: BundleRequest[]; source: BundleSource; region: Region; names: string[] }> {
    const rid = WorldGrid.id(at.x, at.y);
    const drawing = WorldAssembler.drawing(seed, [at.x, at.y], undefined, { taken: at.taken, first: at.first });
    const region = turns ? await turns.through(drawing) : Costs.time('region', () => Turns.whole(drawing));
    region.beyond = { ...region.beyond, ...at.named }; region.calendar = at.calendar; region.held = at.held;
    region.further = Countries.further(region, seed, at.first);
    const lib = await WorldAssembler.library(base, 'data/scenarios/library.json');
    const own = await StrategicAtlas.own(base, region);
    const recurrent = [...await WorldAssembler.library(base, WorldAssembler.recurrent),
      ...(await RegionStructures.of(region, base, { seed, ...at })).filter(e => !at.exclude.includes(e.manifest.id))];
    const { context, placements } = WorldAssembler.settle(region, lib, { seed: WorldGrid.seed(seed, at.x, at.y), rid,
      rounds: [3, 2], exclude: at.exclude, heralds: own, standing: recurrent });
    const root = `world-${seed.replace(/[^A-Za-z0-9]/g, '').slice(0, 24) || 'world'}/${rid}`;
    const files: Record<string, string> = {};
    // Its own random identity, its cell: every drawn country's Kyr module is `Module region`, and a module is seeded
    // by its own id, so without one each drew its people's bodies alike (the architecture review's AX-02: 88 people
    // shared seeds between two countries). The first country, drawn above, keeps the seed it had.
    const modules: BundleRequest[] = [{ id: rid, bundle: base.resolve(`${root}/region/module.json`),
      imports: { party: `${RegionWriter.id}.party` }, randomIdentity: rid }];
    await turns?.take();
    WorldAssembler.spread(placements, { library: [...lib, ...own, ...recurrent], base, region, contacts: [], context,
      files, root, modules });
    await turns?.take();
    await CountryWritten.beyond(region, files, { root, placements, modules, vocabulary: Content.vocabulary() }, turns);
    await turns?.take();
    const names = StoryPeople.held(region, files, `${root}/region/`);
    await turns?.take();
    return { requests: modules, source: new OverlayBundleSource(base, files), region, names };
  }
}
