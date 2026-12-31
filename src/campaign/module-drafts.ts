import type { BuildingRecord, LandChart } from 'kyr-lang';
import type { BundleManifest, BundleRequest } from './module-bundle';
import type { ModuleDraft } from './module-namespace';
import { ModuleCanon } from './module-canon';
import { StagedSituations, type Staged } from './staged-situations';

// A module's draft finished as its request and manifest ask, once it is compiled and named: its chart's ids its own,
// set within the country it is a province of, the experience its goal is worth, a chapter of the book where it is
// installed into a world under way, and the situations it stages (StagedSituations) to be installed after it.
export class ModuleDrafts {
  static finish(draft: ModuleDraft, at: { request: BundleRequest; manifest: BundleManifest; staged: Staged[];
    laid?: BuildingRecord }): ModuleDraft {
    const { request, manifest, staged, laid } = at;
    const by = request.whole ? { ...request, id: draft.id } : request;
    if (manifest.chart) { draft.instance.module.charts = { [`${by.id}__region`]: this.chart(manifest.chart, by.id) }; }
    if (laid) { draft.instance.module.laid = { [draft.id]: laid }; }
    if (request.within) { ModuleDrafts.nest(draft, request.within); }
    if (manifest.experience) { draft.experience = manifest.experience; }
    if (request.anchor) { draft.anchor = request.anchor; }
    if (request.chapter) { draft.chapter = true; }
    if (request.head) { this.still(draft); }
    if (request.stagedBy) { draft.stagedBy = request.stagedBy; }
    // Staged by the installation it joins: a whole's, by its head's (ModuleExtension), as the whole installed alone.
    if (staged.length) { draft.staged = StagedSituations.requests(staged, by); }
    return draft;
  }
  // A head declares, and does nothing (AdventureHeads): what its declarations made of themselves that would (a way's
  // hours, opened and shut by rules each hour of the world's, and what is told where it is shut) is its whole's, which
  // brings it. No one is where it would be seen before the whole is come to.
  private static still(draft: ModuleDraft): void {
    const module = draft.instance.module;
    draft.head = true;
    Object.assign(module, { rules: [], actions: [], observations: [], objectives: [], pursuits: [],
      initial: module.initial.filter(c => !this.walked.has(c.call.name)) });
    draft.instance.campaign!.schemas = module.actions;
  }
  // What a journey reads of a way, made of what declares it: the whole's to bring, so that a road no one has been told
  // of is not gone through at every page as one the company might take. Where the ways lead (connects) is the head's.
  private static readonly walked = new Set(['passageKind', 'travelTime', 'travelMinutes', 'settled', 'indoors', 'roadway']);
  // A chart's places, roads and parts named as the installed module names them.
  private static chart(chart: LandChart, id: string): LandChart {
    return { ...chart, roads: this.scoped(chart.roads, id), parts: this.scoped(chart.parts, id),
      places: this.scoped(chart.places, id), ...chart.glosses ? { glosses: this.scoped(chart.glosses, id) } : {},
      ...chart.kinds ? { kinds: this.scoped(chart.kinds, id) } : {},
      ...chart.signs ? { signs: this.scoped(chart.signs, id) } : {},
      ...chart.forms ? { forms: this.scoped(chart.forms, id) } : {},
      ...chart.rooms ? { rooms: this.scoped(chart.rooms, id) } : {},
      ...chart.grounds ? { grounds: this.scoped(Object.fromEntries(Object.entries(chart.grounds)
        .map(([site, ground]) => [site, this.name(ground, id)])), id) } : {} };
  }
  // A chart's own ids, scoped to its module; one of another module's already (a province's region, drawn on the land
  // of the country it is a part of) is kept as it is.
  private static scoped<T>(o: Record<string, T>, id: string): Record<string, T> {
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [this.name(k, id), v]));
  }
  private static name(k: string, id: string): string { return k.includes('__') ? k : `${id}__${k}`; }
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
