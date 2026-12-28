import { describe, expect, it } from 'bun:test';
import { ChoiceList } from '../../src/presentation/choice-list';
import type { TargetRow } from '../../src/presentation/screen-types';

// The rows of one subject, gentlest first, so that Enter on arrival is never a blow. A word that may be taken ill is
// itself a risk where the fight it would rouse could go badly, and had come after the blow, with what else is a risk:
// skerrow's sergeant was attacked a row before he was asked to let the company by (28 December).
describe('what can be done with somebody', () => {
  it('is what is safe, then what may be taken ill, and the blow last', () => {
    const acts = [['Talk'], ['Attack', true], ['Ask him to let you by', true], ['Hold the causeway', true]]
      .map(([label, risk]) => ({ key: String(label), label, ...risk ? { risk } : {} }));
    const row = { id: 'chale', kind: 'person', name: 'Sergeant Chale', acts } as unknown as TargetRow;
    expect(ChoiceList.subject(row).choices.map(c => c.label))
      .toEqual(['Talk', 'Ask him to let you by', 'Hold the causeway', 'Attack']);
  });
});
