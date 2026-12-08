import { DeclarationParses } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { WorldAssembler } from '../../src/world/world-assembler';
import type { Reading } from './walk-timings';

// The owner's gate for the separation of product and platform (7 December, OR-7970): generators hand the bundle
// values, never text. Counted at a world's start on the reference seed: each generated module file's declarations
// written as Kyr, which the bundle parses back, against those handed as values beside it (its .ir.json, ModuleSource).
// A count that may only fall, to none before kyrie-runtime is extracted; then the shape layer, the .ir.json files and
// the transport caches go. 7 December's: 3 738 as text of 10 915, the region's 2 812, each story placed wholly as text.
export class GeneratedText {
  static readonly seed = 's0';
  static async read(): Promise<Reading> {
    const { source } = await WorldAssembler.assemble(this.seed, NodeBundleSource.shared, { origin: 'wanderer' });
    const files = source instanceof OverlayBundleSource ? source.written : new Map<string, string>();
    let text = 0, values = 0, whole = 0;
    for (const [path, kyr] of files) {
      if (!path.endsWith('.kyr') || path.endsWith('.ir.kyr')) { continue; }
      const declared = files.get(`${path}.ir.json`);
      text += DeclarationParses.split(kyr)?.chunks.length ?? 0;
      if (!declared) { whole++; continue; }
      values += (JSON.parse(declared) as { declared?: unknown[] }).declared?.length ?? 0;
    }
    return { value: text, note: `of ${text + values} declarations on ${this.seed}; ${whole} files wholly as text` };
  }
}
if (import.meta.main) { console.log(await GeneratedText.read()); }
