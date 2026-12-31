#!/usr/bin/env bun
// Horizons stage 4's census (OR-2402, OR-2715;
// doc/architecture/mission-22/beta/hexes-on-approach.md (archived: docs-prune-2026-12-28)): what a drawn
// country's region writers write, by writer and by the hexes it names. Each writer's lines are kept as the world is
// assembled; once the world is started, every region id a declaration names is placed on its hex (a place by its land's
// cell, HexBoundary; someone or something by the place it stands at), and the declaration counted by how far from the
// company's first hex the farthest of them is: none (it names no place: the country's whole), the start's own hex, a
// hex within reach (one away), or beyond. What a start that installed only the hexes within reach would still write is
// the first three; what could wait is the last, and what each writer holds of it is the order of stage 4's work.
//   scripts/machine/heavy.sh bun scripts/performance/hex-census.ts [s0] [--json]
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import { Crossing } from '../../src/campaign/crossing';
import { ModuleSource } from '../../src/world/kyr-values';
import type { Campaign } from '../../src/campaign/campaign';
import { RegionWriter } from '../../src/world/region-writer';
import * as Writers from './hex-writers';

type Reach = 'country' | 'here' | 'near' | 'beyond';
interface Count { declarations: number; bytes: number }
export class HexCensus {
  static readonly reaches: Reach[] = ['country', 'here', 'near', 'beyond'];
  private static readonly written = new Map<string, string[]>();
  // Each writer's lines kept as it returns them (the region's writers, its settlements' and their economies').
  static keep(): void {
    for (const [name, owner] of Object.entries(Writers.lines)) { this.wrap(name, owner, 'lines'); }
    const writer = RegionWriter as unknown as Record<string, unknown>;
    for (const key of ['settlement', 'economy', 'company']) { this.wrap(`RegionWriter.${key}`, writer, key); }
  }
  private static wrap(name: string, owner: Record<string, unknown>, key: string): void {
    const f = owner[key];
    if (typeof f !== 'function') { return; }
    owner[key] = this.kept.bind(this, name, f.bind(owner) as (...a: unknown[]) => unknown);
  }
  private static kept(name: string, f: (...a: unknown[]) => unknown, ...a: unknown[]): unknown {
    const out = f(...a);
    if (Array.isArray(out)) { this.written.set(name, [...this.written.get(name) ?? [], ...out.map(String)]); }
    return out;
  }
  // The declarations a writer's lines make: a line at the module's indent begins one, deeper lines continue it.
  static declarations(lines: readonly string[]): string[] {
    const out: string[] = [];
    for (const line of lines.map(l => ModuleSource.is(l) ? ModuleSource.twin(l) : l)) {
      for (const part of line.split('\n')) {
        if (/^ {2}\S/.test(part) || !out.length) { out.push(part); } else { out[out.length - 1] += `\n${part}`; }
      }
    }
    return out.filter(d => d.trim() && !d.trim().startsWith('//'));
  }
  // How far the farthest place a declaration names lies from where the company begins.
  static reach(campaign: Campaign, text: string, memo: Map<string, number | undefined>): Reach {
    const module = campaign.module, start = campaign.world.one('at', 'party') ?? '';
    let far: number | undefined;
    for (const id of new Set(text.match(/\b[a-z][a-z0-9_]*\b/g) ?? [])) {
      const full = `region__${id}`;
      if (!memo.has(full)) { memo.set(full, this.hexes(campaign, module, start, full)); }
      const d = memo.get(full);
      if (d !== undefined) { far = Math.max(far ?? 0, d); }
    }
    return far === undefined ? 'country' : far === 0 ? 'here' : far <= 1 ? 'near' : 'beyond';
  }
  private static hexes(campaign: Campaign, module: Campaign['module'], start: string, id: string): number | undefined {
    if (!module.entities.some(e => e.id === id)) { return undefined; }
    return Crossing.hexes(module, start, [id]) ?? Crossing.hexes(module, start, [campaign.world.one('at', id) ?? '']);
  }
  static async read(seed: string): Promise<Record<string, Record<Reach, Count>>> {
    this.keep();
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    const campaign = journey.session.campaign, memo = new Map<string, number | undefined>();
    const out: Record<string, Record<Reach, Count>> = {};
    for (const [name, lines] of this.written) {
      const counts = Object.fromEntries(this.reaches.map(r => [r, { declarations: 0, bytes: 0 }])) as Record<Reach,
        Count>;
      for (const d of this.declarations(lines)) {
        const c = counts[this.reach(campaign, d, memo)];
        c.declarations++; c.bytes += d.length;
      }
      out[name] = counts;
    }
    return out;
  }
  private static kb(n: number): string { return `${(n / 1024).toFixed(0).padStart(5)} KB`; }
  private static total(r: Record<Reach, Count>): number { return this.reaches.reduce((n, k) => n + r[k].bytes, 0); }
  static said(read: Record<string, Record<Reach, Count>>): string[] {
    const kb = this.kb.bind(this), total = this.total.bind(this);
    const rows = Object.entries(read).sort((a, b) => b[1].beyond.bytes - a[1].beyond.bytes);
    const all = Object.fromEntries(this.reaches.map(k => [k, rows.reduce((n, [, r]) => n + r[k].bytes, 0)]));
    return [`${'writer'.padEnd(28)} ${this.reaches.map(r => r.padStart(8)).join(' ')}   (KB by the farthest hex named)`,
      ...rows.map(([name, r]) => `${name.padEnd(28)} ${this.reaches.map(k => kb(r[k].bytes).padStart(8)).join(' ')}`
        + `   of ${kb(total(r))}`),
      `${'all'.padEnd(28)} ${this.reaches.map(k => kb(all[k]!).padStart(8)).join(' ')}`];
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), read = await HexCensus.read(args.find(a => !a.startsWith('--')) ?? 's0');
  console.log(args.includes('--json') ? JSON.stringify(read) : HexCensus.said(read).join('\n'));
}
