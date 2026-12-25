import { EntityIndex, ModuleWriter, ObservationText, type World } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { PresenterNode } from './presenter-graph';

// A relation of a module, by its name.
interface Named { name: string }

// What the company knows of the country, for its map and its journeys (OR-741, the knowledge door's first slice: ways
// and destinations; platform-separation.md, the fifth review's step 6): a part of the one door (see Knowing), read of
// the world here and nowhere else in the player layer. Kept beside the map and the journeys that ask it (src/ui), so
// that no import crosses the folders' cycle. The map draws the character's knowledge, never the world's truth (the
// owner's playtest, 25 November: "things were unfolding that were nowhere near where I was, and I hadn't explored
// yet"). It tells
// - the places it has been told of (a fact it knows leads there: leadsTo), and those of them it has seen from afar
//   (the fact witnessed: from high ground, looking out over the country);
// - the ways it has been told the course of (a track's secret, revealedBy; directions landmark by landmark, leadsVia);
// - what it has looked out over (each country's surveyed, surveyedWell, surveyedDim);
// - whether it knows the lie of the land as from a map (wayfinding);
// - the places its aims name (an objective held, by the ids its words name).
// Where it has been is VisitedPlaces', and what stands where (the ways, the land) the world's own geography.
export class KnownCountry {
  // Each part a node of the presenter graph (OR-8596), read once for its world and company and kept with what it read,
  // carried on to the next world of the line while what it read stands: the ways told and the places told of had been
  // read again for every world, each fact that tells one asked whether the company knows it (some 400 questions a
  // still turn of the golden walk). A node, so that a part worked out again to what it was holds its version (early
  // cutoff), and a chart asking it holds too: the region's chart had been drawn again at every fact learnt and every
  // flag an aim's words read written, though the places told of, the ways told and the places aimed at stood
  // (OR-10280).
  // The nodes by the part each works out (a record of them, not a memo: what each keeps is the node's).
  private static readonly parts: Record<string, PresenterNode<string, unknown>> = {};
  private keep<T>(part: string, read: (country: KnownCountry) => T): T {
    const node = KnownCountry.parts[part] ??= new PresenterNode(`country ${part}`,
      { key: String, read: KnownCountry.reading.bind(undefined, read) });
    return node.of(this.world, this.actor) as T;
  }
  private static reading<T>(this: void, read: (country: KnownCountry) => T, world: World, actor: string): T {
    return read(new KnownCountry(world, actor));
  }
  private constructor(private readonly world: World, readonly actor: string) {}
  private get w(): World { return this.world; }
  private static readonly known = new WeakMap<World, Map<string, KnownCountry>>();
  // One reading for a state of the world (which is immutable: World.apply forks it) and a company, whoever asks.
  static of(world: World, actor: string): KnownCountry {
    const by = this.known.get(world) ?? new Map<string, KnownCountry>();
    this.known.set(world, by);
    const kept = by.get(actor) ?? new KnownCountry(world, actor);
    by.set(actor, kept);
    return kept;
  }
  // Whether the company knows a fact (or has heard of a thing).
  knows(fact: string): boolean {
    const w = this.world;
    return w.relates('knows') && w.test(ModuleWriter.call('knows', this.actor, fact));
  }
  // Whether one of the company lies senseless, not dead and their wounds not bound (care.kyr's fallen, slain,
  // woundsBound): its journeys then lay the way back to where a healer is (Itineraries.bed; OR-6020).
  get senseless(): boolean {
    const w = this.world;
    return w.relates('fallen') && w.related('fallen').some(f => w.test(ModuleWriter.call('memberOf', f.args[0]!,
      this.actor)) && !this.holds('slain', f.args[0]!) && !this.holds('woundsBound', f.args[0]!));
  }
  // Whether the company is hungry (needs.kyr): its journeys lay the way back to where it is fed (DailyNeeds).
  get hungry(): boolean { return this.holds('hungry', this.actor); }
  private holds(relation: string, who: string): boolean {
    return this.world.relates(relation) && this.world.test(ModuleWriter.call(relation, who));
  }
  // Whether it knows the lie of the land as from a map: every road and path of the country.
  get wayfinding(): boolean {
    return this.keep('wayfinding', ({ world: w, actor }) => w.test(ModuleWriter.call('capable', actor, 'wayfinding')));
  }
  // The places facts it knows lead to; and the towns their words name, which it has been told of so ("The reeve at
  // {town} pays thirty crowns", known at Gatesend, had left Porthalen off the map and its journeys: OR-972).
  get told(): readonly string[] {
    return this.keep('told', c => [...c.w.relates('leadsTo') ? c.w.related('leadsTo')
      .filter(r => c.knows(r.args[0]!)).map(r => r.args[1]!) : [], ...c.named()]);
  }
  private named(): string[] {
    const w = this.world, byId = EntityIndex.of(w.module.entities).byId, towns = new Set<string>();
    if (!w.relates('knows')) { return []; }
    for (const r of w.related('knows', this.actor)) {
      const text = byId.get(r.args[1]!)?.type === 'fact' ? byId.get(r.args[1]!)!.name : undefined;
      for (const id of text?.includes('{') ? ObservationText.names(text) : []) {
        if (byId.get(id)?.space?.kind === 'settlement') { towns.add(id); }
      }
    }
    return [...towns];
  }
  // The places it has seen with its own eyes from afar: a fact leading there that it witnessed.
  get sighted(): readonly string[] {
    return this.keep('sighted', ({ world: w, actor }) => w.relates('leadsTo') && w.relates('witnessed')
      ? w.related('leadsTo').filter(r => w.test(ModuleWriter.call('witnessed', actor, r.args[0]!))).map(r => r.args[1]!)
      : []);
  }
  // The ways whose course it was told: a track hidden until its way is known, once someone has told it; and the ways a
  // fact tells, landmark by landmark.
  get directions(): readonly string[] {
    return this.keep('directions', c => [
      ...c.w.relates('revealedBy') ? c.w.related('revealedBy').filter(r => c.knows(r.args[1]!))
        .map(r => r.args[0]!) : [],
      ...c.w.relates('leadsVia') ? c.w.related('leadsVia').filter(r => c.knows(r.args[0]!))
        .map(r => r.args[1]!) : []]);
  }
  // Whether it was told a passage's way (revealedBy a fact it knows).
  // The places below this company has made sure and been in (secured, data/rules/passages.kyr: a rope left in a shaft,
  // a winding-gear set working), which it may go down to in one act (Descents); whether it has been in a place; and
  // where it is.
  secured(): string[] {
    const w = this.world;
    if (!w.declares('secured')) { return []; }
    return [...new Set(w.related('securedBy').map(r => r.args[1]!))]
      .filter(p => w.test(ModuleWriter.call('secured', p)) && this.been(p));
  }
  been(place: string): boolean { return this.world.test(ModuleWriter.call('been', this.actor, place)); }
  get here(): string | undefined { return this.world.one('at', this.actor); }
  toldOf(passage: string): boolean { return this.directions.includes(passage); }
  // The places it stands in a country's relation to (region__surveyed, x1y0__surveyedWell…), in every country: each its
  // own, declared by the one name in each (the owner, OWN-43; InstalledBy.as).
  looked(end: 'surveyed' | 'surveyedWell' | 'surveyedDim'): string[] {
    return [...this.keep(end, ({ world: w, actor }) => KnownCountry.ending(w.module.relations, end)
      .flatMap(name => w.related(name, actor).map(x => x.args[1]!)))];
  }
  // The relations of a module declared by this name, in its order: found once for its relations as they stand (every
  // relation of the world had been gone through three times for every chart drawn).
  private static readonly ends = new WeakMap<readonly Named[], { size: number; by: Map<string, string[]> }>();
  private static ending(relations: readonly Named[], end: string): readonly string[] {
    let had = this.ends.get(relations);
    if (had?.size !== relations.length) {
      had = { size: relations.length, by: new Map() };
      this.ends.set(relations, had);
    }
    let names = had.by.get(end);
    if (!names) { names = relations.filter(r => InstalledBy.as(r) === end).map(r => r.name); had.by.set(end, names); }
    return names;
  }
  // The ids its aims' words name, of each aim held: a node of its own, so that a flag an aim's condition reads, written
  // with no aim taken up or let go, holds what asks it (see keep).
  aimed(): Set<string> { return new Set(this.keep('aimed', c => [...c.naming()])); }
  private naming(): Set<string> {
    const w = this.world, named = new Set<string>();
    for (const o of (w.module.objectives ?? []).filter(x => w.test(x.when))) {
      ObservationText.map(o.text, call => { call.args.forEach(a => named.add(a)); return ''; },
        id => { named.add(id); return ''; });
    }
    return named;
  }
}
