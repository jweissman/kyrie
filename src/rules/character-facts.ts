import { Port } from '../ports/port';
import type { Ancestry, Skill } from './catalog-schema';
import type { CompiledBackground } from './background-catalog';

// What the rules ask of the setting about who a character can be (OR-7212): its peoples, backgrounds and skills, a
// creature's Hit Dice, and the kind a people wields of a weapon. Given by the setting (src/canon/setting-install.ts,
// through CanonOntology).
export interface CharacterFactsDomain {
  ancestries(): Readonly<Record<string, Ancestry>>;
  background(id: string): CompiledBackground | undefined;
  backgrounds(): Readonly<Record<string, CompiledBackground>>;
  skills(): Readonly<Record<string, Skill>>;
  hitDice(actor: { raceId: string; level: number }): number;
  wielded(raceId: string | undefined, kind: string): string;
}
export const CharacterFacts = new Port<CharacterFactsDomain>('the setting\'s character facts', 'boot '
  + 'Kyrie at the composition root (Kyrie.boot: bunfig.toml preloads it for every bun run here)');
