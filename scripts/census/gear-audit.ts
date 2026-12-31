#!/usr/bin/env bun
// The gear's audit (the owner, 29 December: "take a pass through the gear as well -- they should each have some use in
// the game, and some rules or limitations that govern them (which should be spelled out and readable in the
// encyclopedia)"; OR-13536, OR-9862): each kind of gear with what a player can do with it and the rule that does it,
// what limits it, where a life comes by it, and what its encyclopedia entry says of all that. Read from the catalog,
// the rules (src/handbook/gear-uses.ts) and the book as it is set, never written by hand. The arms and the armour are
// read only where they do something beyond their numbers.
//   bun scripts/census/gear-audit.ts            the counts, and the kinds without a use
//   bun scripts/census/gear-audit.ts --write    the tables of doc/design/2026-12-29-gear-audit.md, under its reading
import '../../src/boot/preload';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { GearUses, type GearUse } from '../../src/handbook/gear-uses';
import { CatalogContext } from '../../src/item-catalog';
import type { BookEntry, BookSection } from '../../src/presentation/books';
import type { ItemKind } from '../../src/rules/catalog-schema';
import { BookRepetition } from '../book-repetition';
import { ItemPipeline, type ItemReading } from './item-pipeline';

export interface GearReading { id: string; file: string; name: string; uses: GearUse[]; idle?: string; from: string[];
  entry: string[]; says: boolean; bounds: boolean }
type Shops = Record<string, { stock: [string, number, number][] }>;
export class GearAudit {
  static readonly page = 'doc/design/2026-12-29-gear-audit.md';
  static readonly mark = '<!-- written by scripts/census/gear-audit.ts --write; do not edit below -->';
  static readonly files = ['gear', 'consumables', 'arms', 'armour'];
  // The files read whole; of the others, only what does something beyond its numbers.
  static readonly whole = new Set(['gear', 'consumables']);
  // placed: with where a life comes by each (the whole of data/ read for it), which a check of the entries leaves out.
  static read(placed = true): GearReading[] {
    const items = CatalogContext.canon, told = this.told(), shops = this.shops();
    const readings = new Map((placed ? ItemPipeline.read() : []).map(r => [r.id, r]));
    return ItemPipeline.records().filter(r => this.files.includes(r.file)).flatMap(r => {
      const i = items.definition(r.id);
      if (!i) { return []; }
      const uses = GearUses.of(r.id, i, items);
      const entry = told.get(`item-${r.id.replaceAll('_', '-')}`) ?? [];
      if (!this.whole.has(r.file) && !uses.length && !i.hooks) { return []; }
      return [{ id: r.id, file: r.file, name: i.name, uses, ...i.idle ? { idle: i.idle } : {},
        from: placed ? this.from(readings.get(r.id)!, shops) : [], entry, ...this.said(uses, i, entry.join(' ')) }];
    }).sort((a, b) => this.files.indexOf(a.file) - this.files.indexOf(b.file) || a.name.localeCompare(b.name));
  }
  // Whether the entry tells every use there is, and every limit of each; a kind kept for no use, its reason.
  private static said(uses: GearUse[], i: ItemKind, entry: string): { says: boolean; bounds: boolean } {
    const why = !!i.idle && entry.includes(i.idle);
    if (!uses.length) { return { says: why, bounds: why }; }
    return { says: uses.every(u => entry.includes(u.use)),
      bounds: uses.every(u => u.limits.every(l => entry.includes(l))) };
  }
  // Each entry's rules, from the book as it is set: the fullest telling, where two chapters have the thing.
  private static told(): Map<string, string[]> {
    const out = new Map<string, string[]>();
    for (const c of BookRepetition.data().chapters) { this.gather(out, c.sections); }
    return out;
  }
  private static gather(out: Map<string, string[]>, sections: readonly BookSection[]) {
    for (const s of sections) {
      for (const e of s.entries ?? []) { this.fuller(out, e); }
      this.gather(out, s.sections ?? []);
    }
  }
  private static fuller(out: Map<string, string[]>, e: BookEntry) {
    if ((e.rules ?? []).length > (out.get(e.id) ?? []).length) { out.set(e.id, e.rules!); }
  }
  private static shops(): Map<string, string[]> {
    const file = join(ItemPipeline.root, 'data/generation/tables/trade.json'), out = new Map<string, string[]>();
    const { merchantType } = JSON.parse(readFileSync(file, 'utf8')) as { merchantType: { groups: Shops } };
    for (const [shop, { stock }] of Object.entries(merchantType.groups)) {
      for (const [kind] of stock) { out.set(kind, [...out.get(kind) ?? [], shop]); }
    }
    return out;
  }
  // Where a life comes by it: whose trade it is, what a country's other tables sell or lay, a room's loot by tier, and
  // how many files of stories have one.
  private static from(r: ItemReading, shops: Map<string, string[]>): string[] {
    const tables = r.named.filter(f => f.startsWith('generation/') && !/\/(trade|treasure)\.json$/.test(f))
      .map(f => f.replace(/^generation\//, '').replace(/\.\w+$/, ''));
    const tales = r.named.filter(f => !/^(generation|rules|catalog)\//.test(f)).length;
    return [...shops.has(r.id) ? [`the ${shops.get(r.id)!.join(', ')}`] : [], ...tables.slice(0, 4),
      ...tables.length > 4 ? [`${tables.length - 4} more tables`] : [],
      ...r.tiers.length ? [`loot (${r.tiers.join(', ')})`] : [], ...tales ? [`${tales} story file${tales > 1 ? 's' : ''}`] : []];
  }
  static counts(readings: GearReading[]) {
    const used = readings.filter(r => r.uses.length), bare = readings.filter(r => !r.uses.length);
    return { kinds: readings.length, use: used.length,
      limit: used.filter(r => r.uses.some(u => u.limits.length)).length,
      idle: bare.filter(r => r.idle).length, none: bare.filter(r => !r.idle).length,
      both: readings.filter(r => r.says && r.bounds).length };
  }
  static summary(readings: GearReading[]): string {
    const head = ['| | kinds | a use | a limit | kept for no use, with why | no use | the entry says both |',
      '|---|---:|---:|---:|---:|---:|---:|'];
    return [...head, ...this.files.map(f => {
      const c = this.counts(readings.filter(r => r.file === f));
      return `| ${f} | ${c.kinds} | ${c.use} | ${c.limit} | ${c.idle} | ${c.none} | ${c.both} |`;
    })].join('\n');
  }
  private static cell(lines: string[]): string { return lines.join('<br>').replaceAll('|', '\\|') || 'nothing'; }
  private static row(r: GearReading): string {
    const says = r.uses.length && r.says && r.bounds ? 'its use and its limits' : this.cell(r.entry);
    const does = r.uses.length ? this.cell(r.uses.map(u => u.use)) : r.idle ?? '**nothing**';
    return `| ${[`${r.name} \`${r.id}\``, does,
      this.cell(r.uses.map(u => u.limits.join(' '))), this.cell(r.uses.map(u => u.rule)),
      this.cell([r.from.join('; ')]), says].join(' | ')} |`;
  }
  static tables(readings: GearReading[]): string {
    const head = [
      '| Kind | What a player does with it | What limits it | What does it | Come by | What its entry says |',
      '|---|---|---|---|---|---|'];
    return this.files.map(f => [`## ${f.charAt(0).toUpperCase()}${f.slice(1)}`, '', ...head,
      ...readings.filter(r => r.file === f).map(r => this.row(r))].join('\n')).join('\n\n');
  }
}

if (import.meta.main) {
  const readings = GearAudit.read();
  console.log(GearAudit.summary(readings));
  console.log(`no use: ${readings.filter(r => !r.uses.length && !r.idle).map(r => r.id).join(', ')}`);
  if (process.argv.includes('--write')) {
    const at = join(ItemPipeline.root, GearAudit.page), head = readFileSync(at, 'utf8').split(GearAudit.mark)[0]!;
    writeFileSync(at, `${head}${GearAudit.mark}\n\n${GearAudit.summary(readings)}\n\n${GearAudit.tables(readings)}\n`);
  }
}
