import { MercyPhrases } from './mercy-phrases';
import { SceneLowering } from './scene-lowering';
import { Wikilinks, type WikiIndex } from './wikilinks';
import { Caches } from './caches';
import { BuildingRecords } from './building-records';

// A module's own files, a scene script (.scene, OR-5630) read as the World Kyr it lowers to: every .scene of the module
// lowered at once (its cast and sets are the module's), by the phrases the shared rules give (data/rules/scene.mercy,
// read through whatever source the module is read from, as the rules are). A .kyr is read as written, but for its
// wikilinks (OR-7300): each `[[label|Entry]]` in it resolved against the encyclopedia's names, or the module failed at
// its line, as a scene's are; and a building's record (.json, DR-665) is read as the places and ways it says. Every
// reader of a module's sources goes through here (its loading, its people's names, its composition, the canon's), so
// that none reads a script as Kyr.
export interface SceneReader { read(path: string): Promise<string>; resolve(relative: string): string }
export class SceneModules {
  static readonly phrasesPath = 'data/rules/scene.mercy';
  private static readonly libraries = Caches.make<string, MercyPhrases>({ name: 'scene phrases', layer: 'kyr',
    scope: 'process', weigh: SceneModules.weight });
  private static weight(this: void, text: string): number { return Caches.parse(text.length); }
  // A scene script, or a person's own file (.persona, OR-7445), which is read as one.
  static is(path: string): boolean { return path.endsWith('.scene') || path.endsWith('.persona'); }
  // The texts of the files named (paths as read), each a scene lowered to Kyr.
  static async texts(paths: readonly string[], source: SceneReader): Promise<string[]> {
    return this.lower(paths, await Promise.all(paths.map(p => source.read(p))), source);
  }
  static async lower(paths: readonly string[], read: readonly string[], source: SceneReader): Promise<string[]> {
    const texts = paths.map((p, i) => BuildingRecords.is(p) ? BuildingRecords.kyr(read[i]!) : read[i]!);
    const linked = await this.linked(paths, texts, source);
    const scenes = paths.flatMap((p, i) => this.is(p) ? [{ file: p, text: linked[i]!, i }] : []);
    if (!scenes.length) { return linked; }
    // Its Kyr beside them: the people, places and things it declares are named by the scripts too (SceneNames.of).
    const own = paths.flatMap((p, i) => this.is(p) ? [] : [linked[i]!]);
    // KeptLowerings owns the single budgeted copy and keys it on the phrases and book as well as the scripts.
    const links = scenes.some(s => Wikilinks.has(s.text)) ? await this.links(source) : undefined;
    const kyr = SceneLowering.texts(scenes, await this.phrases(source), links, own);
    const out = [...linked];
    scenes.forEach((s, j) => { out[s.i] = kyr[j]!.kyr; });
    return out;
  }
  // Where each declaration a module's scripts lower to was written (SceneLowering's origins: a page's line, a choice's,
  // a sighting's, a way's shut), by its id in the module: what a told line names as its source, `opening.scene:336`.
  static async origins(paths: readonly string[], source: SceneReader): Promise<Record<string, string>> {
    const texts = await Promise.all(paths.map(p => source.read(p))), linked = await this.linked(paths, texts, source);
    const scenes = paths.flatMap((p, i) => this.is(p) ? [{ file: p, text: linked[i]! }] : []);
    if (!scenes.length) { return {}; }
    const own = paths.flatMap((p, i) => this.is(p) ? []
      : [BuildingRecords.is(p) ? BuildingRecords.kyr(linked[i]!) : linked[i]!]);
    const links = scenes.some(s => Wikilinks.has(s.text)) ? await this.links(source) : undefined;
    const { origins } = SceneLowering.lower(scenes, await this.phrases(source), links, own);
    return Object.fromEntries(Object.entries(origins).map(([id, o]) => [id, `${o.file.split('/').at(-1)}:${o.line}`]));
  }
  // The module's Kyr with its wikilinks resolved (OR-7300); the names read only where a .kyr holds one.
  private static async linked(paths: readonly string[], texts: readonly string[],
    source: SceneReader): Promise<string[]> {
    const at = paths.flatMap((p, i) => !this.is(p) && Wikilinks.has(texts[i]!) ? [i] : []);
    if (!at.length) { return [...texts]; }
    const index = await this.links(source), out = [...texts];
    for (const i of at) { out[i] = Wikilinks.lines(texts[i]!, index, paths[i]!); }
    return out;
  }
  // The encyclopedia's names a wikilink is resolved against (data/rules/encyclopedia-names.json, written by
  // scripts/encyclopedia-names.ts), read only where a script has one.
  static readonly namesPath = 'data/rules/encyclopedia-names.json';
  static async links(source: SceneReader): Promise<WikiIndex> {
    return this.index(await source.read(source.resolve(this.namesPath)));
  }
  static index(text: string): WikiIndex {
    return new Map(Object.entries((JSON.parse(text) as { names: Record<string, string> }).names));
  }
  static async phrases(source: SceneReader): Promise<MercyPhrases> {
    const text = await source.read(source.resolve(this.phrasesPath));
    let library = this.libraries.get(text);
    if (!library) { library = MercyPhrases.library(text, this.phrasesPath); this.libraries.set(text, library); }
    return library;
  }
}
