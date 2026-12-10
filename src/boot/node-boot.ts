import { AsyncLocalStorage } from 'node:async_hooks';
import { Kyrie, type KyrieBoot } from '../Kyrie';
import type { InstalledDomain } from '../ports/installed';
import { ParseStore } from '../campaign/parse-store';

// Kyrie booted where Node or Bun runs the engine (the terminal, the tools and scripts, the specs): an installation
// carried along each asynchronous operation through its awaits, so two campaigns under two installations may be
// under way at once, each asking its own (src/ports/installed.ts); and what is parsed kept on disk between processes
// (ParseStore), unless KYRIE_PARSE_STORE=0. The page's worker has neither (web/engine/worker-boot.ts).
export class NodeBoot {
  static boot(o: KyrieBoot = {}): typeof Kyrie {
    return Kyrie.boot({ carrier: new AsyncLocalStorage<InstalledDomain>(), store: NodeBoot.store, ...o });
  }
  private static store(this: void): ParseStore | undefined { return ParseStore.open(); }
}
