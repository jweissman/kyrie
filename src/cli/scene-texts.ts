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
  // The texts of the folder's Kyr (and Kyr templates, where asked), each scene lowered.
  static read(dir: string, root: string, kyr = /\.kyr$/): string[] {
    const files = readdirSync(dir).sort(), own = files.filter(f => kyr.test(f));
    const scenes = files.filter(f => f.endsWith('.scene')).map(f => ({ file: join(dir, f),
      text: readFileSync(join(dir, f), 'utf8') }));
    return [...own.map(f => readFileSync(join(dir, f), 'utf8')),
      ...scenes.length ? SceneLowering.texts(scenes, this.phrases(root)).map(m => m.kyr) : []];
  }
}
