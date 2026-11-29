import type { SnapshotStore } from '../../src/session/start-snapshots';

declare const KYRIE_CONTENT: string | undefined;
// The site's worlds made ahead (EngineAhead, OR-2711): the snapshots beside the engine's script, under the content hash
// the build wrote in (SiteBuild.engine). None from a page read from a file, or a build that wrote no hash in.
export class SiteSnapshots implements SnapshotStore {
  private constructor(readonly content: string, private readonly at: string) {}
  static open(): SiteSnapshots | undefined {
    const content = typeof KYRIE_CONTENT === 'string' ? KYRIE_CONTENT : undefined;
    const at = typeof location === 'undefined' ? undefined : location.href;
    return content && at && /^https?:/.test(at) ? new SiteSnapshots(content, at) : undefined;
  }
  async read(key: string): Promise<string | undefined> {
    const r = await fetch(new URL(`snapshots/${key}.json`, this.at));
    return r.ok ? r.text() : undefined;
  }
}
