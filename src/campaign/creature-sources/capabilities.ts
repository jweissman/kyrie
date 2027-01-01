import { PartyCapabilities } from '../../rules/party-capabilities';
import type { Band, BandSource, Scope } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// A company's capabilities: what it carries and is, who of it brings each, and the player's company's watch. They turn
// on the ground that it stands on, and so are asked again when that is other.
export class Capabilities implements BandSource {
  readonly writes = ['capable', 'keenness', 'brings'];
  readonly revised = ['keenness'];
  readonly again = 'ground';
  readonly creature = ['inventory', 'conditions', 'hp', 'level', 'classId', 'raceId', 'backgroundId', 'traits',
    'qualities', 'training', 'specialistId', 'role', 'abilities', 'learnedAbilities', 'professionId', 'skills',
    'wisdom'];
  readonly world = ['granted', 'renounced'];
  // Its skills, and who of it brings each: what it carries and is, on the ground it stands on.
  of({ actor, members, scope, ground }: Band): Change[] {
    const changes: Change[] = [], { has, capabilities, references, catalog } = scope;
    // What each member brings, read once for all the capabilities (OR-5000), and only where one is asked.
    const bearings = PartyCapabilities.bearings(catalog, members, !!capabilities.length && (has.has('capable') || has.has('brings')));
    if (has.has('capable')) {
      // What it carries, or what it has been granted for a while (see core.kyr's granted), unless it is renounced
      // (core.kyr's renounced: a card that binds its holder).
      const granted = Capabilities.related(scope, 'granted', actor.id);
      const withheld = Capabilities.related(scope, 'renounced', actor.id);
      for (const { id } of capabilities) {
        const held = (PartyCapabilities.hasBy(catalog, id, bearings, ground) || granted.has(id)) && !withheld.has(id);
        changes.push(Written.held('capable', held, actor.id, id));
      }
    }
    // The player's company's watch, by which what is set against a difficulty is noticed (OR-4912).
    if (actor.player && scope.measures.has('keenness')) {
      changes.push(Written.measured('keenness', PartyCapabilities.watch(catalog, members), actor.id));
    }
    for (const c of has.has('brings') ? bearings : []) {
      for (const { id } of capabilities) {
        changes.push(Written.held('brings', PartyCapabilities.bringsBy(catalog, id, c, ground), references.get(c[0].id)!, id));
      }
    }
    return changes;
  }
  // The capabilities a relation of the world holds for the actor (granted, renounced), where the world has it.
  private static related(scope: Scope, name: string, actor: string): Set<string> {
    if (!scope.has.has(name)) { return new Set<string>(); }
    return new Set(scope.world.related(name).filter(r => r.args[0] === actor).map(r => r.args[1]!));
  }
}
