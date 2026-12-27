import { type Change, EntityIndex, WorldMade } from 'kyr-lang';
import { Writers } from '../process/writers';
import type { Peopled } from '../ports/presentation-resources';
import { CompanyPortraits } from './company-portraits';
import { Sitters } from './sitters';

type Creature = Peopled['readout']['creatures'][number];

// Who of a world is of the company, or could come to be: whoever some act or rule may make willing, or send along with
// them. These are painted before anyone else, each as a sitter of their calling (CompanySitters, DR-487), so that the
// face someone is met in is the one they keep once hired, and nobody else in the world wears it.
export class Joiners {
  // What is said of one who would come, comes, or came.
  private static readonly ways = ['willing', 'travelsWith', 'joinedAs'];
  private static readonly known = new WeakMap<object, ReadonlySet<string>>();
  // Everyone who could be asked along, by who they are in the world.
  static of({ module }: Pick<Peopled, 'module'>): ReadonlySet<string> {
    const known = this.known.get(module);
    if (known) { return known; }
    const { byId } = EntityIndex.of(module.entities), ids = new Set<string>();
    const acts = Writers.acts(module, this.ways).flatMap(a => [...a.success ?? [], ...a.failure ?? []]);
    const changes: Change[] = [...acts, ...Writers.rules(module, this.ways).flatMap(r => r.effects), ...module.initial];
    for (const c of WorldMade.written(changes)) {
      if (c.kind !== 'assert' || !this.ways.includes(c.call.name)) { continue; }
      for (const who of c.call.args) { if (byId.has(who)) { ids.add(who); } }
    }
    this.known.set(module, ids);
    return ids;
  }
  // The sitters the company set out as: nobody the world holds is painted in one (one who has joined is not among them:
  // they are painted as whoever they were met as).
  static ours(campaign: Peopled, creatures: ReadonlyMap<string, Creature>): Set<string> {
    const { world, playerActor, readout, module } = campaign, taken = new Set<string>();
    for (const id of (playerActor && readout.inhabitants[playerActor]) || []) {
      const m = creatures.get(id), ref = module.entities.find(e => e.creatureId === id)?.id;
      const joined = ref && world.relates('joinedAs') && world.one('joinedAs', ref);
      if (!m || joined || !Sitters.folk.has(m.raceId)) { continue; }
      const pronoun = ref ? CompanyPortraits.said(world, ref) : undefined;
      CompanyPortraits.member({ id, name: m.name, raceId: m.raceId, ...m.classId ? { classId: m.classId } : {},
        ...m.backgroundId ? { backgroundId: m.backgroundId } : {} },
      { ...pronoun ? { pronoun } : {}, ...m.likeness ? { likeness: m.likeness } : {} }, taken);
    }
    return taken;
  }
}
