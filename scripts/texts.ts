import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// A file's text, read once where a run asks many censuses of one tree: `ratchets.ts update` read 9,700 files 42,900
// times, half of its time (28 December). Kept only after keep(), so that a spec that writes a file reads it again.
export class Texts {
  private static kept?: Map<string, string>;
  static keep(): void { this.kept ??= new Map(); }
  static read(file: string): string {
    if (!this.kept) { return readFileSync(file, 'utf8'); }
    const at = resolve(file), had = this.kept.get(at);
    if (had !== undefined) { return had; }
    const text = readFileSync(at, 'utf8');
    this.kept.set(at, text);
    return text;
  }
}
