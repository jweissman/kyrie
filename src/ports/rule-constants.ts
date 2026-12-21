import { Installed } from './installed';
import type { Combat } from '../rules/catalog-schema';

// The numbers and named ids a rules domain's mechanics turn on, as the runtime asks for them (platform separation's
// stage 3, doc/architecture/mission-22/beta/canon-ports.md (archived: docs-prune-2026-12-28): the rule constants, the
// first of the canon's three ports).
// The runtime had read them from the canon's vocabulary (Canon.rules); it asks here, of the installation in scope
// (src/ports/installed.ts), and the fantasy rules answer from data/catalog/vocabulary.json (src/canon/canon.ts). Only
// what the runtime reads is asked: what each kind of harm, resource and save is, and a fight's numbers. Asked of with
// none installed, it says so by name rather than answering with nothing.
export interface AdvancementTable {
  // The experience each level past the first is reached at.
  thresholds: number[];
  // What defeating one is worth for each of its levels: by a creature's type, a person's people, or anyone else.
  species: Record<string, number>; ancestry: Record<string, number>; person: number;
  // How dangerous one of a kind is, at its first level and its fifth, as levels of a lone warrior (the setting's
  // measure, data/catalog/challenge.json): the challenge an award is reckoned from (Advancement.encounter).
  challenge?: Record<string, [number, number]>;
}
export interface RuleConstantsDomain {
  // The kinds of harm the domain's effects may deal, and those of them a blow's armour and guard read as physical.
  readonly damageTypes: string[];
  readonly physicalDamage: string[];
  // What an effect may give (gold, experience, a caster's slots).
  readonly resources: string[];
  // Each kind of save, by the quality it is made with; and how many times one may be made against a kind.
  readonly saveKinds: Record<string, string>;
  readonly saveLimit: number;
  // A fight's numbers and the conditions and procedures its rules name.
  readonly combat: Combat;
  readonly advancement: AdvancementTable;
}
export class RuleConstants {
  static get damageTypes(): string[] { return this.installed().damageTypes; }
  static get physicalDamage(): string[] { return this.installed().physicalDamage; }
  static get resources(): string[] { return this.installed().resources; }
  static get saveKinds(): Record<string, string> { return this.installed().saveKinds; }
  static get saveLimit(): number { return this.installed().saveLimit; }
  static get combat(): Combat { return this.installed().combat; }
  static get advancement(): AdvancementTable { return this.installed().advancement; }
  private static installed(): RuleConstantsDomain { return Installed.need('ruleConstants'); }
}
