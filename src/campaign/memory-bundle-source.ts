import { BundlePaths, type BundleSource } from './bundle-source';

// Bundled text files keyed by normalized relative path, for browsers and other filesystem-free hosts.
type Text = string | (() => string);
export class MemoryBundleSource implements BundleSource {
  private files: Map<string, Text>;
  constructor(files: Record<string, Text>) {
    this.files = new Map(Object.entries(files).map(([path, text]) => [BundlePaths.normalize(path), text]));
  }
  get paths(): string[] { return [...this.files.keys()]; }
  resolve(relative: string, from?: string): string {
    return BundlePaths.normalize(from && !relative.startsWith('/') ? `${BundlePaths.dirname(from)}/${relative}` : relative);
  }
  async read(path: string): Promise<string> {
    const key = BundlePaths.normalize(path), value = this.files.get(key);
    if (value === undefined) { throw new Error(`Missing bundled file ${path}`); }
    if (typeof value === 'string') { return value; }
    const text = value();
    this.files.set(key, text);
    return text;
  }
}
