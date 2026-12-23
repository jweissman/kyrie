import { Delta, type Operator, type WorldDelta } from 'kyr-lang';
import { EventDelta } from '../campaign/event-delta';
import type { CampaignEvent } from '../campaign/campaign-types';

// Something that happened in the world, as the simulation knows it, before anyone has said a word about it: who
// joined, who turned on the company, what a dog did when it was patted. Read from what a command changed; told by the
// voice tables (data/voice), which the narrator chooses among. Who is grateful is no line of theirs: the engine reports
// it (RegardConsequences, OR-9681), and any thanks are the author's.
export interface Happening {
  kind: string; actor?: string; target?: string;
  // What it was about or with: the fact learned, the thing owned, the place reached.
  object?: string;
  // What brought it about, when the world knows: the command the company gave.
  command?: string;
  // Why this actor turned hostile, where the act or the world identifies the cause.
  cause?: 'attack' | 'spell' | 'theft' | 'toll';
}

type Act = Pick<Operator, 'resolve' | 'schema' | 'bindings'>;

export class Happenings {
  // Which change to the world is which happening: an assertion (+) or retraction (-) of a relation, and the roles of
  // its arguments. Only a change about the company (its id in the role named company) is told.
  static readonly readings: { sign: '+' | '-'; relation: string; kind: string; roles: string[] }[] = [
    { sign: '+', relation: 'travelsWith', kind: 'join', roles: ['actor', 'company'] },
    { sign: '-', relation: 'travelsWith', kind: 'part', roles: ['actor', 'company'] },
    { sign: '+', relation: 'following', kind: 'follow', roles: ['actor', 'company'] },
    { sign: '-', relation: 'following', kind: 'part', roles: ['actor', 'company'] },
    { sign: '+', relation: 'greeted', kind: 'greet', roles: ['actor', 'company'] },
    { sign: '+', relation: 'petted', kind: 'pet', roles: ['actor', 'company'] },
    { sign: '+', relation: 'hostile', kind: 'turn', roles: ['actor', 'company'] },
    { sign: '+', relation: 'objected', kind: 'object', roles: ['actor', 'object'] },
    { sign: '+', relation: 'refusesService', kind: 'refuse', roles: ['actor', 'company'] },
    // Spoken to, and taken leave of (going away from someone mid-word is not a farewell; see Telling).
    { sign: '+', relation: 'addressed', kind: 'address', roles: ['actor', 'company'] },
    { sign: '-', relation: 'addressed', kind: 'farewell', roles: ['actor', 'company'] },
  ];
  private static turn(delta: WorldDelta, actor: string, company: string, action?: Act): Happening['cause'] {
    if (Delta.has(delta, '+', 'ranToll', [actor, company])) { return 'toll'; }
    if (Delta.facts(delta, 'objected').some(([owner]) => owner === actor)) { return 'theft'; }
    const effect = action?.resolve;
    if (effect?.name === 'combat' && effect.args[0] === actor) { return 'attack'; }
    if (effect?.name === 'invoke' && effect.args[2] === actor) { return 'spell'; }
    return undefined;
  }
  static read(event: Pick<CampaignEvent, 'action' | 'changes'>, company: string, petted: Set<string>, action?: Act): Happening[] {
    const out: Happening[] = [];
    const delta = EventDelta.of(event);
    for (const c of delta.changes) {
      if (c.value !== undefined) { continue; }
      const { sign, name: relation } = c, args = c.args.length ? c.args : [''];
      for (const r of this.readings.filter(x => x.sign === sign && x.relation === relation)) {
        const roles = Object.fromEntries(r.roles.map((role, i) => [role, args[i]!]));
        if (roles.company && roles.company !== company) { continue; }
        const cause = r.kind === 'turn' && roles.actor && this.turn(delta, roles.actor, company, action);
        out.push({ kind: r.kind, actor: roles.actor, ...roles.object ? { object: roles.object } : {},
          command: event.action, ...cause ? { cause } : {} });
      }
    }
    // Patting a dog that has been patted before is still patting it: the world says nothing new, the dog does.
    const animal = action?.schema === 'pet' ? action.bindings?.animal : undefined;
    if (animal && petted.has(animal) && !out.some(h => h.kind === 'pet')) {
      out.push({ kind: 'pet', actor: animal, command: event.action });
    }
    // Following and travelling with are one joining: someone led along and then taken on is told once.
    return out.filter((h, i) => !(h.kind === 'follow' && out.some((o, j) => j !== i && o.kind === 'join' && o.actor === h.actor)))
      .map(h => h.kind === 'follow' ? { ...h, kind: 'join' } : h)
      .filter((h, i, all) => all.findIndex(o => o.kind === h.kind && o.actor === h.actor) === i);
  }
}
