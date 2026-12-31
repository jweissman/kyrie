#!/usr/bin/env bun
import { randomUUID } from 'node:crypto';
import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SrdManifest } from './srd-manifest';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Canon } from '../src/canon/canon';

interface Choice { _key: string; family?: string; school?: string; grade?: string; tradition?: string }

// Every SRD migration record and every local executable spell for Deem's authoring surface. Selection never teaches,
// prepares or places a spell: calling lists, books, teachers and treasure retain product availability.
export class GenerationSpells {
  static readonly file = 'data/generation/tables/spells.generated.json';
  private static groups<T extends Choice>(choices: T[], dimensions: (choice: T) => string[]): Record<string, T[]> {
    const groups: Record<string, T[]> = { any: choices };
    for (const choice of choices) {
      for (const group of dimensions(choice).filter(Boolean)) { (groups[group] ??= []).push(choice); }
    }
    return groups;
  }
  static tables(): Record<string, unknown> {
    const source = SrdManifest.entries().map(entry => ({ ...entry, _key: entry.id }));
    const local = Object.entries(Canon.abilities).filter(([, ability]) => ability.spell).map(([id, ability]) => ({
      _key: id, localId: id, name: ability.name, tradition: ability.spell!.tradition,
      level: ability.spell!.level, school: ability.spell!.school ?? '', unsupported: ability.unsupported ?? '',
      srd: SpellFidelity.map[id] ?? '',
    })).sort((a, b) => a.localId.localeCompare(b.localId));
    return {
      srdSpell: { discriminator: 'pool', groups: this.groups(source,
        entry => [entry.family, entry.school, `grade:${entry.grade}`, entry.path ? `path:${entry.path}` : '',
          ...entry.missing.map(cap => `missing:${cap}`)]) },
      localSpell: { discriminator: 'pool', groups: this.groups(local,
        entry => [entry.tradition, entry.school, entry.srd ? 'mapped' : 'unmapped']) },
    };
  }
  static text(): string { return `${JSON.stringify(this.tables(), null, 1)}\n`; }
  static write(root: string): void {
    const target = join(root, this.file), temporary = `${target}.${randomUUID()}.tmp`;
    try { writeFileSync(temporary, this.text()); renameSync(temporary, target); }
    finally { rmSync(temporary, { force: true }); }
  }
}

// Booted when run, and not as it loads: the install makes this file's text before there is a game to boot.
if (import.meta.main) {
  await import('../src/boot/preload');
  const root = join(import.meta.dir, '..');
  if (process.argv.includes('--write')) { GenerationSpells.write(root); }
  else { process.stdout.write(GenerationSpells.text()); }
}
