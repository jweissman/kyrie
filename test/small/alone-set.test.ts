import { describe, expect, it } from 'bun:test';
import { ChoiceGrouping } from '../../src/ui/choice-grouping';

// What a grouped act is called standing alone is the engine's (Choice.alone), never the page's guess from a pronoun in
// its label (OR-5201: the glance had refused to stand a group's child alone where its label said "it" or "them"). A
// rule whose act's own words lean on what its group names says what it is called alone, or is done to someone, whose
// act the engine calls by its whole name alone (ChoiceGrouping.alone); so the page reads Choice.alone, else the label.
const leans = /\b(it|its|him|his|her|them|their)\b|\{them\}|\{their\}/i;
describe('an act whose words lean on its group', () => {
  it('is said alone by the engine', () => {
    const bare = Object.entries(ChoiceGrouping.rules).filter(([, r]) => leans.test(r.path.at(-1) ?? '')
      && !r.alone && r.slot !== 'target').map(([id]) => id);
    expect(bare).toEqual([]);
  });
});
