import { Delta, EntityIndex, KyrObjectives, ModuleWriter, ObservationText } from 'kyr-lang';
import { Bestiary } from '../ports/bestiary';
import { Content } from '../content';
import { BandNoun } from '../rules/band-noun';
import type { Campaign } from './campaign';
import type { DreamOpponent } from '../model';
import type { CampaignEvent } from '../record/command-event';

// The company can imagine a creature through testimony. Only meeting one gives its witnessed level.
export class DreamOpponents {
  static learn(c: Campaign, foe: string): CampaignEvent {
    if (!this.of(c).some(f => f.id === foe)) { throw new Error('This foe is unknown.'); }
    const actor = c.playerActor, xp = new Set([...c.dreamLessons, foe]).size;
    if (actor && c.world.measures('dreamExperience')) {
      c.commitWorld(c.world.apply([{ kind: 'set', call: ModuleWriter.call('dreamExperience', actor),
        value: ModuleWriter.number(xp) }]));
    }
    c.learnDream(foe);
    return { action: 'dream:' + foe, elapsed: c.elapsed, changes: [], combat: [], result: 'success' };
  }
  static of(c: Campaign): DreamOpponent[] {
    const world = c.world, party = c.playerActor, found = new Map<string, DreamOpponent>();
    if (!party) { return []; }
    this.reports(c, found, party);
    for (const event of c.history) {
      const cast = event.foes ?? this.earlier(c, event);
      for (const f of cast) { this.add(c, found, f, 'Faced'); }
      if (cast.length) {
        const group = event.foeGroup ?? c.operator(event.action)?.resolve?.args[0];
        if (group) { this.band(c, found, { id: group, cast, source: 'Faced', count: cast.length }); }
      }
    }
    if (world.relates('metReflection') && world.related('metReflection', party).length) {
      found.set('mirror', { id: 'mirror', name: 'Your doubles', said: 'your doubles', source: 'Beaten at the glass' });
    }
    return [...found.values()].sort((a, b) => a.name < b.name ? -1 : Number(a.name > b.name));
  }
  private static reports(c: Campaign, found: Map<string, DreamOpponent>, party: string) {
    const world = c.world;
    const reports = ['heardOf', 'knows', 'forewarned'];
    const known = new Set(reports.flatMap(r => world.relates(r)
      ? world.related(r, party).map(f => f.args[1]!) : []));
    for (const event of c.history) {
      const delta = c.changed(event);
      for (const relation of reports) {
        for (const [who, subject] of Delta.facts(delta, relation)) {
          if (who === party && subject) { known.add(subject); }
        }
      }
    }
    for (const fact of known) {
      const subjects = world.relates('tellsOfFoe') ? world.related('tellsOfFoe', fact).map(f => f.args[1]!) : [];
      for (const subject of [fact, ...subjects]) { this.report(c, found, subject); }
    }
    for (const foe of this.named(c, known, party)) { this.report(c, found, foe); }
  }
  // Whoever the aims it holds and what it knows name by their words, and who would fight it: "Deal with the satyrs at
  // the old watch" had them in no rehearsal, nor the wolf it had said it would kill (OR-12956). What a job turns on and
  // does not name is not told of yet.
  private static named(c: Campaign, known: ReadonlySet<string>, party: string): string[] {
    const { world, module } = c, byId = EntityIndex.of(module.entities).byId;
    const held = new Set(KyrObjectives.held(world).map(o => o.id));
    const texts = [...(module.objectives ?? []).flatMap(o => held.has(o.id) ? [o.text] : []),
      ...[...known].flatMap(f => byId.get(f)?.name ?? [])];
    return [...new Set(texts.flatMap(x => ObservationText.names(x)))]
      .filter(id => id !== party && !this.friend(world, id, party));
  }
  private static friend(world: Campaign['world'], id: string, party: string): boolean {
    return (['peaceable', 'travelsWith', 'following'] as const).some(r => world.relates(r)
      && world.test(ModuleWriter.call(r, id, ...r === 'peaceable' ? [] : [party])));
  }
  private static report(c: Campaign, found: Map<string, DreamOpponent>, subject: string) {
    const kind = Bestiary.resolve(subject);
    if (c.catalog.isBody(kind)) { this.add(c, found, { raceId: kind }, 'Heard of'); }
    const members = c.readout.inhabitants[subject] ?? [];
    for (const id of members) {
      const { raceId, classId } = c.creatureStore.peek(id);
      const body = { raceId, ...classId ? { classId } : {} };
      this.add(c, found, body, 'Heard of');
      if (id === members[0]) { this.band(c, found, { id: subject, body, source: 'Heard of', count: members.length }); }
    }
  }
  // A band by its name: one alone is called by it; one of several by their kind, or, of a people, as its name has them.
  private static band(c: Campaign, found: Map<string, DreamOpponent>,
    { count, ...told }: Pick<DreamOpponent, 'id' | 'body' | 'cast' | 'source'> & { count: number }) {
    const name = c.module.entities.find(e => e.id === told.id)?.name, id = 'band:' + told.id;
    if (!name) { return; }
    const said = name.split(', ')[0]!, races = new Set((told.cast ?? [told.body!]).map(f => f.raceId)), [race] = races;
    const one = BandNoun.one(said), people = !!race && Content.playableRaces.includes(race);
    const kind = races.size > 1 ? undefined : people ? one && `the ${one}` : this.kind(Content.race(c.catalog, race!)?.name);
    const called = count === 1 ? said : kind;
    // One of a kind that is called what its kind is ("the straw man") is in the list once, by itself.
    if (race && said === this.kind(Content.race(c.catalog, race)?.name)) { found.delete(race); }
    found.set(id, { ...told, id, name: said, said, ...called ? { called } : {} });
  }
  // "the umber wolf", whatever article its author named the kind with.
  private static kind(name?: string): string | undefined {
    return name && `the ${name.toLowerCase().replace(/^(?:a|an|the) /, '')}`;
  }
  private static add(c: Campaign, found: Map<string, DreamOpponent>, body: NonNullable<DreamOpponent['body']>,
    source: DreamOpponent['source']) {
    const { raceId, classId, level } = body, race = Content.race(c.catalog, raceId);
    if (!race) { return; }
    const id = classId ? `${raceId}:${classId}` : raceId;
    const name = [race.name, classId && Content.classes[classId]?.name].filter(Boolean).join(' ');
    const said = this.kind(name)!;
    found.set(id, { id, name, said, called: said, source,
      body: { raceId, ...classId ? { classId } : {}, ...level ? { level } : {} } });
  }
  // A fight kept by an earlier build: only members of the opposing band actually recorded in its initiative.
  private static earlier(c: Campaign, e: CampaignEvent): NonNullable<CampaignEvent['foes']> {
    if (!e.combat.some(x => x.type === 'initiative')) { return []; }
    const op = c.operator(e.action);
    if (op?.resolve?.name !== 'combat') { return []; }
    const ids = new Set(e.combat.flatMap(x => x.type === 'initiative' ? x.order.map(o => o.id) : []));
    return (c.readout.inhabitants[op.resolve.args[0]!] ?? []).filter(id => ids.has(id)).map(id => {
      const f = c.creatureStore.peek(id);
      return { name: f.name, raceId: f.raceId, level: f.base.level, ...f.classId ? { classId: f.classId } : {} };
    });
  }
}
