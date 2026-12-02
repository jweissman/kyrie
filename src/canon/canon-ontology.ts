import type { ArenaAbility } from 'kyr-lang';
import { Canon } from './canon';
import { CanonRuntime } from './canon-runtime';
import type { OntologyDomain, OntologyFamily } from '../rules/ontology';
import type { Ancestry, Condition, Skill } from '../rules/catalog-schema';
import type { CompiledBackground } from '../rules/background-catalog';

// The canon's answers to what the rules ask of the setting's ontology (src/rules/ontology.ts, OR-7212), given at the
// composition root by src/canon/setting-install.ts.
export class CanonOntology {
  static resolve(this: void, family: OntologyFamily, id: string): string { return Canon.resolve(family, id); }
  static ancestries(this: void): Readonly<Record<string, Ancestry>> { return Canon.ancestries; }
  static background(this: void, id: string): CompiledBackground | undefined {
    return Object.hasOwn(Canon.backgrounds, id) ? Canon.backgrounds[id] : undefined;
  }
  static skills(this: void): Readonly<Record<string, Skill>> { return Canon.skills; }
  static coinScale(this: void): number { return Canon.coinScale; }
  static hitDice(this: void, actor: { raceId: string; level: number }): number { return CanonRuntime.hitDice(actor); }
  static wielded(this: void, raceId: string | undefined, kind: string): string {
    return CanonRuntime.wielded(raceId, kind);
  }
  static playable(this: void, id: string): boolean { return CanonRuntime.playable(id); }
  static statuses(this: void): Readonly<Record<string, Condition>> { return CanonRuntime.statusTable(); }
  static abilities(this: void): readonly ArenaAbility[] { return CanonRuntime.arena(); }
  static readonly domain: OntologyDomain = CanonOntology;
}
