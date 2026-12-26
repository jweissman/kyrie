import type { ArenaAbility } from 'kyr-lang';
import durations from '../../data/catalog/spell-durations.json';
import { Canon } from './canon';
import { CanonRuntime } from './canon-runtime';
import { Identities, type IdentityFamily } from '../rules/identities';
import { CharacterFacts } from '../rules/character-facts';
import { Repertoire } from '../rules/repertoire';
import { Coinage } from '../rules/coinage';
import type { Ancestry, Condition, Skill } from '../rules/catalog-schema';
import type { CompiledBackground } from '../rules/background-catalog';

// The canon's answers to what the rules ask of the setting (OR-7212), each port its own: the names, the character
// facts, the repertoire and the coinage. Given at the composition root by src/canon/setting-install.ts.
export class CanonOntology {
  static resolve(this: void, family: IdentityFamily, id: string): string { return Canon.resolve(family, id); }
  static ancestries(this: void): Readonly<Record<string, Ancestry>> { return Canon.ancestries; }
  static background(this: void, id: string): CompiledBackground | undefined {
    return Object.hasOwn(Canon.backgrounds, id) ? Canon.backgrounds[id] : undefined;
  }
  static backgrounds(this: void): Readonly<Record<string, CompiledBackground>> { return Canon.backgrounds; }
  static skills(this: void): Readonly<Record<string, Skill>> { return Canon.skills; }
  static hitDice(this: void, actor: { raceId: string; level: number }): number { return CanonRuntime.hitDice(actor); }
  static wielded(this: void, raceId: string | undefined, kind: string): string {
    return CanonRuntime.wielded(raceId, kind);
  }
  // A timed condition may be the aftermath of a spell that has no duration of its own.
  private static readonly fixed = new Set([...durations.instantaneous, ...durations.concentration,
    ...durations.permanent]);
  static extendable(this: void, id: string): boolean { return !CanonOntology.fixed.has(id); }
  static playable(this: void, id: string): boolean { return CanonRuntime.playable(id); }
  static statuses(this: void): Readonly<Record<string, Condition>> { return CanonRuntime.statusTable(); }
  static abilities(this: void): readonly ArenaAbility[] { return CanonRuntime.arena(); }
  static scale(this: void): number { return Canon.coinScale; }
  static give(): void {
    Identities.provide(CanonOntology); CharacterFacts.provide(CanonOntology);
    Repertoire.provide(CanonOntology); Coinage.provide(CanonOntology);
  }
}
