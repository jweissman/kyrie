import type { ArenaAbility } from 'kyr-lang';
import { Port } from '../ports/port';
import type { Condition } from './catalog-schema';

// What the rules ask of the setting about what can be done and suffered in play (OR-7212): every ability as the fight
// resolves it, whether one is played, and every condition. Given by the setting (src/canon/setting-install.ts,
// through CanonOntology).
export interface RepertoireDomain {
  abilities(): readonly ArenaAbility[];
  playable(id: string): boolean;
  extendable?(id: string): boolean;
  statuses(): Readonly<Record<string, Condition>>;
}
export const Repertoire = new Port<RepertoireDomain>('the setting\'s repertoire', 'boot Kyrie at the '
  + 'composition root (Kyrie.boot: bunfig.toml preloads it for every bun run here)');
