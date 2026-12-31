#!/usr/bin/env bun
// What the world's Kyr templates can vary, read without drawing a world (the owner, 28 December: "exploring whether
// more variation is possible in different ways"). Each data/generation/**/*.kyrt is drawn by its own chooser
// (KyrTemplates.choose) for many keys, as many places would draw it; for each group it reports the options written, the
// options ever drawn, and the effective options (2 to the power of the draws' entropy: a group of two options drawn
// evenly is 2, one drawn nine times in ten is about 1.4). A section kept for a place's values ("if cellar") is drawn
// with every value given, so this is the ceiling of a template's variety, not what one world shows.
// doc/architecture/mission-22/gamma/variation-research.md reads it.
//   bun scripts/census/variation.ts [--keys 500] [--thin]
import '../../src/boot/preload';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { KyrTemplates } from '../../src/world/kyr-template';

interface Group { group: string; written: number; drawn: number; effective: number }
interface Row { file: string; groups: Group[] }

export class VariationCensus {
  static readonly root = join(import.meta.dir, '..', '..');

  static files(dir: string): string[] {
    return readdirSync(dir).flatMap(name => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? this.files(path) : name.endsWith('.kyrt') ? [path] : [];
    });
  }

  static entropy(counts: number[]): number {
    const total = counts.reduce((a, b) => a + b, 0);
    return -counts.reduce((h, c) => h + (c ? (c / total) * Math.log2(c / total) : 0), 0);
  }

  static row(path: string, keys: number): Row {
    const template = KyrTemplates.parse(readFileSync(path, 'utf8'));
    const written = new Map<string, Set<string>>();
    for (const s of template.sections) { written.set(s.group, (written.get(s.group) ?? new Set()).add(s.option)); }
    const values = Object.fromEntries(template.sections.flatMap(s => [s.when, s.unless])
      .filter((v): v is string => Boolean(v)).map(v => [v, 'yes']));
    const drawn = new Map<string, Map<string, number>>();
    for (let i = 0; i < keys; i++) {
      for (const s of KyrTemplates.choose(template, `variation:${i}`, values)) {
        const seen = drawn.get(s.group) ?? new Map<string, number>();
        drawn.set(s.group, seen.set(s.option, (seen.get(s.option) ?? 0) + 1));
      }
    }
    const groups = [...written].filter(([, options]) => options.size > 1).map(([group, options]) => {
      const counts = [...(drawn.get(group)?.values() ?? [])];
      return { group, written: options.size, drawn: counts.length, effective: 2 ** this.entropy(counts) };
    });
    return { file: relative(this.root, path), groups };
  }

  static main(args: string[]): void {
    const keys = Number(args[args.indexOf('--keys') + 1]) || 500;
    const rows = this.files(join(this.root, 'data', 'generation')).sort().map(path => this.row(path, keys));
    const all = rows.flatMap(r => r.groups);
    const written = all.reduce((a, g) => a + g.written, 0), effective = all.reduce((a, g) => a + g.effective, 0);
    console.log(`${rows.length} templates; ${rows.filter(r => !r.groups.length).length} with no choice at all; ` +
      `${all.length} groups that choose`);
    console.log(`options written ${written}; effective ${effective.toFixed(1)}; ` +
      `groups of two or fewer effective options ${all.filter(g => g.effective <= 2).length}`);
    console.log('\nthe distinct ways each template can come out (product of its groups\' effective options):');
    const ways = rows.map(r => ({ file: r.file, ways: r.groups.reduce((p, g) => p * g.effective, 1) }))
      .sort((a, b) => a.ways - b.ways);
    for (const w of ways) { console.log(`  ${w.ways.toFixed(1).padStart(10)}  ${w.file}`); }
    if (!args.includes('--thin')) { return; }
    console.log('\ngroups of two or fewer effective options:');
    for (const r of rows) {
      for (const g of r.groups.filter(x => x.effective <= 2)) {
        console.log(`  ${r.file} ${g.group}: written ${g.written}, effective ${g.effective.toFixed(2)}`);
      }
    }
  }
}

if (import.meta.main) { VariationCensus.main(process.argv.slice(2)); }
