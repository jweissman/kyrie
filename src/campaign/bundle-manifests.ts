import { SceneModules, SceneScript, SceneSockets } from 'kyr-lang';
import type { BundleManifest } from './module-bundle';
import type { BundleSource } from './bundle-source';

// A module's manifest, read from where it is written: its module.json; or, for a situation of the library written as
// a script (a brick: OR-11104), the script's own front matter, so that a brick is one file. What it is bound to there
// (SceneSockets) are its roles, the first of its places the one it stands at; `rules: core, conflict` names the shared
// rules it is played by, the kernel's own where it names none.
export class BundleManifests {
  static async read(path: string, source: BundleSource): Promise<BundleManifest> {
    return this.of(await source.read(path), path);
  }
  static of(text: string, path: string): BundleManifest {
    return SceneModules.is(path) ? this.scene(text, path) : JSON.parse(text) as BundleManifest;
  }
  private static scene(text: string, path: string): BundleManifest {
    const { front } = SceneScript.read(text, path), sockets = SceneSockets.of(front.bound).filter(s => !s.any);
    const optional = sockets.filter(s => s.optional).map(s => s.id), at = SceneSockets.place(sockets);
    return { version: 1, source: path.split('/').at(-1)!, rules: front.rules ? SceneSockets.list(front.rules) : ['core'],
      globals: ['party'], imports: ['party', ...sockets.map(s => s.id)], ...optional.length ? { optional } : {},
      ...at ? { at } : {}, roles: { party: { type: 'group' }, ...Object.fromEntries(sockets.map(s =>
        [s.id, { type: s.type, ...s.never ? { conditions: [`not ${s.never}(${s.id})`] } : {} }])) }, ...front.unclocked ? { unclocked: front.unclocked } : {},
      ...SceneSockets.brick(front) ?? {} };
  }
}
