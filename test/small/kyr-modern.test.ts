import { describe, expect, it } from 'bun:test';
import { KyrModern } from '../../scripts/kyr-modern';
import { KyrCensus } from '../../scripts/kyr-modern/census';
import { KyrScan } from '../../scripts/kyr-modern/scan';
import { KyrConvert } from '../../scripts/kyr-modern/convert';

// The modernity census of the corpus (scripts/kyr-modern.ts; the owner, 28 November: "modernizing old Kyr code if
// things could be expressed more nicely"): what data/'s Kyr writes by hand that the language says plainly, held to a
// baseline that may only fall. Each kind's count, each file's, and how many are ready to be written so: none may
// rise. Where one falls, `bun scripts/kyr-modern.ts --write` lowers the baseline.
describe('the Kyr corpus, as plainly as the language says it', () => {
  it('writes by hand no more than the baseline, by kind or by file', () => {
    const kept = KyrModern.kept();
    const now = KyrModern.counted(KyrCensus.run());
    const rose = [...KyrModern.kinds.flatMap(k => [
      ...now.kinds[k].all > kept.kinds[k].all ? [`${k}: ${now.kinds[k].all} > ${kept.kinds[k].all}`] : [],
      ...now.kinds[k].ready > kept.kinds[k].ready ? [`${k} ready: ${now.kinds[k].ready} > ${kept.kinds[k].ready}`] : []]),
    ...Object.entries(now.files).filter(([f, n]) => n > (kept.files[f] ?? 0)).map(([f, n]) => `${f}: ${n}`)];
    expect(rose, 'write it as the language says it (bun scripts/kyr-modern.ts --convert=once)').toEqual([]);
  }, 20000);
  it('writes a rule\'s own latch as once, and takes away a latch beside one the language keeps', () => {
    const text = `Module t "t" {
  Relation rung. Relation told(group).
  Relation said.
  Rule bell when at(party, yard) and not rung says "The bell." { Assert rung. Increase peals(party) by 1. }
  Rule cry when not told(party) and dusk() once says "A cry." {
    Assert told(party).
  }
  Event horn at yard when late() and not said "A horn." then { Assert said. }
}`;
    const found = KyrCensus.found('t.kyr', text);
    expect(found.map(f => `${f.kind} ${f.id} ${f.latch}`)).toEqual(['once bell rung', 'double cry told', 'double horn said']);
    expect(KyrConvert.written('t.kyr', text, found)).toBe(`Module t "t" {
  Rule bell when at(party, yard) once says "The bell." { Increase peals(party) by 1. }
  Rule cry when dusk() once says "A cry." {
  }
  Event horn at yard when late() "A horn." then { }
}`);
  });
  // A template's rules over one flag: done once each, the innkeeper would say of every ruin what is said of the first.
  it('leaves a flag that several rules a template writes share, and not one each has of its own', () => {
    const found = KyrCensus.found('t.kyrt', `
  Relation short(). Relation {w}_told().
  Rule {w}_short when been(party, {w}) and not short() says "By your boots." { Assert short(). }
  Rule {w}_tells when been(party, {w}) and not {w}_told() says "So." { Assert {w}_told(). }`);
    expect(found.map(f => f.source)).toEqual([{ latch: '{w}_told', id: '{w}_tells' }]);
  });
  it('leaves a flag anything else reads, one with a variable, and a pair whose words differ', () => {
    const text = `Module t "t" {
  Rule a when at(party, ?p) and not seen(?p) { Assert seen(?p). }
  Rule b when dusk() and not heard(party) { Assert heard(party). }
  Observe o at yard when heard(party) "Heard.".
  Rule c when dusk() and lit(lamp) says "Lit." { }
  Rule d when dusk() and not lit(lamp) says "Dark." { }
  Rule e when dawn() and lit(lamp) says "Morning." { Assert x. }
  Rule f when dawn() and not lit(lamp) says "Morning." { Assert y. }
}`;
    expect(KyrCensus.found('t.kyr', text).map(f => `${f.kind} ${f.id}`)).toEqual(['pair e / f']);
    expect(KyrScan.declarations(text).map(d => d.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
});
