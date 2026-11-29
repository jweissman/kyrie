import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { KyrWriters, type Writers } from '../../scripts/kyr-writers';

// The engine's files that write World Kyr as text for the parser to read back (OR-2155, the writers' census: see
// scripts/kyr-writers.ts), held to a baseline that may only fall: no file starts writing Kyr as text, none writes more
// declarations than it did, and no template is added. One that falls writes the baseline again
// (`bun scripts/kyr-writers.ts --write`). 29 November, the first reading: 52 files, 292 declarations (35 files in
// src/world, 14 in src/world/deep), 39 templates; a new world on s0 parses 2 709 KB of Kyr as it begins, the shared
// rules with it.
const kept = JSON.parse(readFileSync(KyrWriters.baseline, 'utf8')) as Writers;
describe('the engine\'s writers of Kyr as text', () => {
  const now = KyrWriters.census();
  it('finds a declaration written in a string, and nothing else', () => {
    const found = (s: string) => KyrWriters.found(s);
    expect(found('lines.push(`  Observe ${id}_scene at ${place} when true "…".`)')).toBe(1);
    // A name with a property in its hole is a name (29 November: the census had missed `Rule ${r.id}_day when`).
    expect(found('`  Rule ${r.id}_day when ${a.b} {`, `  Entity country_${c.id}_${k}: fact "…".`')).toBe(2);
    // A complaint that names one, and a text searched for one, write none.
    expect(found('throw new Error(`Kind ${spec.id} is like ${x}`); lines.includes(`Place ${home.id}_u `)')).toBe(0);
    expect(found('`Relation ${name}(group).`; "Topic q with keeper \\"…\\""')).toBe(2);
    expect(found('"Rule out the rest", "the Place is open", `Item`')).toBe(0);
  });
  // 29 November, the census made honest (OR-2560): read as the compiler reads the file, a declaration named in a
  // comment is none, and the Kyr written beside a value for inspection (a value maker's `kyr`) is none; a name made in
  // code before what follows it, and a fact a module begins with, are each one.
  it('reads the file as the compiler does: not a comment, nor the Kyr beside a value', () => {
    const found = (s: string) => KyrWriters.found(s);
    expect(found('// `Topic q with p … once`, that other topics answer\nconst a = 1;')).toBe(0);
    expect(found('ModuleSource.observe(o, `  Observe ${id} at ${p} when true ${q(t)}.`, made);')).toBe(0);
    expect(found('const kyr = `  Passage ${id} ${q(name)} is road between ${a} and ${b}.`;')).toBe(0);
    expect(found('ModuleSource.topic(t, [`  Topic ${id} with ${k} ${q(title)} when ${w} {`, \'  }\'], made);')).toBe(0);
    expect(found('lines.push(`  Place ${id} ${q(name)} is room within ${t} at 1, 1.`, `  Initially Assert x(${id}).`);'))
      .toBe(2);
    expect(found('class C { static m(o: O, kyr: string) { return o; } static n() { return this.m(o, `  Observe a at b '
      + 'when true "…".`); } }')).toBe(0);
    expect(found('class C { static m(o: O, text: string) { return o; } static n() { return this.m(o, `  Observe a at b '
      + 'when true "…".`); } }')).toBe(1);
  });
  it('gains no writer, and no writer writes more', () => {
    expect(Object.entries(now.files).filter(([f, n]) => n > (kept.files[f] ?? 0))).toEqual([]);
    expect(now.templates).toBeLessThanOrEqual(kept.templates);
  });
  it('keeps its baseline as the writers fall', () => {
    expect(Object.entries(kept.files).filter(([f, n]) => n > (now.files[f] ?? 0))).toEqual([]);
    expect(kept.templates).toBe(now.templates);
  });
});
