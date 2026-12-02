import { Port } from './port';

// What the rules ask of the setting's money (OR-7212): how many of its gold pieces make a coin. Given by the setting
// (src/canon/setting-install.ts, through CanonOntology).
export interface CoinageDomain { scale(): number }
export const Coinage = new Port<CoinageDomain>('the setting\'s coinage', 'import src/canon/setting-install at the '
  + 'composition root (bunfig.toml preloads it for every bun run here)');
