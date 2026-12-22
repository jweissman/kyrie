import { AsyncLocalStorage } from 'node:async_hooks';
import { plugin } from 'bun';
import type { InstalledDomain } from '../../src/ports/installed';

// Kyrie booted with the fantasy rules and no campaign (test/alone.bunfig.toml, `bun run test:combat`): what the rules
// and the fights are proved on alone. A spec that comes to load a file of src/campaign fails by its name.
class Alone {
  static setup(this: void, build: Parameters<Parameters<typeof plugin>[0]['setup']>[0]): void {
    build.onLoad({ filter: /\/src\/campaign\/.*\.ts$/ }, Alone.refuse);
  }
  private static refuse(this: void, { path }: { path: string }): never {
    throw new Error(`The rules and the fights stand without the campaign, and this loads ${path}`);
  }
}
void plugin({ name: 'alone', setup: Alone.setup });
const { Kyrie } = await import('../../src/Kyrie');
Kyrie.boot({ carrier: new AsyncLocalStorage<InstalledDomain>() });
