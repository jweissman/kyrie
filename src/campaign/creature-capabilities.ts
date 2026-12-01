import { ModuleWriter, type Change } from 'kyr-lang';
import type { CampaignActor } from './definition';
import type { Creature } from '../creature';
import { PartyCapabilities } from './party-capabilities';
import type { Scope } from './creature-facts';

// A company's capabilities as the projection writes them (from CreatureFacts, apart so that both may grow): what it
// carries and is, who of it brings each, and the player's company's watch.
export class CreatureCapabilities {
  // Its skills, and who of it brings each: what it carries and is, on the ground it stands on (at).
  static of(actor: CampaignActor, members: Creature[], scope: Scope): Change[] {
    const changes: Change[] = [], { has, capabilities, references, at, world, catalog } = scope;
    // What each member brings, read once for all the capabilities (OR-5000), and only where one is asked.
    const bearings = PartyCapabilities.bearings(catalog, members, !!capabilities.length && (has.has('capable') || has.has('brings')));
    if (has.has('capable')) {
      // What it carries, or what it has been granted for a while (see core.kyr's granted).
      const granted = has.has('granted') ? new Set(world.related('granted').filter(r => r.args[0] === actor.id)
        .map(r => r.args[1]!)) : new Set<string>();
      for (const capability of capabilities) {
        const held = PartyCapabilities.hasBy(catalog, capability.id, bearings, at) || granted.has(capability.id);
        changes.push({ kind: held ? 'assert' : 'retract', call: ModuleWriter.call('capable', actor.id, capability.id) });
      }
    }
    // The player's company's watch, by which what is set against a difficulty is noticed (OR-4912).
    if (actor.player && scope.measures.has('keenness')) {
      changes.push({ kind: 'set', call: ModuleWriter.call('keenness', actor.id), 
        value: ModuleWriter.number(PartyCapabilities.watch(catalog, members)) });
    }
    for (const c of has.has('brings') ? bearings : []) {
      for (const capability of capabilities) {
        changes.push({ kind: PartyCapabilities.bringsBy(catalog, capability.id, c, at) ? 'assert' : 'retract',
          call: ModuleWriter.call('brings', references.get(c[0].id)!, capability.id) });
      }
    }
    return changes;
  }
}
