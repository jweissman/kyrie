import '../src/boot/preload';
import { Canon } from '../src/canon/canon';
import { SpellFidelity, spellFields } from '../src/cli/srd-spell-fidelity';
import { Creation } from '../src/rules/creation';
import { SrdManifest } from './srd-manifest';

export class SrdSchool {
  static report(school: string) {
    const sources = Object.entries(SpellFidelity.spells).filter(([, spell]) => spell.school === school);
    if (!sources.length) { throw new Error(`Unknown or empty SRD school: ${school}`); }
    const manifest = new Map(SrdManifest.entries().map(row => [row.id, row]));
    const fidelity = SpellFidelity.rows();
    const entries = sources.map(([id, source]) => {
      const row = manifest.get(id)!;
      return { id, name: source.name, levels: source.levels, grade: row.grade, missing: row.missing,
        variants: fidelity.filter(variant => variant.srd === id).map(variant => ({ id: variant.id,
          spell: Canon.abilities[variant.id]!.spell, executable: Creation.executable(variant.id),
          grades: variant.grades, differences: spellFields.flatMap(field => variant[field].verdict === 'differs'
            ? [{ field, ours: variant[field].ours, theirs: variant[field].theirs }] : []) })) };
    });
    const grades = ['E0', 'E1', 'E2', 'E3'] as const;
    return { school, total: entries.length,
      counts: Object.fromEntries(grades.map(grade => [grade, entries.filter(entry => entry.grade === grade).length])),
      note: 'Missing capabilities are proposed from source headers; an empty list is not proof of executable fidelity.',
      entries };
  }
}

if (import.meta.main) {
  const school = process.argv.find(argument => argument.startsWith('--school='))?.slice(9) ?? 'evocation';
  console.log(JSON.stringify(SrdSchool.report(school), null, 2));
}