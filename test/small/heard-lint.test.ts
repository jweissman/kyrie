import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { HeardLint } from '../../scripts/heard-lint';
import { OriginOpenings } from '../../src/world/origin-opening';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import arrivals from '../../data/origins/wanderer/arrivals.json';
import kept from '../../ratchets.json';

// A line is heard by somebody who sees no page and has heard only what came before it (DR-407, OR-11198: the owner on
// the game's TV, "actively hostile in some cases to listening"). The openings are held at nothing: every life is told
// one first. What the rest of the authored tellings still have is a count that only falls; `bun scripts/heard-lint.ts
// --show` lists them, and --life reads a whole life as it is told.
class Openings {
  // Its first pages as a country fills them, its people and places given names nobody has said.
  static readonly names: Record<string, string> = { merchant: 'Tuck', priest: 'Fazil', keeper: 'Finnan', mother: 'Dionis' };
  static pages(id: string): string[] {
    const text = readFileSync(`data/origins/${id}/origin.kyr`, 'utf8').replace(/^\{\w+\}/gm, '');
    const said = [...text.matchAll(/^\s*Observe [^"]*watch\(clock\) < [12][^"]*"([^"\n]+)"/gm)].map(m => m[1]!);
    return said.map(l => l.replace(/\{(\w+)\}/g, (_, k: string) => this.names[k] ?? 'Elmham'));
  }
}
describe('what the ear cannot follow', () => {
  it('is a person nobody has said, one known only by such a one, and a bare name', () => {
    expect(HeardLint.faults('Her last letter is in your coat.').map(f => f.rule)).toEqual(['unmoored']);
    expect(HeardLint.faults('The child\'s mother calls out to you.').map(f => f.rule)).toEqual(['related']);
    expect(HeardLint.faults('A child has a fever. The child\'s mother calls out to you.')).toEqual([]);
    expect(HeardLint.faults('She calls out to you.', ['A woman stands in the door.'])).toEqual([]);
    expect(HeardLint.strangers(['Bess gets up and stretches.', 'Bess the dog barks.'], ['Bess']).map(f => f.match)).toEqual(['Bess']);
    expect(HeardLint.strangers(['Bess the dog gets up.', '‘I’m Nest,’ says the woman.'], ['Bess', 'Nest'])).toEqual([]);
  });
  it('is in no opening, whichever way a life begins', () => {
    const ids = [...new Glob('*/origin.kyr').scanSync('data/origins')].map(f => f.split('/')[0]!).sort();
    const found = ids.flatMap(id => Openings.pages(id).slice(0, 1).flatMap(l => HeardLint.faults(l)));
    expect(ids.length).toBeGreaterThan(8);
    expect(found).toEqual([]);
    const met = arrivals.arrivals.map(a => a.text.replace('{mother}', 'Dionis'));
    expect(met.flatMap(l => HeardLint.faults(l))).toEqual([]);
    expect(met.flatMap(l => HeardLint.strangers([l], ['Dionis']))).toEqual([]);
  });
  it('says who the merchant is that a debt or a letter is owed', () => {
    const debt = OriginOpenings.of(readFileSync('data/origins/debt/origin.kyr', 'utf8').replace(/^\{\w+\}/gm, '')
      .replaceAll('{merchant}', 'Tuck').replaceAll('{lost}', 'a cart of salt').replace(/\{\w+\}/g, 'Elmham'), 'debt', CanonVocabulary.context());
    expect(debt?.beats[0]).toMatch(/^You owe Tuck, who keeps the store/);
    expect(HeardLint.strangers(debt!.beats, ['Tuck'])).toEqual([]);
  });
  it('is in no more of what is told than it was', () => {
    const found = HeardLint.census();
    expect(found.filter(f => f.rule === 'unmoored').length).toBeLessThanOrEqual(kept['heard.unmoored'].value);
    expect(found.filter(f => f.rule === 'related').length).toBeLessThanOrEqual(kept['heard.related'].value);
  });
});
