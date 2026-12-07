import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { ModuleParser, ParseCache, type Module, type VocabularyContext } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// The written corpus as the parser reads it (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md): every .kyr of
// data/, read among the canon's kinds and its folder's, as `bin/kyrie lint` and the corpus digest read it (a folder's
// in order, those refused for a kind declared later read again once all have been). Each module is handed on and let
// go, so a census holds its counts, never every tree at once.
export interface CorpusRead {
  file: string; owner: string; family: string; text: string; module?: Module; refused?: string;
}
export class KyrCorpus {
  static readonly root = join(import.meta.dir, '../..');
  // Who writes a file: an adventure, a kit, a situation, a going-on… by its folder under data/ (the family) and the
  // folder beneath it (the owner); a file directly in a family's folder is the family's own.
  static owner(file: string): { family: string; owner: string } {
    const parts = file.split('/'), family = parts[1] ?? '?';
    return { family, owner: parts.length > 3 ? `${family}/${parts[2]}` : family };
  }
  static files(dir: string, ext: RegExp): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? this.files(join(dir, d.name), ext)
      : ext.test(d.name) ? [join(dir, d.name)] : []).sort();
  }
  // Every module, or those under a part of data/ (`data/adventures/leaven`), each handed to `take` as it is read.
  static each(take: (read: CorpusRead) => void, under = 'data'): void {
    const store = ParseCache.store;
    ParseCache.store = undefined;
    try { this.folders(under, take); } finally { ParseCache.store = store; }
  }
  private static folders(under: string, take: (read: CorpusRead) => void): void {
    const folders = new Map<string, string[]>();
    for (const file of this.files(join(this.root, under), /\.kyr$/)) {
      const dir = dirname(file);
      folders.set(dir, [...folders.get(dir) ?? [], file]);
    }
    for (const files of folders.values()) {
      const context = CanonVocabulary.context(), later: string[] = [];
      for (const file of files) {
        const read = this.read(context, file);
        if (read.refused) { later.push(file); } else { take(read); }
      }
      for (const file of later) { take(this.read(context, file)); }
    }
  }
  private static read(context: VocabularyContext, path: string): CorpusRead {
    const file = relative(this.root, path), text = readFileSync(path, 'utf8');
    try {
      return { file, ...this.owner(file), text, module: ModuleParser.parseWithin(context, text) };
    } catch (e) {
      return { file, ...this.owner(file), text, refused: (e as Error).message.split('\n')[0] };
    }
  }
  // A module read from a text alone, among the canon's kinds (a fragment, for the census's own spec).
  static parse(text: string): Module { return ModuleParser.parseWithin(CanonVocabulary.context(), text); }
  static lines(text: string): number { return text.trimEnd().split('\n').length; }
}
