import { Port } from './port';

// What the rules ask of the setting's names (OR-7212): an id by its old name, in its family. Given by the setting
// (src/canon/setting-install.ts, through CanonOntology).
export type IdentityFamily = 'abilities' | 'conditions' | 'traits' | 'items' | 'plants' | 'species' | 'classes';
export interface IdentityDomain { resolve(family: IdentityFamily, id: string): string }
export const Identities = new Port<IdentityDomain>('the setting\'s names', 'import src/canon/setting-install at the '
  + 'composition root (bunfig.toml preloads it for every bun run here)');
