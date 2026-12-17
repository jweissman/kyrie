import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Journey } from '../../src/session/journey';
import { ScreenModel } from '../../src/ui/screen-model';
import { Itineraries } from '../../src/presentation/itinerary';

// A step's choice is found off the screen's rows alone (ScreenModel.rows, OR-9567), and it is the choice the whole
// screen offers: every row, its label, heading, command and act the same, step by step, so that no label resolves to
// another choice. What is drawn beside the rows is not worked out there, and a reader of it is told so. (Over a whole
// walk of an adventure: test/skerrow.test.ts, 'finds every step's choice off its rows'.)
const yard = `
  Place yard "the churchyard" is room at 0, 0 outdoors.
  Place chapel "the chapel" is room at 1, 0.
  Passage porch "the porch door" is door between yard and chapel.
  Company party "You" of 1 at yard.
  Person robber "a grave-robber" at yard {
    Role "a man with a candle and a spade". Ancestry human. Temperament defensive. Pronouns he. }
  Thing stone "a leaning stone" at yard { State cut "Letters are cut in the stone.". }
  Goal false.`;
const whole = (t: Tiny) => Journey.listed(Itineraries.charted(t.campaign, ScreenModel.build(t.campaign)));
describe('a screen of its rows alone', () => {
  it('offers the whole screen\'s choices at every step', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants', 'probing'] });
    for (const step of ['^Talk to', 'Wait a while', '>chapel', '>yard']) {
      expect(Journey.listed(ScreenModel.rows(t.campaign))).toEqual(whole(t));
      await t.play(step);
    }
    expect(t.journey.choices()).toEqual(whole(t));
    expect(t.journey.choices().length).toBeGreaterThan(3);
  });
  it('says so when what is drawn beside the rows is read of it', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants', 'probing'] });
    const rows = ScreenModel.rows(t.campaign);
    expect(() => rows.purse).toThrow(/beside its rows/);
    expect(() => ({ ...rows })).toThrow(/beside its rows/);
    expect(ScreenModel.build(t.campaign).purse).toBeDefined();
  });
});
