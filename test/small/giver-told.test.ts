import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../../src/presentation/player-view';
import { Tiny } from '../support/tiny';

// Whoever has an undertaking to give shows it before they are spoken to, and is led to before those with only something
// to tell (OR-11795): in kite's market-place the surveyor's son, who sends a company to Palelake, had come after five
// who had no work for it, and nothing told him from them.
const green = (aim: string) => `
  Place town "Oakhythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place mill "the mill" is room within town outdoors.
  Passage lane "the lane" is road between green and mill.
  Company party "You" of 1 at green.
  Relation shut(place). Relation turning(place).
  Query given() means knows(party, millstone) and not turning(mill).
  Discovery weather "There is snow to the north.".
  Discovery ford "The ford is low.".
  Discovery millstone "The mill has lost its stone.".
  Person hob "Hob, a ditcher" at green { Role "a ditcher". Peaceable. }
  Person nan "Nan, a goose-girl" at green { Role "a goose-girl". Peaceable. }
  Person wat "Wat, the miller" at green { Role "the miller". Peaceable. }
  Topic hob_snow with hob "Ask Hob about the snow" when true once { Says "'North,' says Hob.". On discuss { Assert knows(actor, weather). } }
  Topic nan_ford with nan "Ask Nan about the ford" when true once { Says "'Low,' says Nan.". On discuss { Assert knows(actor, ford). } }
  Topic wat_mill with wat "Ask Wat about the mill" when true once { Says "'It has no stone,' says Wat.". On discuss { Assert knows(actor, millstone). } }
  Objective stone_back when ${aim} toward mill "Bring Wat his runner stone.".
  Goal false.`;
const start = (aim: string) => Tiny.start(green(aim), { horizon: ['belongings', 'services', 'needs', 'probing'] });
const led = (t: Tiny) => t.look().glance.acts.flatMap(a => /^(Talk|Ask|Speak)/.test(a.label) ? [a.label] : [])[0];

describe('whoever has an undertaking to give', () => {
  for (const [how, aim] of [['written out', 'knows(party, millstone) and not turning(mill)'], ['by a name', 'given()']]) {
    it(`is told of before they are spoken to, and led to first (${how})`, async () => {
      const t = await start(aim!);
      expect(t.look().glance.life?.text).toBe('Wat has a story to tell.');
      expect(led(t)).toContain('Wat');
    });
  }
  // "Finnan, who keeps the house, points out Thea. ‘That one is looking for work.’ Finnan has a story to tell."
  it('is not told of again where the place\'s own line has just told of them, and is led to first all the same', async () => {
    const own = 'Observe hiring at green as feature when true "{wat} points out {nan}.".\n  Goal false.';
    const t = await Tiny.start(green('given()').replace('Goal false.', own),
      { horizon: ['belongings', 'services', 'needs', 'probing'] });
    expect(t.look().glance.life?.text).toBe('Wat points out Nan.');
    expect(led(t)).toContain('Wat');
  });
  it('has none once it is given, nor where the aim would not be held by it', async () => {
    const t = await start('knows(party, millstone)');
    await t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name.startsWith('Ask Wat'))!.choice.id);
    expect(t.look().glance.life?.text ?? '').not.toContain('story to tell');
    const shut = await start('knows(party, millstone) and shut(mill)');
    expect(shut.look().glance.life?.text ?? '').not.toContain('story to tell');
  });
});
