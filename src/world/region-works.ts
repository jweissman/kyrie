import cistern from '../../data/generation/works/cistern.kyrt' with { type: 'text' };
import galleries from '../../data/generation/works/galleries.kyrt' with { type: 'text' };
import watchtower from '../../data/generation/works/watchtower.kyrt' with { type: 'text' };
import barrow from '../../data/generation/works/barrow.kyrt' with { type: 'text' };
import singing from '../../data/generation/works/singing_hall.kyrt' with { type: 'text' };
import keep from '../../data/generation/works/keep.kyrt' with { type: 'text' };
import abbey from '../../data/generation/works/abbey.kyrt' with { type: 'text' };
import tollhouse from '../../data/generation/works/tollhouse.kyrt' with { type: 'text' };
import roadstation from '../../data/generation/works/roadstation.kyrt' with { type: 'text' };
import greatBarrow from '../../data/generation/works/great_barrow.kyrt' with { type: 'text' };
import greatCistern from '../../data/generation/works/great_cistern.kyrt' with { type: 'text' };
import greatGalleries from '../../data/generation/works/great_galleries.kyrt' with { type: 'text' };
import greatHall from '../../data/generation/works/great_singing_hall.kyrt' with { type: 'text' };
import greatTower from '../../data/generation/works/great_watchtower.kyrt' with { type: 'text' };
import { Histories, type History, type Work } from './history/histories';
import { DeepPurposes } from './deep/deep-purposes';
import { DeepSites } from './deep/deep-sites';
import { WorkPlans } from './history/work-plans';
import { RegionGeography } from './region-geography';
import { RegionSites } from './region-sites';
import { SettlementWriter } from './settlement-writer';
import { RegionRenewal } from './region-renewal';
import { RegionStock } from './region-stock';
import { RegionDwellers } from './region-dwellers';
import { WrittenKyr } from './written-kyr';
import { RegionMarvels } from './region-marvels';
import { RegionHomecoming } from './region-homecoming';
import { RegionRiddles } from './region-riddles';
import { Draw } from './land/draw';
import { Foundings } from './founding';
import { Canon } from '../canon/canon';
import { ItemNames, type VocabularyContext } from 'kyr-lang';
import { ModuleSource, ModuleWriter, type Observation, type Predicate } from './kyr-values';
import type { Region, Settlement, Site } from './region-writer';
import { RegionKey } from './region-key';
import { ReferenceSettlement } from './reference-settlement';
import { Village } from './village';

// The makers' works in a generated region, as Kyr, from their plans (data/generation/works). Every work has its
// outside: how it looks and the name cut over it. One a scenario has not taken is written whole: its rooms and ways,
// what its makers built into it, what the kingdom after them made of it and what lives there now, each drawn for
// it; one a scenario has taken is the scenario's to fill. The region's history is a set of facts the works teach to
// whoever can read them.
export class RegionWorks {
  static readonly texts = [cistern, galleries, watchtower, barrow, singing, keep, abbey, tollhouse, roadstation,
    greatBarrow, greatCistern, greatGalleries, greatHall, greatTower];
  static {
    for (const text of this.texts) { Histories.register(text); }
    for (const purpose of Object.values(DeepPurposes.all)) { Histories.add(DeepPurposes.plan(purpose)); }
  }
  // The history's facts, then each work, a work at a time (Turns: CountryLines).
  static *written(region: Region, taken: Record<string, string>, vocabulary: VocabularyContext):
    Generator<string[], void> {
    if (!region.history) { return; }
    yield this.facts(region);
    for (const site of region.sites.filter(s => s.work)) { yield* this.work(region, site, taken, vocabulary); }
  }
  private static *work(region: Region, site: Site, taken: Record<string, string>, vocabulary: VocabularyContext):
    Generator<string[], void> {
    const work = region.history!.works.find(w => w.id === site.id)!, plan = Histories.plan(work.plan);
    const values = this.values(region, site, work), purpose = plan.deep && DeepPurposes.of(work.art);
    if (purpose) {
      if (!taken[site.id]) { yield* DeepSites.written(region, site, { purpose, values }); }
      return;
    }
    const sections = WorkPlans.choose(plan, `${RegionKey.of(region)}:${work.id}:${work.plan}`, values)
      .filter(s => s.group === 'outside' || !taken[site.id]);
    const written = sections.flatMap(s => WorkPlans.declared(s.lines, values, work.plan));
    yield written;
    if (taken[site.id]) { return; }
    yield [
      ...RegionDwellers.written(WrittenKyr.of(written, vocabulary)),
      ...RegionRenewal.work(region, site, { plan, written, values, vocabulary }),
      ...RegionStock.work(region, site, { great: !!plan.great, written, values, vocabulary }),
      ...RegionMarvels.work(region, site, { plan: work.plan, written, vocabulary }),
      ...RegionRiddles.work(region, site, written, vocabulary),
      ...RegionHomecoming.work(region, site, { plan, written, values, taken, vocabulary })];
  }
  // What a work's plan is given to say: the work's ids and names, its makers, and the kingdom after them.
  private static values(region: Region, site: Site, work: Work): Record<string, string> {
    const history = region.history!, makers = history.makers.find(m => m.art === work.art) ?? history.makers[0]!;
    // What reading a work teaches: its own makers' story; the later kingdom's works keep the first makers'.
    const facts = { makersfact: `history_${makers.art}`, fatefact: `history_${makers.art}_fate`,
      // Which of its art's two ends its makers came to (fatea, fateb), for the sections that show it.
      [`fate${'ab'[Math.max(0, Histories.arts[makers.art]?.fates.indexOf(makers.fate) ?? 0)]}`]: 'yes' };
    const zone = site.zone, twin = region.sites.find(s => s !== site && s.work?.plan === work.plan);
    return { w: site.id, name: site.name, old: work.old.name, oldup: work.old.name.toUpperCase(), gloss: work.old.gloss,
      land: zone ?? `${site.id}_land`,
      epithet: makers.epithet, craft: makers.craft, belief: makers.belief, fate: makers.fate,
      successors: history.successors.name, deity: region.deity, bound: this.bound(region, site),
      ...facts, ...this.kingdom(history), ...this.treasure(work), ...this.tellers(region, site),
      ...this.sight(region, site), ...this.shape(region, site), ...this.sign(region, site, work),
      ...twin ? this.twin(region, site, twin) : {} };
  }
  // Of the works of one plan in a country no two are laid out alike (shape0, shape1 or shape2 is set).
  private static shape(region: Region, site: Site): Record<string, string> {
    return { [`shape${RegionSites.shape(region, site)}`]: 'yes' };
  }
  // A lesser work of the art of the country's greatest work shows the way to it, in its makers' own way (a still
  // pool, a star in a bronze ring, a flute that is answered): greatart is set, with where the great work lies.
  private static sign(region: Region, site: Site, work: Work): Record<string, string> {
    const great = region.sites.find(s => s.work?.great);
    const seat = great && RegionGeography.seats(region).find(x => x.site === great);
    if (!great || !seat || site.work?.great || great.work!.art !== work.art) { return {}; }
    return { greatart: 'yes', greatfound: `${great.id}_found`, greatwhere: RegionSites.where(seat, region),
      greatwork: great.name, greatseen: RegionSites.look(great, region) };
  }
  // The kingdom after the makers, as its own works tell it: its name, what it was, and how it fell (fallplague,
  // fallwinter, fallheirs or fallraiders is set, for the sections that show it).
  private static kingdom(history: History): Record<string, string> {
    const s = history.successors;
    return { kingdom: s.name, kingdomup: s.name.toUpperCase(), were: s.were, fall: s.fall, [`fall${s.fallen}`]: 'yes',
      kingdomkind: s.kind, fallen: s.fallen };
  }
  // The nearest other site, as it looks from a height before its name is known, and which way it lies.
  private static sight(region: Region, site: Site): Record<string, string> {
    const seats = RegionGeography.seats(region), from = RegionGeography.spot(region, site.cell!);
    const near = seats.filter(s => s.site !== site && s.site.cell !== undefined
      && (site.work?.imperial || !s.site.work?.imperial)).map(s => ({ s,
      d: Math.hypot(...RegionGeography.spot(region, s.site.cell!).map((v, i) => v - from[i]!)) }))
      .sort((a, b) => a.d - b.d)[0]?.s;
    return near ? { sight: near.site.id, sightseen: RegionSites.seenAs(near, region),
      sightside: RegionGeography.compass(from, RegionGeography.spot(region, near.site.cell!)) } : {};
  }
  // Who tells of a work: the people of the settlement nearest it (its innkeeper, priest and merchant), and the
  // traveller of its neighbour along the road; and where it is, as they say it.
  private static tellers(region: Region, site: Site): Record<string, string> {
    const [town, next] = this.towns(region, site);
    return { town: town.id, townname: town.name, keeper: `${town.id}_innkeeper`, priest: `${town.id}_priest`,
      keeperat: SettlementWriter.standing(region, town, 'innkeeper'),
      holy: Foundings.holyPlace(region, town),
      merchant: `${town.id}_merchant`, teller: `${next.id}_traveller`, nextname: next.name,
      where: RegionSites.where(RegionGeography.seats(region).find(s => s.site === site)!, region) };
  }
  // The settlements whose people tell of a work: the nearest, and its neighbour along the road (or the nearest again).
  // The village a life begins in tells of its own woods and what lies under them; what stands farther off is told of
  // in the country's town (DR-510: whoever sat at the healer's fire had been asked of three towers at once).
  static towns(region: Region, site: Site): [Settlement, Settlement] {
    const town = RegionGeography.near(region, site), away = Village.town(region);
    const road = RegionGeography.roads(region).find(r => r.from.id === town.id || r.to.id === town.id);
    const next = road ? (road.from.id === town.id ? road.to : road.from) : town;
    return [town, next].map(s => away && ReferenceSettlement.is(region, s) ? away : s) as [Settlement, Settlement];
  }
  // The treasure a work holds, from its makers' (Orsino's junk and gems): a common thing and a rich one, by kind and
  // by name, drawn for the work.
  private static treasure(work: Work): Record<string, string> {
    const lists = Histories.arts[work.art]?.treasure ?? Histories.kinds.find(k => k.id === work.art)?.treasure
      ?? { common: ['simple_ring'], rich: ['moonstone'] };
    const draw = new Draw(`${work.id}:${work.old.name}:treasure`);
    const common = draw.pick(lists.common), rich = draw.pick(lists.rich), great = lists.great?.[0] ?? rich;
    // A cache someone put by in it later, found by searching (see RegionStock): another of the common things.
    const cache = draw.pick(lists.common.length > 1 ? lists.common.filter(c => c !== common) : lists.common);
    return { common, commonname: this.called(common), rich, richname: this.called(rich), great,
      cache, cachename: this.called(cache),
      greatname: this.called(great),
      premium: String(2 * this.worth(common)), richpremium: String(Math.round(1.5 * this.worth(rich))),
      richworth: String(this.worth(rich)) };
  }
  private static worth(id: string): number { return Canon.item(id)?.value ?? 10;
  }
  private static called(id: string): string {
    return ItemNames.called(Canon.item(id)?.name ?? id.replace(/_/g, ' '));
  }
  // Which way the old bound runs past a work near the region's edge: along that edge.
  private static bound(region: Region, site: Site): string {
    const land = RegionGeography.atlas(region).land, [x, y] = RegionGeography.spot(region, site.cell!);
    const sides = [y, land.height - 1 - y, x, land.width - 1 - x], nearest = sides.indexOf(Math.min(...sides));
    return nearest < 2 ? 'east and west, along the edge of the land' : 'north and south, along the edge of the land';
  }
  // Another work of the same plan, as one can be seen from the other: its id and name, and which way it lies.
  private static twin(region: Region, site: Site, twin: Site): Record<string, string> {
    const side = RegionGeography.compass(RegionGeography.spot(region, site.cell!),
      RegionGeography.spot(region, twin.cell!));
    return { twin: twin.id, twinname: twin.name, twinside: side };
  }
  // The region's history as facts: who each people of makers were and what they held, how each ended, and who came
  // after them. Knowing the whole story of the first makers shows where the greatest of their works here lies.
  // The fact of the country's history a scenario names: who its first makers were, how they ended, who came after.
  static history(part: string | undefined, region?: Region): string {
    const art = region?.history?.makers[0]?.art;
    if (!art) { throw new Error('A scenario that names the country\'s history needs a country that has one'); }
    const fact = { makers: `history_${art}`, fate: `history_${art}_fate`, successors: 'history_successors' }[part ?? ''];
    if (!fact) { throw new Error(`No history called ${part}`); }
    return fact;
  }
  private static facts(region: Region): string[] {
    const history = region.history!, first = history.makers[0]!, s = history.successors;
    const lines = [...RegionRenewal.lines()];
    // Each the field its line makes (OR-8067).
    lines.push(...history.makers.flatMap((m, i) => [this.told(`history_${m.art}`, i ? `${m.epithet.replace(/^t/, 'T')} made things in this country too, before the folk. ${m.craft} ${m.belief}`
      : `Before the folk came, ${m.epithet} held this country. ${m.craft} ${m.belief}`),
    this.told(`history_${m.art}_fate`, `How ${m.epithet} ended: ${m.fate}`)]));
    // The kingdom came after all of them: cut in the Barrow-Kin's barrow, it did not follow the Water-Wardens alone.
    const before = history.makers.map(m => m.epithet).join(' and ');
    lines.push(this.told('history_successors', `After ${before} came the kingdom of ${s.name}, where the power lay with ${s.were}. It fell to ${s.fall}.`));
    const great = region.sites.find(x => x.work?.great);
    const seat = great && RegionGeography.seats(region).find(x => x.site === great);
    if (great && seat) { lines.push(this.revealed(great.id, first, RegionSites.where(seat, region))); }
    return lines;
  }
  private static readonly chronicle = { generator: 'region-works', construct: 'history' };
  private static told(id: string, text: string): string {
    return ModuleSource.discovery(this.chronicle, { id, text })[0]!;
  }
  private static knows(fact: string): Predicate { return ModuleWriter.call('knows', 'party', fact); }
  // Put together, what the company has of the first makers points to where they went at the end (an Observe near the
  // company, as a value).
  private static revealed(great: string, first: { art: string; epithet: string }, where: string): string {
    const text = `Put together, what you have of ${first.epithet}, who they were and how they ended, points somewhere no single stone names: where they went at the end. If it is right, it was ${where}.`;
    const when = ModuleSource.all(this.knows(`history_${first.art}`), this.knows(`history_${first.art}_fate`),
      { kind: 'not', value: this.knows(`${great}_found`) });
    return ModuleSource.observe({ id: `${great}_revealed`, place: 'party', anchor: 'near', when, text,
      teaches: `${great}_found` } as Observation, `  Observe ${great}_revealed near party when ${ModuleSource.condition(when)} `
      + `${JSON.stringify(text)} teaches ${great}_found.`, this.chronicle);
  }
}
