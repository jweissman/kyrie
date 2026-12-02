import type { ArenaAbility } from 'kyr-lang';
import type { Ancestry, Condition, Skill } from './catalog-schema';
import type { CompiledBackground } from './background-catalog';

// What the rules ask of the setting's ontology and are given, never import (OR-7212: the rules a pure leaf; the
// platform's stage 3, canon-ports.md): an id by its old name, the peoples, the backgrounds and the skills, a
// creature's Hit Dice, the kind a people wields of a weapon, whether an ability is played, the conditions and abilities
// as the fight reads them, and how many of a setting's gold pieces make a coin. The setting gives it at each
// composition root (src/canon/setting-install.ts, preloaded for every bun run here), as it gives SettingPort; asked
// of before, it says so by name.
export type OntologyFamily = 'abilities' | 'conditions' | 'traits' | 'items' | 'plants' | 'species' | 'classes';
export interface OntologyDomain {
  resolve(family: OntologyFamily, id: string): string;
  ancestries(): Readonly<Record<string, Ancestry>>;
  background(id: string): CompiledBackground | undefined;
  skills(): Readonly<Record<string, Skill>>;
  coinScale(): number;
  hitDice(actor: { raceId: string; level: number }): number;
  wielded(raceId: string | undefined, kind: string): string;
  playable(id: string): boolean;
  statuses(): Readonly<Record<string, Condition>>;
  abilities(): readonly ArenaAbility[];
}
export class Ontology {
  private static domain?: OntologyDomain;
  static provide(domain: OntologyDomain): void { this.domain = domain; }
  static get given(): OntologyDomain {
    if (!this.domain) {
      throw new Error('The setting has given the rules no ontology yet: import src/canon/setting-install at the '
        + 'composition root (bunfig.toml preloads it for every bun run here)');
    }
    return this.domain;
  }
}
