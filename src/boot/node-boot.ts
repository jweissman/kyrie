import { AsyncLocalStorage } from 'node:async_hooks';
import { Kyrie, type KyrieBoot } from '../Kyrie';
import type { InstalledDomain } from '../ports/installed';
import { FantasyLives } from '../campaign/fantasy-lives';
import { HeadDrafts } from '../campaign/head-drafts';
import { HeadsFile } from '../campaign/heads-file';
import { ParseStore } from '../campaign/parse-store';
import { Composition } from '../world/compose/composition';
import { ScreenReadings } from '../world/screen-readings';

// Kyrie booted where Node or Bun runs the engine (the terminal, the tools and scripts, the specs): an installation
// carried along each asynchronous operation through its awaits, so two campaigns under two installations may be
// under way at once, each asking its own (src/ports/installed.ts); and what is parsed kept on disk between processes
// (ParseStore), unless KYRIE_PARSE_STORE=0. The page's worker has neither (web/engine/worker-boot.ts). And the
// setting's realiser given the runtime (Composition.realiser, OR-8593), and its lives (FantasyLives, DR-642), as every
// root's boot gives them. And the
// adventures' heads as made for this tree (HeadsFile, OR-9541).
export class NodeBoot {
  static boot(o: KyrieBoot = {}): typeof Kyrie {
    HeadDrafts.built ??= new HeadsFile();
    return Kyrie.boot({ realiser: Composition.realiser, readings: ScreenReadings.given,
      lives: FantasyLives.domain,
      carrier: new AsyncLocalStorage<InstalledDomain>(),
      store: NodeBoot.store, ...o });
  }
  private static store(this: void): ParseStore | undefined { return ParseStore.open(); }
}
