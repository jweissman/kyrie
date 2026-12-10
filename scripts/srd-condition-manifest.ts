#!/usr/bin/env bun
// Every condition in the Revised 3.5 SRD condition summary, graded against both local catalogues. This ledger keeps
// source demand separate from executable claims and makes misleading Orsino fidelity labels visible.
//   bun scripts/srd-condition-manifest.ts [--check]
import { readFileSync } from 'node:fs';
import source from '../data/sources/srd35/conditions.json';
import hand from '../data/catalog/conditions.json';
import orsino from '../data/catalog/orsino/conditions.json';
import { AtomicFile } from '../src/cli/atomic-file';

export type ConditionGrade = 'faithful' | 'adapted' | 'divergent' | 'absent';
type Catalog = 'hand' | 'orsino';
interface Mapping { catalog: Catalog; id: string }
interface SourceEntry { name: string; grade: ConditionGrade; difference: string; mapped: Mapping[] }
interface Entry extends SourceEntry { id: string }
interface LocalEntry { catalog: Catalog; id: string; name: string; claimed: string; source: string;
  srd: { id: string; grade: ConditionGrade }[] }

export class SrdConditionManifest {
  static readonly conditions = (source as { conditions: Record<string, SourceEntry> }).conditions;
  static readonly catalogs = {
    hand: (hand as unknown as { conditions: Record<string, {
      name: string; source?: Record<string, unknown> }> }).conditions,
    orsino: (orsino as unknown as { conditions: Record<string, { name: string;
      source?: { orsino?: string; fidelity?: string } }> }).conditions,
  };

  static entries(): Entry[] {
    const entries = Object.entries(this.conditions).map(([id, entry]) => ({ id, ...entry }))
      .sort((a, b) => a.id.localeCompare(b.id));
    for (const entry of entries) {
      if (entry.grade === 'absent' && entry.mapped.length) { throw new Error(`${entry.id}: absent but mapped`); }
      if ((entry.grade === 'faithful' || entry.grade === 'adapted') && !entry.mapped.length) {
        throw new Error(`${entry.id}: ${entry.grade} but unmapped`);
      }
      for (const mapping of entry.mapped) {
        if (!this.catalogs[mapping.catalog][mapping.id]) {
          throw new Error(`${entry.id}: missing ${mapping.catalog} condition ${mapping.id}`);
        }
      }
    }
    return entries;
  }

  static locals(entries = this.entries()): LocalEntry[] {
    const reverse = new Map<string, { id: string; grade: ConditionGrade }[]>();
    for (const entry of entries) {
      for (const mapping of entry.mapped) {
        const key = `${mapping.catalog}:${mapping.id}`;
        reverse.set(key, [...reverse.get(key) ?? [], { id: entry.id, grade: entry.grade }]);
      }
    }
    return (Object.entries(this.catalogs) as [Catalog, typeof this.catalogs.hand][]).flatMap(([catalog, records]) =>
      Object.entries(records).map(([id, record]) => ({ catalog, id, name: record.name,
        claimed: String(record.source?.fidelity ?? '—'),
        source: String(record.source?.orsino ?? (catalog === 'hand' ? 'Kyrie' : '—')),
        srd: reverse.get(`${catalog}:${id}`) ?? [] })))
      .sort((a, b) => a.catalog.localeCompare(b.catalog) || a.id.localeCompare(b.id));
  }

  static counts(entries = this.entries()): Record<ConditionGrade, number> {
    return Object.fromEntries((['faithful', 'adapted', 'divergent', 'absent'] as const)
      .map(grade => [grade, entries.filter(entry => entry.grade === grade).length])) as Record<ConditionGrade, number>;
  }

  static report(entries: Entry[], locals: LocalEntry[]): string {
    const counts = this.counts(entries);
    return ['# The SRD condition manifest', '',
      'Generated from the authored Revised 3.5 condition concordance and both condition catalogues. A grade measures',
      'the executable local result against the SRD, not the imported Orsino label. Adaptations state their difference;',
      'absent and divergent counts may only fall. Do not edit by hand.', '',
      `**${entries.length} SRD conditions**: faithful ${counts.faithful}, adapted ${counts.adapted}, `
        + `divergent ${counts.divergent}, absent ${counts.absent}.`,
      `**${locals.length} local records**: handwritten ${locals.filter(row => row.catalog === 'hand').length}, `
        + `Orsino ${locals.filter(row => row.catalog === 'orsino').length}.`, '',
      '## Every SRD condition', '', '| SRD id | Condition | Grade | Local counterpart | Difference |',
      '|---|---|---|---|---|', ...entries.map(entry => `| ${entry.id} | ${entry.name} | ${entry.grade} | `
        + `${entry.mapped.map(mapping => `${mapping.catalog}:${mapping.id}`).join(', ') || '—'} | ${entry.difference} |`),
      '', '## Both local catalogues', '',
      '| Catalogue | Id | Name | Imported claim | Source | SRD grade beside source |', '|---|---|---|---|---|---|',
      ...locals.map(local => `| ${local.catalog} | ${local.id} | ${local.name} | ${local.claimed} | ${local.source} | `
        + `${local.srd.map(entry => `${entry.id}: ${entry.grade}`).join(', ') || '—'} |`), ''].join('\n');
  }

  static main(argv: string[]): number {
    const entries = this.entries(), locals = this.locals(entries), counts = this.counts(entries);
    const markdown = this.report(entries, locals), json = `${JSON.stringify({ counts, entries, locals }, null, 1)}\n`;
    const base = 'doc/architecture/mission-21/rules/srd-condition-manifest';
    if (argv.includes('--check')) {
      const same = readFileSync(`${base}.md`, 'utf8') === markdown && readFileSync(`${base}.json`, 'utf8') === json;
      console.log(same ? 'srd-condition-manifest: current'
        : 'srd-condition-manifest: stale (bun scripts/srd-condition-manifest.ts)');
      return same ? 0 : 1;
    }
    AtomicFile.writeSync(`${base}.md`, markdown); AtomicFile.writeSync(`${base}.json`, json);
    console.log(markdown.split('\n').slice(6, 9).join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(SrdConditionManifest.main(process.argv.slice(2))); }
