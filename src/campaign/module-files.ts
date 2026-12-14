import { SceneModules } from 'kyr-lang';
import type { BundleSource } from './bundle-source';
import type { BundleManifest } from './module-bundle';

export class ModuleFiles {
  static async read(at: {
    manifest: BundleManifest; path: string; source: BundleSource; situations: string[]; rules: string[];
  }): Promise<string[]> {
    const { manifest, path, source, situations, rules } = at;
    const settled = await Promise.allSettled([...situations, ...rules, manifest.generation?.tables,
      manifest.generation?.templates].map((p, i) => !p ? Promise.resolve('{}')
      : source.read(i < situations.length + rules.length ? p : source.resolve(p, path))));
    const texts = settled.map(result => {
      if (result.status === 'rejected') { throw result.reason; }
      return result.value;
    });
    // A module's own scene scripts read as the World Kyr they lower to (SceneSources).
    const own = await SceneModules.lower(situations, texts.slice(0, situations.length), source);
    return [...own, ...texts.slice(situations.length)];
  }
  // A module's own files lowered as its loading lowers them, without the rest: what a journey's preparing reads ahead.
  static async scenes(situations: string[], source: BundleSource): Promise<string[]> {
    return SceneModules.lower(situations, await Promise.all(situations.map(f => source.read(f))), source);
  }
}
