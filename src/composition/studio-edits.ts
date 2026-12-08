import type { BundleSource } from '../campaign/bundle-source';

// A source with files edited (by their paths as the base resolves them) read as edited, and every other as the base
// reads it (the minimal Studio's replay, OR-8136): a source of its own, since what is loaded is kept per source.
export class StudioEdits implements BundleSource {
  private readonly texts: Map<string, string>;
  constructor(private readonly base: BundleSource, edited: Readonly<Record<string, string>>) {
    this.texts = new Map(Object.entries(edited).map(([p, t]) => [base.resolve(p), t]));
  }
  read(path: string): Promise<string> {
    const text = this.texts.get(this.base.resolve(path));
    return text === undefined ? this.base.read(path) : Promise.resolve(text);
  }
  resolve(relative: string, from?: string): string { return this.base.resolve(relative, from); }
  identity(path: string): string | undefined { return this.base.identity?.(path); }
}
