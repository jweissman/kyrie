import variants from '../../data/catalog/orsino/variants.json';
import type { ArenaAbility } from 'kyr-lang';
import type { CreatureChooser, CreaturesDomain } from '../ports/creatures';
import type { Ancestry, Condition } from '../rules/catalog-schema';
import type { Creature } from '../creature';
import type { Variants } from '../creature-variants';
import { Canon } from './canon';
import { CanonRuntime } from './canon-runtime';
import { CanonValidation } from './canon-validation';
import { TraitGrants } from './trait-grants';

// The fantasy rules' answer to the creatures' port (src/ports/creatures.ts): their peoples from the canon, the
// conditions and abilities as a fight resolves them and the arms sized to a body from CanonRuntime, the catalogs'
// check from CanonValidation, and a creature's traits and granted abilities from TraitGrants. Given by the setting's
// install at the composition root (src/canon/setting-install.ts), never by the canon as it loads: what it reads
// reaches the scripts that write the catalog's generated files.
export class FantasyCreatures {
  static ancestry(this: void, id: string): Ancestry | undefined {
    return Object.hasOwn(Canon.ancestries, id) ? Canon.ancestries[id] : undefined;
  }
  // Read once, one list at every asking.
  private static readonly peoples = Object.entries(Canon.ancestries).filter(([, a]) => a.playable).map(([id]) => id);
  static playable(this: void): string[] { return FantasyCreatures.peoples; }
  static statuses(this: void): Record<string, Condition> { return CanonRuntime.statusTable(); }
  static abilities(this: void): ArenaAbility[] { return CanonRuntime.arena(); }
  static wielded(this: void, raceId: string | undefined, kind: string): string {
    return CanonRuntime.wielded(raceId, kind);
  }
  static validate(this: void): void { CanonValidation.assert(); }
  static traits(this: void, creature: Creature, chosen: string[] | undefined, chooser: CreatureChooser): string[] {
    return TraitGrants.choose(creature, chosen, chooser);
  }
  static formations(this: void, ids: string[] | undefined): string[] { return TraitGrants.formations(ids); }
  static granted(this: void, creature: Creature, how: { spells?: string[]; prepared?: boolean },
    chooser: CreatureChooser): string[] { return TraitGrants.abilities(creature, how, chooser); }
  static variants(this: void): Variants { return variants as unknown as Variants; }
  static readonly domain: CreaturesDomain = Object.freeze({
    ancestry: FantasyCreatures.ancestry, playable: FantasyCreatures.playable, statuses: FantasyCreatures.statuses,
    abilities: FantasyCreatures.abilities, wielded: FantasyCreatures.wielded, validate: FantasyCreatures.validate,
    traits: FantasyCreatures.traits, formations: FantasyCreatures.formations, granted: FantasyCreatures.granted,
    variants: FantasyCreatures.variants,
  });
}
