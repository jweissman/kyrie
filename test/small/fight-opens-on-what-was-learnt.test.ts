import { expect, it } from 'bun:test';
import { FightBegun } from '../../src/presentation/fight-begun';
import { Tiny } from '../support/tiny';

// A notebook read with a band about to come on: it was read, and kept in the Book, and the page that opened the fight
// said only that the band came, so that nobody was ever told what was in it (OR-14176; careful of batch 67's plays).
it('says what was learnt by the act that a fight broke in on', async () => {
  const t = await Tiny.start(`Place lane "the lane" is room. Place hut "the hut" is room.
    Passage door "the hut's door" is door between lane and hut. Company party "You" of 1 at hut.
    Person toll "two old rats" at lane {
      Role "what holds the lane". Species rat. Numbers 2. Level 1. Temperament territorial.
    }
    Entity journal: fact "We left the rope at the third stair.".
    Relation opened(place).
    Action unstrap "Unstrap the notebook and read it" at lane {
      Requires not opened(lane). Time 20 minutes. On success { Assert opened(lane). }
    }
    Observe book_read at lane when opened(lane) and not knows(party, journal)
      "We left the rope at the third stair." teaches journal.
    Goal false.`, { horizon: ['conflict', 'inhabitants', 'probing', 'belongings'] });
  await t.play('To the lane');
  expect(t.campaign.fighting).toBeFalsy();
  const since = t.campaign.history.length, read = 'Unstrap the notebook and read it';
  await t.perform('t__unstrap(party,t__lane)');
  // As the page opens it, the fight not yet fought: the act is the last thing done.
  const act = t.campaign.history.slice(0, since + 1), opened = Object.create(t.campaign, { history: { value: act } });
  expect(act.at(-1)!.action).toStartWith('t__unstrap');
  expect(FightBegun.lines(opened as typeof t.campaign, since, read))
    .toEqual(['We left the rope at the third stair.', 'Two old rats come at you.']);
});
