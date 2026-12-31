#!/usr/bin/env bun
// What the specs' own play breached of the telling's contract, summed (test/support/watched.ts wrote it as they ran):
// the presses watched, the breaches by kind, the commonest by what they say, the specs whose play met them, and
// how often each rule of the aim's order answered (AimOrder), and each pass over a page changed it (GlanceLeads,
// FourSeats). A measure, not a gate: it exits 0 whatever it finds.
//   bun scripts/watched.ts <file> [--each 12]
//   bun scripts/watched.ts --files 3/8      the specs that play, the third of eight parts (WatchedSpecs)
import '../src/boot/preload';
import { readFileSync } from 'node:fs';
import { WatchedSpecs } from './watched-specs';
import { AimOrder } from '../src/presentation/aim-order';
import { FourSeats } from '../src/frame/four-seats';
import { GlanceLeads } from '../src/presentation/glance-leads';
import { GlanceRows } from '../src/presentation/glance-rows';
import type { Watched } from '../test/support/watched';

export class WatchedSum {
  // Alike but for who, where and how many: the names a world draws, and its numbers, taken out.
  static shape(said: string): string {
    return said.replace(/region__\w+|\b\w+__\w+/g, '…').replace(/"[^"]*"|“[^”]*”/g, '"…"').replace(/\d+/g, 'N')
      .slice(0, 150);
  }
  static counted(lines: readonly Watched[], by: (w: Watched) => string): [string, number, number][] {
    const all = new Map<string, { n: number; specs: Set<string> }>();
    for (const w of lines) {
      const at = all.get(by(w)) ?? { n: 0, specs: new Set<string>() };
      at.n++; at.specs.add(w.spec); all.set(by(w), at);
    }
    return [...all].map(([k, v]) => [k, v.n, v.specs.size] as [string, number, number]).sort((a, b) => b[1] - a[1]);
  }
  private static table(title: string, each: number, rows: [string, number, number][]): string[] {
    return !rows.length ? [] : [`\n${title}`, ...rows.slice(0, each)
      .map(([k, n, s]) => `${String(n).padStart(6)} in ${String(s).padStart(4)} specs  ${k}`)];
  }
  // How often each rule of the aim's order gave the answer, and each pass over a page changed it, in their order, the
  // ones that never did named.
  static rules(lines: readonly Watched[]): string[] {
    return [...this.times('the aim\'s rules, by how often each answered', lines.flatMap(w => w.rules ? [w.rules] : []),
      [...AimOrder.rules, ...AimOrder.led].map(r => r.name)),
    ...this.times('the page\'s passes, by how often each changed it', lines.flatMap(w => w.passes ? [w.passes] : []),
      [...GlanceRows.held, ...GlanceRows.about, ...GlanceLeads.passes, ...FourSeats.passes].map(p => p.name))];
  }
  private static times(title: string, all: Record<string, number>[], names: string[]): string[] {
    if (!all.length) { return []; }
    const times = names.map(n => all.reduce((sum, r) => sum + (r[n] ?? 0), 0));
    const said = names.flatMap((n, i) => times[i] ? [`${n} ${times[i]}`] : []), never = names.filter((_, i) => !times[i]);
    return [`\n${title}`, `  ${said.join(', ')}`,
      ...never.length ? [`  never: ${never.join(', ')}`] : []];
  }
  static said(lines: readonly Watched[], each = 12): string {
    const pressed = lines.filter(w => w.presses), found = lines.filter(w => w.kind);
    const faults = lines.filter(w => w.fault);
    return [`${pressed.length} presses watched in ${new Set(pressed.map(w => w.spec)).size} specs: `
      + `${found.length} breaches, ${faults.length} the watch could not read`,
    ...this.table('by kind', each, this.counted(found, w => w.kind!)),
    ...this.table('alike', each, this.counted(found, w => `${w.kind}: ${this.shape(w.said!)}`)),
    ...this.table('not read', each, this.counted(faults, w => this.shape(w.fault!))), ...this.rules(lines)].join('\n');
  }
}
if (import.meta.main) {
  const [file, ...args] = process.argv.slice(2), at = args.indexOf('--each');
  if (!file) { throw new Error('Which file? bun scripts/watched.ts <file>'); }
  if (file === '--files') {
    const [n, of] = (args[0] ?? '1/1').split('/').map(Number);
    console.log(WatchedSpecs.part(n!, of!).join('\n')); process.exit(0);
  }
  const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as Watched);
  console.log(WatchedSum.said(lines, at < 0 ? 12 : Number(args[at + 1])));
}
