import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';

// An instrument's last reading, kept in a small JSON beside it (the owner, 29 November: `scripts/support stats`, "just
// last recorded values"): an instrument that printed its reading only to a log keeps it here when run as a command,
// what it measures unchanged, so that the stats page (scripts/stats) reads it without running anything. Written by the
// instrument's command alone, never by a spec that calls into it; the file is replaced at each run, with its date and
// the checkout it was measured on. scripts/turn-attribution.ts keeps scripts/turn-attribution.last.json.
export interface Kept<T> { about: string; at: string; sha: string; reading: T }
export class LastReading {
  static path(script: string): string { return script.replace(/\.ts$/, '.last.json'); }
  static keep<T>(script: string, about: string, reading: T): void {
    try {
      const kept: Kept<T> = { about, at: new Date().toISOString(), sha: this.sha(script), reading };
      writeFileSync(this.path(script), `${JSON.stringify(kept, null, 1)}\n`);
    } catch { /* A reading not kept is only not shown. */ }
  }
  static read<T>(script: string): Kept<T> | null {
    try {
      const path = this.path(script);
      return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as Kept<T> : null;
    } catch { return null; }
  }
  // The kept file's path from the checkout's root, for a page to say whence a reading came.
  static named(script: string, root: string): string { return relative(root, this.path(script)); }
  private static sha(script: string): string {
    try {
      return execSync('git rev-parse --short=9 HEAD', { cwd: script.replace(/\/[^/]*$/, ''),
        stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch { return ''; }
  }
}
