import type { LandChart } from 'kyr-lang';
import type { BundleManifest, BundleRequest } from './module-bundle';
import type { ModuleDraft } from './module-namespace';
import { ModuleCanon } from './module-canon';
import { StagedSituations, type Staged } from './staged-situations';

// A module's draft finished as its request and manifest ask, once it is compiled and named: its chart's ids its own,
// set within the country it is a province of, the experience its goal is worth, a chapter of the book where it is
// installed into a world under way, and the situations it stages (StagedSituations) to be installed after it.
export class ModuleDrafts {
  // In the studio (OR-8136) an installation keeps the files it was read from, for a row's or a line's source: the
  // authored files a generator wrote it from (its manifest's `from`), else its own. Nowhere else, so that what a game
  // keeps and what its digests read is the same with the studio as without it.
  static studio = false;
  static finish(draft: ModuleDraft, at: { request: BundleRequest; manifest: BundleManifest; staged: Staged[];
    own?: readonly { path: string }[] }): ModuleDraft {
    const { request, manifest, staged } = at;
    if (ModuleDrafts.studio) {
      const sources = manifest.from ?? at.own?.map(f => f.path) ?? [];
      if (sources.length) { draft.sources = sources; }
    }
    if (manifest.chart) { draft.instance.module.charts = { [`${request.id}__region`]: this.chart(manifest.chart, request.id) }; }
    if (request.within) { ModuleDrafts.nest(draft, request.within); }
    if (manifest.experience) { draft.experience = manifest.experience; }
    if (request.chapter) { draft.chapter = true; }
    if (request.stagedBy) { draft.stagedBy = request.stagedBy; }
    if (staged.length) { draft.staged = StagedSituations.requests(staged, request); }
    return draft;
  }
  // A chart's places, roads and parts named as the installed module names them.
  private static chart(chart: LandChart, id: string): LandChart {
    return { ...chart, roads: this.scoped(chart.roads, id), parts: this.scoped(chart.parts, id),
      places: this.scoped(chart.places, id), ...chart.glosses ? { glosses: this.scoped(chart.glosses, id) } : {},
      ...chart.kinds ? { kinds: this.scoped(chart.kinds, id) } : {},
      ...chart.rooms ? { rooms: this.scoped(chart.rooms, id) } : {} };
  }
  // A chart's own ids, scoped to its module; one of another module's already (a province's region, drawn on the land
  // of the country it is a part of) is kept as it is.
  private static scoped<T>(o: Record<string, T>, id: string): Record<string, T> {
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k.includes('__') ? k : `${id}__${k}`, v]));
  }
  // Sets a province's own country inside a host place: the region its manifest exports as its region, or, if it
  // names none, each region it sets in Imbar or in no plane. Never a region elsewhere (Parliament's Commonplace, which
  // every city that writes has), nor one in another plane (its Cthelll, in Cthelll), nor, where it names its own
  // country, any other (Thrume's Between, under every sleeping thing): those are where they are, whatever country the
  // province is part of.
  static nest(draft: ModuleDraft, host: string) {
    const own = draft.exports.region;
    for (const e of draft.instance.module.entities) {
      const material = e.space?.kind === 'region' && e.space.shelter !== 'elsewhere'
        && (!e.space.parent || e.space.parent === ModuleCanon.imbar);
      if (material && (!own || e.id === own)) { e.space = { ...e.space!, parent: host }; }
    }
  }
}
