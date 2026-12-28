import { existsSync } from 'node:fs';
import { join } from 'node:path';

// The first thing any file run here is asked (bunfig.toml's preload, before Kyrie is booted): whether this checkout has
// the files its code loads and no commit holds (scripts/generated-outputs.json). `bun install` makes them, and passes
// over them where it finds nothing new to install, and a boot without them had ended in a module not found, the script
// that makes them too (Lot Forty-One's friction, OR-13250).
export class MadeFirst {
  static wanting(root: string): string | undefined {
    return existsSync(join(root, 'data/generation/formulas.generated.json')) ? undefined
      : 'This checkout has not made its generated files yet. Make them, and run this again:\n  bash scripts/bootstrap-artifacts.sh';
  }
}
const wanting = MadeFirst.wanting(join(import.meta.dir, '../..'));
if (wanting) { console.error(wanting); process.exit(1); }
