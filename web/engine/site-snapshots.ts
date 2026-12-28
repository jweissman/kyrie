import type { SnapshotStore } from '../../src/session/start-snapshots';
import type { CountryStore } from '../../src/campaign/country-cache';
import type { Handed } from '../../src/creation/protocol';

declare const KYRIE_CONTENT: string | undefined;
// The site's worlds made ahead (EngineAhead, OR-2711): the snapshots beside the engine's script, under the content hash
// the build wrote in (SiteBuild.engine). None from a page read from a file, or a build that wrote no hash in. And the
// countries kept beside them (CountryCache's store, read only), for a life made at creation to come into.
export class SiteSnapshots implements SnapshotStore, CountryStore {
  private constructor(readonly content: string, private readonly at: string) {}
  static open(): SiteSnapshots | undefined {
    const content = typeof KYRIE_CONTENT === 'string' ? KYRIE_CONTENT : undefined;
    const at = typeof location === 'undefined' ? undefined : location.href;
    return content && at && /^https?:/.test(at) ? new SiteSnapshots(content, at) : undefined;
  }
  // What was fetched ahead of its asking (preload), read at once: a kept country's drawing, its kits' placing and its
  // writings are read synchronously (CountryStore.readNow), so they are fetched while a life is made.
  private readonly held = new Map<string, string>();
  async read(key: string): Promise<string | undefined> {
    const held = this.held.get(key) ?? await this.handed(key);
    if (held !== undefined) { return held; }
    const r = await this.file(key);
    return r.ok ? r.text() : undefined;
  }
  // The file as it comes, to be handed to the engine's worker by the page (KeptStart), which has no use for its text.
  async bytes(key: string): Promise<ArrayBuffer | undefined> {
    const r = await this.file(key);
    return r.ok ? r.arrayBuffer() : undefined;
  }
  private file(key: string): Promise<Response> { return fetch(new URL(`snapshots/${key}.json`, this.at)); }
  // A file the page fetches for this worker, from the moment that it says so: waited for by whoever reads it, once, and
  // not fetched a second time; fetched here where the page's did not come.
  private coming?: PromiseWithResolvers<ArrayBuffer | undefined> & { key: string } | undefined;
  given({ given, coming, bytes }: Handed): void {
    if (coming) { this.coming = { key: given, ...Promise.withResolvers<ArrayBuffer | undefined>() }; }
    else if (this.coming?.key === given) { this.coming.resolve(bytes); }
  }
  private async handed(key: string): Promise<string | undefined> {
    const { coming } = this;
    if (coming?.key !== key) { return undefined; }
    const bytes = await coming.promise;
    if (this.coming === coming) { this.coming = undefined; }
    return bytes && new TextDecoder().decode(bytes);
  }
  readNow(key: string): string | undefined { return this.held.get(key); }
  // Each key fetched once: one asked again while it is fetched waits for the same fetch.
  private readonly fetching = new Map<string, Promise<void>>();
  // Asked for a life made otherwise than the start handed over, whose bytes are let go and not held while the page
  // lives (whoever waits for them fetches the file here).
  async preload(keys: readonly string[]): Promise<void> {
    if (keys.length) { this.coming?.resolve(undefined); this.coming = undefined; }
    await Promise.all(keys.map(k => {
      let fetching = this.fetching.get(k);
      if (!fetching) { fetching = this.fetched(k); this.fetching.set(k, fetching); }
      return fetching;
    }));
  }
  private async fetched(key: string): Promise<void> {
    const text = await this.read(key).catch(() => undefined);
    if (text !== undefined) { this.held.set(key, text); }
  }
}
