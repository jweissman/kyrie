#!/usr/bin/env bun
// The source lines of each architectural boundary (OR-8482; the owner, 13 December: "It would even be interesting to
// have ratchets on sloc for each of the boundaries as defined"), read by the layers the import lint knows
// (scripts/layers.ts): the language (packages/kyr-lang/src), the runtime, the player, the setting modules (their
// code, not their data), the clients in src (the terminal, autoplay, the handbook, the composition root), and the web
// (web/engine and web/reader). A source line is a line of code: not blank, not a comment (as the lint's max-lines
// counts them). Kept in a ledger of their own (doc/architecture/boundary-lines.json), never in ratchets.json, which
// refuses any count that rises (scripts/ratchets.ts update, on every landing): a fall is written back (`bun
// scripts/boundary-lines.ts --write`, the fallen alone) so that the count holds the gain; a growth is said
// (test/small/boundary-lines), never failed, and never written: a boundary's size is no defect.
//   bun scripts/boundary-lines.ts [--write] [--files=<boundary>]
import { readFileSync, writeFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Layers } from './layers';

export type Boundary = 'lang' | 'runtime' | 'player' | 'setting' | 'client' | 'web';
export class BoundaryLines {
  static readonly boundaries: Boundary[] = ['lang', 'runtime', 'player', 'setting', 'client', 'web'];
  static readonly roots = ['packages/kyr-lang/src', 'src', 'web'];
  // Which boundary a source file is of: the web apart from the clients in src, whose layer it shares.
  static of(file: string): Boundary | undefined {
    if (file.startsWith('web/')) { return 'web'; }
    return Layers.of(file);
  }
  // A file's lines of code: not blank, not a line comment, not inside a block comment.
  static lines(text: string): number {
    let n = 0, block = false;
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (block) { block = !line.includes('*/'); continue; }
      if (!line || line.startsWith('//')) { continue; }
      if (line.startsWith('/*') || line.startsWith('{/*')) { block = !line.includes('*/'); continue; }
      n++;
    }
    return n;
  }
  static files(): { file: string; boundary: Boundary; lines: number }[] {
    const out: { file: string; boundary: Boundary; lines: number }[] = [];
    for (const root of this.roots) {
      for (const file of [...new Glob(`${root}/**/*.{ts,tsx}`).scanSync('.')].sort()) {
        const boundary = this.of(file);
        if (!boundary || file.endsWith('.d.ts') || /\.test\.tsx?$/.test(file)) { continue; }
        out.push({ file, boundary, lines: this.lines(readFileSync(file, 'utf8')) });
      }
    }
    return out;
  }
  static readonly ledger = 'doc/architecture/boundary-lines.json';
  // The counts kept, each at its lowest.
  static kept(file = this.ledger): Record<string, number> {
    return (JSON.parse(readFileSync(file, 'utf8')) as { kept: Record<string, number> }).kept;
  }
  // What is kept after a count: each that fell at its fall, each that grew as it was, a boundary new at its count.
  static fallen(kept: Record<string, number>, now: Record<string, number>): Record<string, number> {
    return Object.fromEntries(Object.entries(now).map(([k, n]) => [k, Math.min(n, kept[k] ?? n)]));
  }
  static write(now: Record<string, number>, file = this.ledger): void {
    const ledger = JSON.parse(readFileSync(file, 'utf8')) as { about: string; kept: Record<string, number> };
    writeFileSync(file, `${JSON.stringify({ ...ledger, kept: this.fallen(ledger.kept, now) }, null, 1)}\n`);
  }
  static count(): Record<Boundary, number> {
    const out = Object.fromEntries(this.boundaries.map(b => [b, 0])) as Record<Boundary, number>;
    for (const f of this.files()) { out[f.boundary] += f.lines; }
    return out;
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), counts = BoundaryLines.count(), kept = BoundaryLines.kept();
  const asked = args.find(a => a.startsWith('--files='))?.slice(8);
  for (const b of BoundaryLines.boundaries) {
    console.log(`${b.padEnd(8)} ${String(counts[b]).padStart(7)}  (kept ${kept[b] ?? '—'})`);
  }
  if (asked) {
    const largest = BoundaryLines.files().filter(f => f.boundary === asked).sort((a, b) => b.lines - a.lines);
    for (const f of largest.slice(0, 40)) { console.log(`${String(f.lines).padStart(6)}  ${f.file}`); }
  }
  if (args.includes('--write')) { BoundaryLines.write(counts); }
}
