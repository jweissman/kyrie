import type { ArenaAbility } from 'kyr-lang';
import { Installed } from './installed';
import type { Ancestry, Condition } from '../rules/catalog-schema';
import type { Creature } from '../creature';
import type { Variants } from '../creature-variants';

// What the runtime's content asks of a setting to make a creature (platform separation's stage 3, canon-ports.md;
// the lead's decision of 15 December, OR-8590): the setting answers it and the runtime keeps the generic Creature.
// SRD/Orsino is an installable domain beside the kernel, so its peoples, the conditions and abilities as a fight
// resolves them, the arms sized to a body, and the traits and spells a creature is granted are the fantasy rules'
// (src/canon/fantasy-creatures.ts, given at boot, from the canon, CanonRuntime and TraitGrants), never read by the
// content from the canon. Asked of with none installed, it says so by name.
export interface CreatureChooser { pick<T>(options: T[]): T; readonly key?: string }
export interface CreaturesDomain {
  // A people by its id, or none where it is no people.
  ancestry(id: string): Ancestry | undefined;
  // The peoples a life may be begun as.
  playable(): string[];
  // Every condition as a fight resolves it, by id (its aliases among them).
  statuses(): Record<string, Condition>;
  // Every ability as a fight resolves it.
  abilities(): ArenaAbility[];
  // The kind of arm a body of a people wields for a kind asked (a small people's, sized to them).
  wielded(raceId: string | undefined, kind: string): string;
  // The setting's catalogs checked whole, once, before anything is made of them; a problem refused.
  validate(): void;
  // The traits a creature holds of those chosen for it (a specialization drawn when none is), the formations' own,
  // and the abilities its traits and calling grant it (its spells chosen or drawn).
  traits(creature: Creature, chosen: string[] | undefined, chooser: CreatureChooser): string[];
  formations(ids: string[] | undefined): string[];
  granted(creature: Creature, how: { spells?: string[]; prepared?: boolean }, chooser: CreatureChooser): string[];
  // What makes one creature of a kind other than the rest (Orsino's aspects, drawn by rarity) and the dead of a kind
  // (its templates).
  variants(): Variants;
}
export class Creatures {
  static ancestry(id: string): Ancestry | undefined { return this.installed().ancestry(id); }
  static get playable(): string[] { return this.installed().playable(); }
  static get statuses(): Record<string, Condition> { return this.installed().statuses(); }
  static get abilities(): ArenaAbility[] { return this.installed().abilities(); }
  static wielded(raceId: string | undefined, kind: string): string { return this.installed().wielded(raceId, kind); }
  static validate(): void { this.installed().validate(); }
  static traits(creature: Creature, chosen: string[] | undefined, chooser: CreatureChooser): string[] {
    return this.installed().traits(creature, chosen, chooser);
  }
  static formations(ids: string[] | undefined): string[] { return this.installed().formations(ids); }
  static granted(creature: Creature, how: { spells?: string[]; prepared?: boolean }, chooser: CreatureChooser):
    string[] { return this.installed().granted(creature, how, chooser); }
  static get variants(): Variants { return this.installed().variants(); }
  private static installed(): CreaturesDomain { return Installed.need('creatures'); }
}
