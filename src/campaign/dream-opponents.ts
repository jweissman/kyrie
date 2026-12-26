import { Delta, ModuleWriter } from 'kyr-lang';
import { Bestiary } from '../ports/bestiary';
import { Content } from '../content';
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
        const name = group && c.module.entities.find(e => e.id === group)?.name;
        if (name) { found.set('band:' + group, { id: 'band:' + group, name, cast, source: 'Faced' }); }
      }
    }
    if (world.relates('metReflection') && world.related('metReflection', party).length) {
      found.set('mirror', { id: 'mirror', name: 'Your doubles', source: 'Beaten at the glass' });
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
  }
  private static report(c: Campaign, found: Map<string, DreamOpponent>, subject: string) {
    const kind = Bestiary.resolve(subject);
    if (c.catalog.isBody(kind)) { this.add(c, found, { raceId: kind }, 'Heard of'); }
    const members = c.readout.inhabitants[subject] ?? [];
    for (const id of members) {
      const { raceId, classId } = c.creatureStore.peek(id);
      const body = { raceId, ...classId ? { classId } : {} };
      this.add(c, found, body, 'Heard of');
      if (id === members[0]) {
        const name = c.module.entities.find(e => e.id === subject)?.name;
        if (name) { found.set('band:' + subject, { id: 'band:' + subject, name, body, source: 'Heard of' }); }
      }
    }
  }
  private static add(c: Campaign, found: Map<string, DreamOpponent>, body: NonNullable<DreamOpponent['body']>,
    source: DreamOpponent['source']) {
    const { raceId, classId, level } = body, race = Content.race(c.catalog, raceId);
    if (!race) { return; }
    const id = classId ? `${raceId}:${classId}` : raceId;
    const name = [race.name, classId && Content.classes[classId]?.name].filter(Boolean).join(' ');
    found.set(id, { id, name, source, body: { raceId, ...classId ? { classId } : {}, ...level ? { level } : {} } });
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
