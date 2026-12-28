import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Foundings } from '../../src/world/founding';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionRecruits } from '../../src/world/region-recruits';
import { RegionWriter } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// Whatever names a town's inn asks whether it has one, and says the house it means by its name (OR-13151;
// impatient-presser-v3-10, P4, P20 and P122; careful-reader-v3-15, P76): "Brookland. It has no inn", and on three
// pages after it "At the inn at Brookland, Naivara …", who stood in Aiden's house, and Emeny Holt, "who puts people
// out of the inn on feast days". The country's text only, no world.
const inn = /\b(?:the|The|an|An) (?:[\w-]+ )?inn(?:'s)?\b(?! at the far)|\b[Tt]he innkeeper\b/;
// Each declaration of the country's text and the lines under it, by the settlement it is of.
const said = (text: string) => {
  const out: [string, string][] = [];
  let of = '';
  for (const line of text.split('\n').filter(l => !/^\s*\/\//.test(l))) {
    if (/^ {2}[A-Z]\w+ /.test(line)) { of = /^ {2}[A-Z]\w+ (s\d+)_/.exec(line)?.[1] ?? of; }
    out.push([of, line]);
  }
  return out.filter(([, line]) => inn.test((line.match(/"[^"]*"/g) ?? []).join(' ')));
};
describe('the house where a town\'s travellers sleep', () => {
  it('is never called an inn in a town that has none, by anything its country says', () => {
    for (const seed of ['nuvabefu', 'talirawe', 's4']) {
      const region = WorldAssembler.region(seed, [0, 0]);
      const kept = region.settlements.filter((s, i) => ReferenceSettlement.is(region, s)
        || Foundings.of(region, i).keeping !== 'inn');
      const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
      expect(kept.length).toBeGreaterThan(1);
      expect([seed, said(text).filter(([of]) => kept.some(s => s.id === of))]).toEqual([seed, []]);
    }
  });
  it('is where the one looking for work there is said to be, by its name', () => {
    const region = WorldAssembler.region('nuvabefu', [0, 0]), [s] = region.settlements;
    const told = JSON.stringify(RegionRecruits.arrival(region, { size: 1, contacts: [] }));
    expect(told).toContain(`At ${s!.innkeeper}'s house in ${s!.name}, ${s!.traveller}, a`);
    expect(told).not.toMatch(/\bthe inns?\b/);
  });
});
