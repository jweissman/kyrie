import { NodeBundleSource } from '../../campaign/node-bundle-source';
import type { BundleSource } from '../../campaign/bundle-source';

// The ruling's two files, held in memory under a path no file has; every other read is the installation's own.
export class RulingSource implements BundleSource {
  private readonly files: Map<string, string>;
  readonly path: string;
  constructor(key: string, kyr: string) {
    const dir = `/kyrie-rulings/${key}/`;
    this.path = dir + 'ruling.json';
    this.files = new Map([[this.path, JSON.stringify({ version: 1, source: 'ruling.kyr', rules: ['world'],
      globals: ['party'] })], [dir + 'ruling.kyr', kyr]]);
  }
  resolve(relative: string, from?: string): string { return NodeBundleSource.shared.resolve(relative, from); }
  identity(path: string): string | undefined { return NodeBundleSource.shared.identity(path); }
  read(path: string): Promise<string> {
    const held = this.files.get(path);
    return held === undefined ? NodeBundleSource.shared.read(path) : Promise.resolve(held);
  }
}
