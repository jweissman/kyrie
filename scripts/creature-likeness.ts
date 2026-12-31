#!/usr/bin/env bun
// The creature likeness census (the owner, 24 December: "it does feel like creatures need more unique
// behavior/profile/abilities and just differentiation more broadly … use the encyclopedia as a design instrument";
// OR-9726). Reads the bestiary as its pages read, kind by kind, and counts where kinds blur:
//   alike       kinds whose pages tell the same abilities and traits as another's (one signature, two pages or more)
//   bare        kinds whose pages tell no ability or trait of their own at all
//   no habitat  kinds whose pages say nowhere they are found
//   no bearing  kinds whose pages say no temperament (how they meet a company)
//   templated   kinds whose description is the generator's, not written for them ("A fey of Orsino's bestiary …")
// and the score each kind loses by: one for each of the five. A measure, not a gate.
//   bun scripts/creature-likeness.ts [--json out.json] [--all]
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { Canon } from '../src/canon/canon';

export interface Kind { id: string; name: string; type: string; signature: string; marks: string[] }
export class CreatureLikeness {
  static readonly marks = ['alike', 'bare', 'no habitat', 'no bearing', 'templated'] as const;
  // Every kind the bestiary prints (its variants are their base's pages).
  static kinds(): Kind[] {
    const read = Canon.catalogued.filter(id => !Canon.creature(id).variantOf).map(id => {
      const s = Canon.creature(id);
      const told = [...(s.abilities ?? []).filter(a => !['flee', 'defend'].includes(a)), ...(s.traits ?? [])].sort();
      return { id, s, signature: told.join(' ') };
    });
    const bySignature = new Map<string, number>();
    for (const k of read.filter(x => x.signature)) {
      bySignature.set(k.signature, (bySignature.get(k.signature) ?? 0) + 1);
    }
    return read.map(({ id, s, signature }) => ({ id, name: s.name, type: s.type ?? 'monster', signature,
      marks: [...(bySignature.get(signature) ?? 0) > 1 ? ['alike'] : [], ...signature ? [] : ['bare'],
        ...s.habitats?.length ? [] : ['no habitat'], ...s.temperament ? [] : ['no bearing'],
        ...this.templated(s.description) ? ['templated'] : []] }));
  }
  static templated(text: string | undefined): boolean {
    return !text || /of Orsino's bestiary|^It fights with /.test(text);
  }
  // The reading: how many kinds carry each mark, the signatures shared most, and the kinds that blur most.
  static reading(kinds: Kind[]) {
    const count = Object.fromEntries(this.marks.map(m => [m, kinds.filter(k => k.marks.includes(m)).length]));
    const shared = new Map<string, string[]>();
    for (const k of kinds.filter(x => x.marks.includes('alike'))) {
      shared.set(k.signature, [...shared.get(k.signature) ?? [], k.name]);
    }
    const groups = [...shared].sort((a, b) => b[1].length - a[1].length)
      .map(([signature, names]) => ({ signature, names }));
    const blurred = [...kinds].sort((a, b) => b.marks.length - a.marks.length || a.name.localeCompare(b.name));
    return { kinds: kinds.length, count, groups, blurred };
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), at = args.indexOf('--json'), all = args.includes('--all');
  const r = CreatureLikeness.reading(CreatureLikeness.kinds());
  console.log(`${r.kinds} kinds the bestiary prints`);
  for (const m of CreatureLikeness.marks) { console.log(`  ${m.padEnd(11)} ${r.count[m]}`); }
  console.log('Signatures shared (abilities and traits told, alike on every page that tells them):');
  for (const g of r.groups.slice(0, all ? undefined : 8)) {
    console.log(`  ${g.names.length} × [${g.signature}]: ${g.names.join(', ')}`);
  }
  console.log('Blurred most (marks):');
  for (const k of r.blurred.slice(0, all ? undefined : 15)) { console.log(`  ${k.name} (${k.type}): ${k.marks.join(', ')}`); }
  if (at >= 0 && args[at + 1]) { writeFileSync(args[at + 1]!, `${JSON.stringify(r, null, 1)}\n`); }
}
