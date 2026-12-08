import { describe, expect, it } from 'bun:test';
import { ScreenModel } from '../src/ui/screen-model';
import { ChoiceList } from '../src/presentation/choice-list';
import type { Choice } from '../src/presentation/choice-list';
import { Tiny } from './support/tiny';
import { MenuTree } from '../src/frame/menu-tree';
import type { Frame } from '../src/creation/protocol';

// Nothing that may hurt is done unasked, and the asking gives nothing away: every word on a speaking door asks first,
// whether or not its author said what it risks, the right word as the wrong (the owner's play, 31 October: a word
// pressed killed the company). The words are under the door, not ways in of their own.
describe('a speaking door', () => {
  it('asks before every word is pressed, alike', async () => {
    const kyr = await Bun.file('test/fixtures/probes/riddle-door/site.kyr').text();
    const s = (await Tiny.start(kyr, { seed: 'riddle', horizon: ['probing'] })).session;
    const leaves = (c: Choice): Choice[] => c.children ? c.children.flatMap(leaves) : [c];
    const words = ChoiceList.ways(ScreenModel.build(s.campaign).exits).choices.flatMap(leaves)
      .filter(c => /^Press the word/.test(c.label));
    expect(words.map(c => c.label)).toEqual(['Press the word “Lute”', 'Press the word “Piano”',
      'Press the word “Trumpet”', 'Press the word “Cello”']);
    expect(words.every(c => c.grave || c.risk)).toBe(true);
    expect(words.every(c => c.id.includes('Look at the speaking door'))).toBe(true);
  }, 60000);
  // Asked in place of the four (OR-1301), the riddle begins where the scene leaves off: the place has just said "A door
  // of one grey stone fills the way in", and the riddle read out had said it again at its head.
  it('reads out its riddle from the words cut across it, the scene\'s sentence not said twice', async () => {
    const kyr = await Bun.file('test/fixtures/probes/riddle-door/site.kyr').text();
    const t = await Tiny.start(kyr, { seed: 'riddle', horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const door = framed.question!.resting!.choices.find(c => c.command?.startsWith('focus:ask:'))!;
    const asked = MenuTree.question(framed, { kind: 'place', asking: door.id }).place!;
    expect(JSON.stringify(t.leaf)).toContain('A door of one grey stone fills the way in.');
    expect(asked.says).toStartWith('Cut across it:');
    expect(asked.says).toContain('What has keys');
  }, 60000);
});
