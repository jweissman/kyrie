import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { ScreenModel } from '../../src/ui/screen-model';

// What a row's title says is not said beside it again (OR-11686: "Wait an hour", and "1h" at the end of the line; "Rest
// six hours", and "6h"). A row called by anything else says how long it takes.
const yard = `
  Place yard "the yard" is room outdoors.
  Initially Assert restful(yard).
  Company party "You" of 1 at yard.
  Initially Set quantity(party, rations) to 3.
  Goal false.`;
const leaves = (c: Choice): Choice[] => c.children?.length ? c.children.flatMap(leaves) : [c];
describe('a row called by how long it lasts', () => {
  it('says its time in its title and nowhere else', async () => {
    const t = await Tiny.start(yard, { horizon: ['care'] });
    const rows = ChoiceList.explore(ScreenModel.build(t.campaign)).flatMap(g => g.choices.flatMap(leaves));
    const note = (label: string) => {
      const found = rows.find(r => r.label === label);
      expect(found, `${label} among ${rows.map(r => r.label).join(', ')}`).toBeDefined();
      return found!.note ?? '';
    };
    expect(note('Wait an hour')).toBe('');
    expect(note('Rest six hours')).toBe('');
    expect(note('Wait until dark')).toMatch(/\dh/);
  });
});
