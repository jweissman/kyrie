import { createHash } from 'node:crypto';
import type { FileStore, StoredFile } from './file-store';
import type { Shared, Sharing } from './play-shares';

export interface FilesHeld { files: number; bytes: number; links: number; removed: number }

// What a narrator hands over, kept in a store of files (the owner, 30 December: "Would be nice to see character
// sheets/maps get transmitted"; OR-14003): a page to a link, opened from anywhere for a week, and taken back when its
// room closes. When each ends is in its name, and its room there as a digest, so that nothing else need be kept, and a
// server begun again takes back what the last one gave.
export class PlayFiles implements Sharing {
  static readonly week = 7 * 24 * 60 * 60;
  // Ten thousand million bytes are free ("free up to 10g … clean things up if we're getting close to that"): past
  // `most` the oldest pages go, whatever time they had, until `least` is left.
  static readonly most = 8_000_000_000;
  static readonly least = 6_000_000_000;
  static readonly hourly = 60;
  private static readonly root = 'shares/';
  private readonly given = new Map<string, { at: number; key: string; shared: Shared }[]>();
  private swept = 0;
  constructor(private readonly store: Pick<FileStore, 'put' | 'link' | 'list' | 'remove'>,
    private readonly now: () => number = Date.now, private readonly log: (held: FilesHeld) => void = () => undefined,
    private readonly room = { most: PlayFiles.most, least: PlayFiles.least }) {}

  async create(sessionId: string, html: string): Promise<Shared> {
    const now = this.now(), hour = now - 60 * 60 * 1000, key = createHash('sha256').update(html).digest('hex');
    const given = (this.given.get(sessionId) ?? []).filter(g => g.at > hour), same = given.find(g => g.key === key);
    // The same page asked for again within the hour is the same link.
    if (same) { return same.shared; }
    if (given.length >= PlayFiles.hourly) { throw new Error('Share limit reached; wait an hour'); }
    if (this.swept < hour) { await this.sweep(); }
    const ends = Math.floor(now / 1000) + PlayFiles.week;
    const name = `${PlayFiles.of(sessionId)}${ends}-${crypto.randomUUID().replaceAll('-', '')}.html`;
    await this.store.put(name, html, 'text/html; charset=utf-8');
    const shared = { url: await this.store.link(name, PlayFiles.week), expiresAt: new Date(ends * 1000).toISOString(),
      note: 'Anyone with the link can read this snapshot, from anywhere, until it expires or the room closes.' };
    this.given.set(sessionId, [...given, { at: now, key, shared }]);
    return shared;
  }
  // Nothing of it is served here.
  read(): undefined { return undefined; }
  async revoke(sessionId: string): Promise<void> {
    this.given.delete(sessionId);
    await this.removed(await this.store.list(PlayFiles.of(sessionId)));
  }
  // Every link past its time, and the oldest beyond them where the store is filling. Only pages this has put there are
  // ever removed, but whatever else is in the bucket is counted.
  async sweep(): Promise<FilesHeld> {
    this.swept = this.now();
    const all = await this.store.list(), now = this.now() / 1000;
    const ours = all.filter(f => PlayFiles.ends(f)).sort((a, b) => PlayFiles.ends(a) - PlayFiles.ends(b));
    const gone = ours.filter(f => PlayFiles.ends(f) <= now), live = ours.slice(gone.length);
    let bytes = PlayFiles.sum(all) - PlayFiles.sum(gone);
    if (bytes > this.room.most) {
      while (live.length && bytes > this.room.least) { const f = live.shift()!; gone.push(f); bytes -= f.bytes; }
    }
    await this.removed(gone);
    const held = { files: all.length - gone.length, bytes, links: live.length, removed: gone.length };
    this.log(held);
    return held;
  }
  static said({ files, bytes, links, removed }: FilesHeld): string {
    const size = bytes < 1e6 ? `${Math.ceil(bytes / 1e3)} kB` : bytes < 1e9 ? `${(bytes / 1e6).toFixed(1)} MB`
      : `${(bytes / 1e9).toFixed(2)} GB`;
    return `${files} files, ${size} of the 10 GB that are free (${(bytes / 1e8).toFixed(1)}%), ${links} of them links `
      + `still open; ${removed} removed just now.`;
  }
  private static sum(files: StoredFile[]): number { return files.reduce((n, f) => n + f.bytes, 0); }
  private async removed(files: StoredFile[]): Promise<void> {
    for (let i = 0; i < files.length; i += 8) {
      await Promise.all(files.slice(i, i + 8).map(f => this.store.remove(f)));
    }
  }
  private static of(sessionId: string): string {
    return `${this.root}${createHash('sha256').update(sessionId).digest('hex').slice(0, 24)}/`;
  }
  // The second a page of ours ends, by its name; none for a file that is not ours.
  private static ends({ name }: StoredFile): number {
    return Number(/^shares\/[0-9a-f]{24}\/(\d+)-/.exec(name)?.[1] ?? 0);
  }
}
