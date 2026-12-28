import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';

// A company sits out no hours in front of people who have not let it be (OR-13020): "Wait an hour" and "Wait until
// dark" had stood on the page with the grave-robbers of a passage-grave there, wary and not talked round. The rules
// break a long wait off when such a one comes, and had asked nothing of one there as it began. A few minutes may still
// be waited, as somebody's patience is.
const waits = async (robbers: string, more = '') => {
  const t = await Tiny.start(`
  Place grave "the passage-grave" is room outdoors.
  Company party "You" of 1 at grave.
  Entity temper_wary: temperament "wary".
  Person robbers "the grave-robbers" at grave { Role "three with spades". Ancestry human. ${robbers} }
  ${more}`, { horizon: ['conflict'] });
  return new Set(PlayerView.choices(t.campaign).map(r => r.action.schema ?? r.action.id)
    .filter(id => /^wait(_|$)/.test(id)));
};
const every = new Set(['wait', 'wait_hour', 'wait_for_dark', 'wait_watch']);

describe('a wait beside people who mean the company no good', () => {
  it('is of minutes, and never of hours, until they let the company be', async () => {
    expect(await waits('Temperament wary.')).toEqual(new Set(['wait']));
    expect(await waits('Temperament wary. Peaceable.')).toEqual(every);
  });
  // A yard-hand, a fence at a barrow, a man gone along with the company: nobody had written that they mean no harm.
  it('is of hours beside whoever has no temper of their own', async () => { expect(await waits('')).toEqual(every); });
  it('is of hours beside whoever has given their word, is paid, is of its own, or has not seen it', async () => {
    for (const so of ['admits(robbers, party)', 'tolerates(robbers, party)', 'serves(robbers, party)', 'unseen(party, robbers)']) {
      expect(await waits('Temperament wary.', `Initially Assert ${so}.`), so).toEqual(every);
    }
  });
});
