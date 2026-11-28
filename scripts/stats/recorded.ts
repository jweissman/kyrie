import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// What the stats page reads, read so that nothing can fail it (the owner, 29 November: "readonly, just last recorded
// values … it shouldn't set anything off"): a file that is missing or will not parse is no reading, a section that
// throws is said to be unreadable, and when a file was recorded is its last commit's day, else its own time.
export class Recorded {
  static readonly root = join(import.meta.dir, '../..');
  static json<T>(path: string | undefined): T | null {
    try {
      if (!path) { return null; }
      const at = path.startsWith('/') ? path : join(this.root, path);
      return existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) as T : null;
    } catch { return null; }
  }
  static text(path: string): string {
    try { return readFileSync(join(this.root, path), 'utf8'); } catch { return ''; }
  }
  private static readonly days = new Map<string, string>();
  // The day a file was last recorded: its last commit unless it has changed since, then its own time.
  static day(path: string): string {
    if (this.days.has(path)) { return this.days.get(path)!; }
    let day = '';
    try {
      const dirty = execSync(`git status --porcelain -- ${path}`, { cwd: this.root, stdio: ['ignore', 'pipe', 'ignore'] })
        .toString().trim();
      day = dirty ? '' : execSync(`git log -1 --format=%cs -- ${path}`, { cwd: this.root,
        stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch { /* No history: the file's own time. */ }
    if (!day) {
      try { day = statSync(join(this.root, path)).mtime.toISOString().slice(0, 10); } catch { day = ''; }
    }
    this.days.set(path, day);
    return day;
  }
  // A section's lines, or a line saying it could not be read, never a throw.
  static safely<T>(what: string, read: () => T, fallback: T): T {
    try { return read(); } catch (e) {
      console.error(`stats: ${what} not read (${e instanceof Error ? e.message.split('\n')[0] : String(e)})`);
      return fallback;
    }
  }
}
