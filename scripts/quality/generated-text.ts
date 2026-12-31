import '../../src/boot/preload';
import { DeclarationParses } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { WorldAssembler } from '../../src/world/world-assembler';
import type { Reading } from './walk-timings';

// The owner's gate for the separation of product and platform (7 December, OR-7970): generators hand the bundle
// values, never text. Counted at a world's start on the reference seed: each generated module file's declarations
// written as Kyr, which the bundle parses back, against those handed as values beside it (its .ir.json, ModuleSource).
// A count that may only fall. 7 December's: 3 738 as text of 10 915, the region's 2 812, each story placed wholly as
// text. What is left is text by design (placed), one on every seed looked at; test/generated-text holds a country with
// the reference town and one without to that, which this one seed did not see: the career, the first aims and a
// teacher's lessons were text on a1 while s0 read 4 (26 December).
export class GeneratedText {
  static readonly seed = 's0';
  // Text by design: a riddle and a trouble's situation keep where they were written, for their records
  // (SemanticRecords.span, DeclarationParses.placedAt), and a value was written nowhere.
  static readonly placed: ReadonlySet<string> = new Set(['Riddle', 'Situation']);
  static async read(): Promise<Reading> {
    const { text, values, whole } = await this.handed(this.seed), kept = text.filter(k => this.placed.has(k)).length;
    return { value: text.length, note: `of ${text.length + values} declarations on ${this.seed}; ${kept} by design (a `
      + `riddle or a situation keeps where it was written, for its record); ${whole} files wholly as text` };
  }
  // The declarations a world's start hands over as text, each by the word it begins with, and how many as values.
  static async handed(seed: string): Promise<{ text: string[]; values: number; whole: number }> {
    const { source } = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'wanderer' });
    const files = source instanceof OverlayBundleSource ? source.written : new Map<string, string>();
    const text: string[] = [];
    let values = 0, whole = 0;
    for (const [path, kyr] of files) {
      if (!path.endsWith('.kyr') || path.endsWith('.ir.kyr')) { continue; }
      const declared = files.get(`${path}.ir.json`);
      text.push(...DeclarationParses.split(kyr)?.chunks.map(c => /\w+/.exec(c.text)?.[0] ?? '') ?? []);
      if (!declared) { whole++; continue; }
      values += (JSON.parse(declared) as { declared?: unknown[] }).declared?.length ?? 0;
    }
    return { text, values, whole };
  }
}
if (import.meta.main) { console.log(await GeneratedText.read()); }
