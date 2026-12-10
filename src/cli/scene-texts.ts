import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, MercyPhrases, SceneLowering, SceneModules, Wikilinks, type SceneText, type WikiIndex } from 'kyr-lang';

// An adventure's own Kyr as a tool reads it from its folder (the suggestions' shapes, the corpus's counts): its .kyr as
// written, and its scene scripts (.scene, OR-5630; a person's own, .persona, OR-7445) as the World Kyr they lower to,
// all of them at once.
export class SceneTexts {
  private static library?: MercyPhrases;
  static phrases(root: string): MercyPhrases {
    return this.library ??= MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'),
      'data/rules/scene.mercy');
  }
  // The encyclopedia's names, for a script with a wikilink (SceneModules.namesPath).
  static links(root: string, scenes: readonly SceneText[]): WikiIndex | undefined {
    return scenes.some(s => Wikilinks.has(s.text))
      ? SceneModules.index(readFileSync(join(root, SceneModules.namesPath), 'utf8')) : undefined;
  }
  // The texts of the files named (a manifest's sources), each scene lowered, all of a module's at once; declared: each
  // scene lowered only as far as what it declares (SceneLowering.declarations), for a reader that asks only that (the
  // encyclopedia spec's cast names: a third of the time, the same names in every bundle).
  static files(paths: readonly string[], root: string, declared = false): string[] {
    const scenes = paths.filter(f => SceneModules.is(f)).map(file => ({ file, text: readFileSync(file, 'utf8') }));
    const phrases = this.phrases(root), links = this.links(root, scenes);
    const lowered = !scenes.length ? [] : declared ? SceneLowering.declarations(scenes, phrases, links)
      : SceneLowering.texts(scenes, phrases, links);
    return [...paths.filter(f => f.endsWith('.kyr')).map(f => readFileSync(f, 'utf8')),
      ...lowered.map(m => DeclaredLines.text(m.kyr))];
  }
  // The texts of the folder's Kyr (and Kyr templates, where asked), each scene lowered.
  static read(dir: string, root: string, kyr = /\.kyr$/): string[] {
    return this.folder(dir, root, kyr, (scenes, phrases, links) => SceneLowering.texts(scenes, phrases, links));
  }
  // The same, each scene lowered as far as what it declares (SceneLowering.declarations, OR-8411): all a folder's
  // entities but the difficulties its pages' checks declare (dc_…), for a reader that asks only what it declares.
  static declared(dir: string, root: string): string[] {
    return this.folder(dir, root, /\.kyr$/, (scenes, phrases, links) =>
      SceneLowering.declarations(scenes, phrases, links));
  }
  private static folder(dir: string, root: string, kyr: RegExp, lower: (scenes: SceneText[], phrases: MercyPhrases,
    links?: WikiIndex) => { kyr: string }[]): string[] {
    const files = readdirSync(dir).sort(), own = files.filter(f => kyr.test(f));
    const scenes = files.filter(f => SceneModules.is(f)).map(f => ({ file: join(dir, f),
      text: readFileSync(join(dir, f), 'utf8') }));
    return [...own.map(f => readFileSync(join(dir, f), 'utf8')),
      ...scenes.length ? lower(scenes, this.phrases(root), this.links(root, scenes)).map(m => DeclaredLines.text(m.kyr))
        : []];
  }
}
