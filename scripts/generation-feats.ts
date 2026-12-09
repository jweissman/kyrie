#!/usr/bin/env bun
import { randomUUID } from 'node:crypto';
import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SrdFeatManifest } from './srd-feat-manifest';

interface Choice { _key: string; family: string; source?: string }

// Feat migration records for Deem's authoring surface. These are not player availability: only a local counterpart
// already installed in Canon is executable. The source group lets the workbench sample every outstanding SRD record.
export class GenerationFeats {
  static readonly file = 'data/generation/tables/feats.generated.json';
  private static groups<T extends Choice>(choices: T[], dimensions: (choice: T) => string[]): Record<string, T[]> {
    const groups: Record<string, T[]> = { any: choices };
    for (const choice of choices) {
      for (const group of dimensions(choice)) { (groups[group] ??= []).push(choice); }
    }
    return groups;
  }
  static tables(): Record<string, unknown> {
    const source = SrdFeatManifest.entries().map(({ benefit: _benefit, normal: _normal, special: _special,
      prerequisites, ...entry }) => ({ ...entry, hasPrerequisites: prerequisites !== '', _key: entry.id }));
    const local = SrdFeatManifest.locals().map(({ id, ...entry }) =>
      ({ ...entry, localId: id, _key: `${entry.source}:${id}` }));
    return {
      srdFeat: { discriminator: 'pool', groups: this.groups(source,
        entry => [entry.family, `grade:${entry.grade}`, ...entry.types.map(type => `type:${type.toLowerCase()}`)]) },
      localFeat: { discriminator: 'pool', groups: this.groups(local,
        entry => [entry.source, entry.family, ...entry.srd.map(id => `srd:${id}`)]) },
    };
  }
  static text(): string { return `${JSON.stringify(this.tables(), null, 1)}\n`; }
  static write(root: string): void {
    const target = join(root, this.file), temporary = `${target}.${randomUUID()}.tmp`;
    try { writeFileSync(temporary, this.text()); renameSync(temporary, target); }
    finally { rmSync(temporary, { force: true }); }
  }
}

if (import.meta.main) {
  const root = join(import.meta.dir, '..');
  if (process.argv.includes('--write')) { GenerationFeats.write(root); }
  else { process.stdout.write(GenerationFeats.text()); }
}
