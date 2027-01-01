import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { Narrator } from '../../src/presentation/narrator';

// A place come to is told in three sentences or thereabouts, whoever speaks there (the first hours' census, 26
// December: Finnan's house had told its fire, its herbs, whom he points out, the cards on his table and then what he
// says, seventeen clauses at once). What came of coming comes first, then the place's lead, who is about and the lead's
// second sentence, as far as the three go; the rest waits for a look. What lies here to be taken is always told the
// first time (CL-42).
const house = (rules = '', people = '') => `
  Place green "the green" is room outdoors.
  Place inn "the inn" is room.
  Passage door "the inn door" is door between green and inn.
  Company party "You" of 1 at green.
  Observe inn_scene at inn as fixture when true "A fire burns in the middle of the floor. Herbs hang from the rafters.".
  Item cards "a pack of cards" is torch at inn.
  ${people}
  ${rules}
  Goal false.`;
const come = async (kyr: string, horizon: string[] = ['belongings']) => {
  const t = await Tiny.start(kyr, { horizon, unread: true });
  await t.perform('go(t__door,t__inn)');
  const scene = new TerminalScene(), leaf: ReturnType<typeof Narrator.leaf> = t.leaf;
  scene.lines(t.screen, leaf, 'arrive');
  return scene.told.at(-1)!.lines;
};
describe('a place come to', () => {
  it('tells its two sentences and what lies there, where nothing else is told', async () => {
    expect(await come(house())).toEqual(['A fire burns in the middle of the floor. Herbs hang from the rafters.',
      'You see a pack of cards.']);
  });
  it('tells of itself its first sentence alone, where someone speaks as the company comes', async () => {
    const rule = `Relation met(group).
      Rule work when at(party, inn) and not met(party) says "'Work?' says Finnan. 'The board pays. Look there.'" {
        Assert met(party).
      }`;
    expect(await come(house(rule))).toEqual(['A fire burns in the middle of the floor.', 'You see a pack of cards.',
      '‘Work?’ says Finnan. ‘The board pays. Look there.’']);
  });
  it('names whoever warns the company once, and says how long they will wait with the warning', async () => {
    const lines = await come(house('', `Person captain "the robbers' captain" at inn { Role "a robber". Ancestry human.
      Calling warrior. Level 2. Temperament territorial. Lair inn. }`), ['inhabitants']);
    expect(lines).toHaveLength(2);
    expect(lines[1])
      .toMatch(/^The robbers’ captain stands and watches you\. You have (?:\d+|a few) minutes, no more\.$/);
  });
});
