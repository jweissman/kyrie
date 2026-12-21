import { spawnSync } from 'node:child_process';

// How many existing specs were edited alongside a content change? Count files, not
// individual assertions. A new proof is welcome and costs no existing spec.
// This is co-editing, not the number of failures a trial in CI exposed.
type Edit = { sha: string; changed: number; pins: number; added: number; mixed: boolean };
export class ChangeCost {
  static edits(log: string): Edit[] {
    const edits: Edit[] = [];
    for (const commit of log.split(/^@/m).slice(1)) {
      const [sha, ...files] = commit.trim().split('\n');
      let content = false, mixed = false, added = 0, changed = 0, pins = 0;
      for (const file of files) {
        const [status, path] = file.split('\t');
        if (!path) { continue; }
        if (/^data\/.*\.(?:kyrt?|scene|persona|mercy|json)$/.test(path)) { content = true; }
        if (/^(?:src|web|packages)\//.test(path)) { mixed = true; }
        if (!/\.test\.tsx?$/.test(path)) { continue; }
        if (status === 'A') { added++; continue; }
        changed++;
        if (/\.pin\.test\.tsx?$/.test(path)) { pins++; }
      }
      if (content) { edits.push({ sha: sha!, changed, pins, added, mixed }); }
    }
    return edits;
  }
  static read(root: string): Edit[] {
    // Bounded on a full checkout. A shallow checkout cannot distinguish a first commit from an addition.
    const log = spawnSync('git', ['-C', root, 'log', '--first-parent', '--min-parents=1', '-200', '--no-renames', '--name-status',
      '--format=@%H', 'HEAD'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    if (log.status !== 0) { return []; }
    return this.edits(log.stdout);
  }
  private static window(rows: Edit[]) {
    const moved = rows.reduce((sum, e) => sum + e.changed, 0);
    const pins = rows.reduce((sum, e) => sum + e.pins, 0);
    return `${moved} existing specs (including ${pins} ${pins === 1 ? 'pin' : 'pins'}) edited across ${rows.length} content commits, peak ${Math.max(...rows.map(e => e.changed))}`;
  }
  static said(edits: Edit[]): string | undefined {
    const sample = edits.filter(e => !e.mixed);
    if (!sample.length) { return undefined; }
    const mixed = edits.filter(e => e.mixed).slice(0, 10);
    return this.window(sample.slice(0, 10)) + (sample.length >= 20 ? '. Previous ten had ' + this.window(sample.slice(10, 20)) : '')
      + '. Target under ten per content commit, excluding new specs'
      + (mixed.length ? '. With engine or client edits, ' + this.window(mixed) : '');
  }
}
if (import.meta.main) {
  const rows = ChangeCost.read(process.cwd());
  console.log(ChangeCost.said(rows) ?? 'No content sample available');
  for (const row of rows.slice(0, 30)) { console.log(JSON.stringify(row)); }
}

