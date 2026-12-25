import type { Module } from './module';
import type { MercyPhrases } from './mercy-phrases';
import type { SceneLowered, SceneText } from './scene-lowering';
import type { WikiIndex } from './wikilinks';
import { Caches } from './caches';
import { ParseCache } from './parse-cache';
import { SceneMap } from './scene-map';
import { TextHash } from './text-hash';
import { ModuleSource } from './module-source';
import { KeptFiles } from './kept-files';

// A lowering as it is kept: the files it was lowered from, as their reader gave them, and what they lowered to.
interface Lowered { files: string[]; lowered: SceneLowered }

// A folder's scene scripts lowered, kept by their texts' hash (OR-8072), as a Kyr text's parse is (ParseCache): in the
// process under the caches' budget, and in the parse store between processes, where the process has one. Lowering is
// about 0.25 to 2 s an adventure (most of it the scene grammar's match), and every reader of the scripts had paid it
// again (the whole lint's every module and its scene lint each, a bundle's load, the raise). Kept by what makes it:
// each script's file and words, the phrases it is read through, and the encyclopedia's names its links resolve
// against, and the edition of the language that lowered it. A lowering that fails is never kept. Each reader is given
// its own copy of the arrays, and each lowered module's lines are given SceneMap again, so that what is said of its Kyr
// is said at the script's line.
export class KeptLowerings {
  private static readonly kept = Caches.make<string, Lowered>({ name: 'scene lowerings', layer: 'kyr',
    scope: 'process', weigh: KeptLowerings.weight });
  private static weight(this: void, key: string, value: Lowered): number {
    return Caches.parse(key.length + value.lowered.modules.reduce((n, m) => n + m.kyr.length, 0));
  }
  static of(texts: readonly SceneText[], at: { phrases: MercyPhrases; links?: WikiIndex; kyr?: readonly string[] },
    lower: () => SceneLowered): SceneLowered {
    const key = this.key(texts, at.phrases, at.links, at.kyr);
    const found = this.kept.get(key) ?? ParseCache.store?.get(key) as unknown as Lowered | undefined;
    if (found) {
      this.kept.set(key, found);
      // Kept by the files within the root (KeptFiles): handed back naming the reader's own.
      const kept = KeptFiles.rebased(found.lowered, new Map(found.files.map((f, i) => [f, texts[i]!.file])));
      this.mapped(kept, texts); return this.copy(kept);
    }
    const lowered = lower(), made: Lowered = { files: texts.map(t => t.file), lowered };
    this.kept.set(key, made);
    ParseCache.store?.set(key, made as unknown as Module);
    return this.copy(lowered);
  }
  private static key(texts: readonly SceneText[], phrases: MercyPhrases, links?: WikiIndex,
    kyr: readonly string[] = []): string {
    const written = TextHash.of(texts.map(t => `${KeptFiles.within(t.file)}\u0000${t.text}`).join('\u0001'));
    // And the edition of the language that lowered it (ParseStorage.edition): a change to the dialect's code lowers
    // every script afresh, never handed a module the old code made (the dialect's slices changed what a script
    // lowers to).
    // And how its head's values are written (ModuleSource.asText: as their Kyr, for the differential harness).
    return `\u0003scene:${ParseCache.store?.edition ?? ''}:${written}:${phrases.key}:${ModuleSource.asText ? 't' : ''}:`
      + `${links ? TextHash.of(JSON.stringify([...links])) : ''}`
      // And the module's Kyr whose people the scripts name (SceneNames.of).
      + `${kyr.length ? `:${TextHash.of(kyr.join('\u0001'))}` : ''}`;
  }
  private static mapped(kept: SceneLowered, texts: readonly SceneText[]): void {
    kept.modules.forEach((m, i) => { SceneMap.keep(m.kyr, m.file, m.map, texts[i]?.text ?? ''); });
  }
  private static copy(kept: SceneLowered): SceneLowered {
    return { modules: kept.modules.map(m => ({ ...m })), seams: kept.seams.map(s => ({ ...s })),
      shut: kept.shut.map(s => ({ ...s })),
      counts: { ...kept.counts, pages: { ...kept.counts.pages } }, origins: { ...kept.origins } };
  }
}
