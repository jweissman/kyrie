import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { PlayerView } from '../src/presentation/player-view';
import { Played } from './support/played';

// A question put once can be put again, for the same answer and nothing more: Mission 16's play found that a topic
// once asked was gone, and what had been said with it (NAR-03). The Long Man's people at the well, about the barrow,
// in a fragment of their own (its words and its `once`, as data/adventures/the-long-man/dale.kyr writes them): the
// question is the topic's, never the dale's.
describe('a question asked again', () => {
  it('is answered as it was, and does nothing it did again', async () => {
    const t = await Tiny.start(`Module aa "Asked again" { Place dale "Dale" is wilderness.
        Place green "the green" is room within dale at 0, 0. Company party "You" of 1 at green.
        Person folk "the people of Merrow" at green { Role "villagers". Ancestry human. Numbers 4. Peaceable. }
        Entity barrow_heard: fact "the barrow".
        Topic folk_long_man with folk "Ask the people at the well about the Long Man" when true once {
          Says "'The Long Man's barrow,' says a woman with a basket of eggs. 'The Mower walks.'".
          On discuss { Assert knows(actor, barrow_heard). } } }`,
    { horizon: [], seed: 'aa', party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const s = t.session, c = s.campaign;
    const named = (pattern: RegExp) => PlayerView.choices(c).find(x => pattern.test(x.choice.name));
    await t.journey.play('Talk to the people of Merrow');
    expect(named(/^Ask the people at the well again about the Long Man/)).toBeUndefined();
    const first = await Played.leg(s, named(/^Ask the people at the well about the Long Man/)!.choice.id);
    expect(c.world.test({ kind: 'call', name: 'knows', args: ['party', 'aa__barrow_heard'] })).toBe(true);
    expect(named(/^Ask the people at the well about the Long Man/)).toBeUndefined();
    const again = named(/^Ask the people at the well again about the Long Man/)!;
    const before = c.world.key(), second = await Played.leg(s, again.choice.id);
    expect(second.response).toBe(first.response);
    expect(second.response).toContain('The Mower walks');
    // Nothing is done again: no fact learned, nothing set, not even the time it takes (a topic takes none).
    expect(second.changes).toEqual([]);
    expect(c.world.key()).toBe(before);
  }, 60000);
});
