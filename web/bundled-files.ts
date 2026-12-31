import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The authored files' texts (web/bundles.generated.json) as a process of this machine has them: read from its disk as
// it begins. The engine's build for a page has none (ScriptText.apart), and fetches them (AuthoredTexts).
export class BundledFiles {
  static bytes(): Uint8Array | undefined { return readFileSync(join(import.meta.dir, 'bundles.generated.json')); }
}
