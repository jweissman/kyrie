import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, SceneLowering } from 'kyr-lang';

// An adventure's own Kyr as a tool reads it from its folder (the suggestions' shapes, the corpus's counts): its .kyr as
// written, and its scene scripts (.scene, OR-5630) as the World Kyr they lower to, all of them at once.
export class SceneTexts {
  private static library?: MercyPhrases;
  static phrases(root: string): MercyPhrases {
    return this.library ??= MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'),
      'data/rules/scene.mercy');
  }
  // The texts of the files named (a manifest's sources), each scene lowered, all of a module's at once.
  static files(paths: readonly string[], root: string): string[] {
    const scenes = paths.filter(f => f.endsWith('.scene')).map(file => ({ file, text: readFileSync(file, 'utf8') }));
    return [...paths.filter(f => f.endsWith('.kyr')).map(f => readFileSync(f, 'utf8')),
      ...scenes.length ? SceneLowering.texts(scenes, this.phrases(root)).map(m => m.kyr) : []];
  }
  // The texts of the folder's Kyr (and Kyr templates, where asked), each scene lowered.
  static read(dir: string, root: string, kyr = /\.kyr$/): string[] {
    return this.each(dir, root, kyr).map(f => f.text);
  }
  // Each file of the folder's Kyr with its text (OR-5637): a .kyr as written, a scene script as the Kyr it lowers to,
  // all of the folder's scripts at once (their cast and sets are the module's), the name its own.
  static each(dir: string, root: string, kyr = /\.kyr$/): { file: string; text: string }[] {
    const files = readdirSync(dir).sort(), own = files.filter(f => kyr.test(f));
    const scenes = files.filter(f => f.endsWith('.scene')).map(f => ({ file: join(dir, f),
      text: readFileSync(join(dir, f), 'utf8') }));
    const key = scenes.map(s => `${s.file}\u0000${s.text}`).join('\u0001');
    let lowered = this.lowered.get(key);
    if (scenes.length && !lowered) {
      lowered = SceneLowering.texts(scenes, this.phrases(root)).map(m => ({ file: m.file, text: m.kyr }));
      this.lowered.set(key, lowered);
    }
    return [...own.map(f => ({ file: join(dir, f), text: readFileSync(join(dir, f), 'utf8') })), ...lowered ?? []];
  }
  private static readonly lowered = new Map<string, { file: string; text: string }[]>();
}
