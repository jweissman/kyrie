import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { SceneReader } from 'kyr-lang';

// What the corpus's count lowers a work's scripts through (scripts/corpus-words.ts): its files read from root, and the
// shared rules a lowering reads (the scene phrases, the encyclopedia's names) from root where it holds them, else from
// the game's own data, so that a fixture's tiny work lowers by the game's phrases.
export class CorpusReader implements SceneReader {
  static readonly game = resolve(import.meta.dir, '..');
  constructor(private readonly root: string) {}
  resolve(relative: string): string {
    const here = resolve(this.root, relative);
    return existsSync(here) ? here : resolve(CorpusReader.game, relative);
  }
  read(path: string): Promise<string> { return readFile(resolve(this.root, path), 'utf8'); }
}
