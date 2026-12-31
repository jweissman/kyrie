export interface Shared { url: string; expiresAt: string; note: string }
// Where a page handed over is put: this server's memory, or a store of files (PlayFiles).
export interface Sharing {
  create(sessionId: string, html: string): Shared | Promise<Shared>;
  read(id: string): string | undefined;
  revoke(sessionId: string): void | Promise<void>;
}

// Kept in memory and served by this server, an hour, where the machine has no store of files.
export class PlayShares implements Sharing {
  static escape(text: string | number): string {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  private readonly held = new Map<string, { sessionId: string; html: string; expires: number; bytes: number }>();
  private bytes = 0;
  private readonly origin: string;
  constructor(base: string, private readonly now: () => number = Date.now) {
    const url = new URL(base);
    if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
      || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('Share base must be an HTTPS origin (or loopback HTTP origin)');
    }
    this.origin = url.origin;
  }
  create(sessionId: string, html: string) {
    const now = this.now();
    for (const [id, share] of this.held) { if (share.expires <= now) { this.remove(id); } }
    if (this.held.size >= 32) { throw new Error('Share limit reached; wait for links to expire'); }
    const bytes = Buffer.byteLength(html);
    if (this.bytes + bytes > 16_000_000) { throw new Error('Share limit reached; wait for links to expire'); }
    const id = crypto.randomUUID().replaceAll('-', ''), expires = now + 60 * 60 * 1000;
    this.held.set(id, { sessionId, html, expires, bytes });
    this.bytes += bytes;
    return { url: `${this.origin}/share/${id}`, expiresAt: new Date(expires).toISOString(),
      note: 'Anyone with the link can read this snapshot. It also expires when the server restarts or room closes.' };
  }
  read(id: string): string | undefined {
    const share = this.held.get(id);
    if (!share) { return undefined; }
    if (share.expires <= this.now()) { this.remove(id); return undefined; }
    return share.html;
  }
  revoke(sessionId: string): void {
    for (const [id, share] of this.held) { if (share.sessionId === sessionId) { this.remove(id); } }
  }
  private remove(id: string): void {
    const share = this.held.get(id);
    if (share) { this.bytes -= share.bytes; this.held.delete(id); }
  }
}
