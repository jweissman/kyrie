import { BattleRoll } from '../../src/battle-roll';
import { CanonRuntime } from '../../src/canon/canon-runtime';

declare const KYRIE_ABILITIES: string | undefined;

// The catalog's abilities as this engine's build lowered them, each found sound there (SiteBuild.engine): a page lowers
// none, and looks at none (OR-13225). A spec's worker, which no build made, has none, and lowers its own.
export class WorkerAbilities {
  static given(): void {
    if (typeof KYRIE_ABILITIES !== 'string') { return; }
    CanonRuntime.built = WorkerAbilities.read; BattleRoll.built = true;
  }
  private static read(this: void): ReturnType<typeof CanonRuntime.arena> {
    return JSON.parse(KYRIE_ABILITIES!) as ReturnType<typeof CanonRuntime.arena>;
  }
}
