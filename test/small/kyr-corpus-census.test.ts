import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KyrCorpus } from '../../scripts/kyr-corpus/corpus';
import { Census } from '../../scripts/kyr-corpus/census';
import { Forms } from '../../scripts/kyr-corpus/forms';
import { Raised } from '../../scripts/kyr-corpus/raised';

// The Kyr corpus's census kept honest (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md): each idiom it
// counts is found in a fragment that writes it once (test/fixtures/kyr-corpus/idioms.kyr), read by the real parser;
// prose is told from machinery; a relation nobody reads is counted, and a shape written by three owners is shared; the
// scene raiser's cut reads the fragment's folder; and every idiom the anatomy's table cites is the census kept, count
// for count.
const dir = join(import.meta.dir, '../fixtures/kyr-corpus'), text = readFileSync(join(dir, 'idioms.kyr'), 'utf8');
const census = (owners = ['adventures/a']) => {
  const c = new Census();
  for (const owner of owners) {
    c.take({ file: 'f.kyr', owner, family: 'adventures', text, module: KyrCorpus.parse(text) });
  }
  return c;
};
describe('the Kyr corpus census', () => {
  it('finds each idiom of the fragment once, by its structure', () => {
    const report = census().idioms.report() as Record<string, { count: number }>;
    const found = Object.fromEntries(Object.entries(report).map(([k, v]) => [k, v.count]));
    expect(found).toEqual({
      'meter/threshold': 1, 'once-latch/action/read-elsewhere': 2, 'once-latch/its-own-memory': 3,
      'once-latch/rule/language-once': 1, 'once-latch/rule/read-elsewhere': 1, 'phase-ladder/3': 1,
      'presence/person-here-action': 1, 'presence/rule-place-in-condition': 1, 'price/guarded-gold': 1,
      'schedule/gated-rule': 3, 'schedule/inline-window': 1, 'schedule/person-moved-by-the-clock': 1,
      'schedule/window-query': 1, 'state-machine/state/hand': 1,
    });
  });
  it('tells a declaration\'s prose from its machinery', () => {
    expect(Forms.tally('  Rule r when a(b) says "Two words." { }  // a note\n')).toEqual(
      { decls: 1, lines: 1, prose: 10, machinery: 19 });
    const forms = Forms.declarations(KyrCorpus.parse(text), text).map(d => d.form);
    expect(forms.slice(0, 4)).toEqual(['Module', 'Place', 'Person', 'Relation']);
    expect(forms).toContain('Action');
  });
  it('counts what nobody reads, and a shape three owners write', () => {
    const c = census(['adventures/a', 'adventures/b', 'adventures/c']);
    expect(c.leftovers.report(new Set()).unreadExamples).toContain('never_read f.kyr:24');
    expect((c.twins.report() as { sharedByThreeOrMore: number }).sharedByThreeOrMore).toBeGreaterThan(0);
  });
  it('reads what the scene raiser lifts of a folder', () => {
    const lifted = Raised.adventure(dir);
    expect(lifted.decls).toBeGreaterThan(10);
    expect(lifted.raised).toBeGreaterThan(0);
  });
  it('keeps the anatomy\'s table of idioms the census kept', () => {
    const kept = JSON.parse(readFileSync(join(KyrCorpus.root, Census.kept), 'utf8')) as {
      idioms: Record<string, { count: number }> };
    const doc = readFileSync(join(KyrCorpus.root, 'packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md'), 'utf8');
    const cited = [...doc.matchAll(/^\| `([a-z-]+\/[a-z/-]+)` \| ([\d,]+) \|/gm)];
    expect(cited.length).toBeGreaterThan(10);
    for (const [, idiom, count] of cited) {
      expect([idiom, kept.idioms[idiom!]?.count]).toEqual([idiom, Number(count!.replace(/,/g, ''))]);
    }
  });
});
