import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A thing asked for out of a ruin's chest is fetched out of it (OR-12187). Kite's warrior, sent back for a royal crown,
// picked the toll-chest's locks and was then led to put her battleaxe in it, her mail, her partner's tools and their
// last candle, fourteen presses, the crown lying beside them; and was led away without it.
const strongroom = `
  Place road "the road" is region outdoors. Place strong "the strongroom" is room indoors.
  Passage door "the strongroom door" is door between road and strong.
  Company party "You" of 1 at strong. Relation offered(). Initially Assert offered().
  Person falkor "Falkor" at road { Role "a dealer". Ancestry human. Peaceable. }
  Initially Assert buysValuables(falkor). Initially Set quantity(falkor, gold) to 500.
  Thing chest "the toll-chest" at strong {
    Holds.
    State locked closed "The toll-chest is locked.".
    State open "The toll-chest stands open.".
    Change pick "Pick the toll-chest's locks" from locked to open.
  }
  Item crown "a royal crown" is aquamarine in chest.
  Objective fetch when offered() and not realized(crown) until carries(party, crown) toward chest by strong "Fetch a royal crown.".
  Objective fetched when offered() and carries(party, crown) until realized(crown) toward falkor by road "Sell Falkor a royal crown.".
  Goal false.`;
describe('a thing to be fetched out of a box', () => {
  it('leads to the box shut, and to taking the thing out of it open, never to putting anything in', async () => {
    const t = await Tiny.start(strongroom, { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }],
      horizon: ['belongings', 'probing'] });
    const gold = () => t.glance.acts.filter(a => ['advance', 'named'].includes(a.why)).map(a => a.command?.split('(')[0]);
    t.follow('fetch');
    expect(gold()).toEqual(['change_thing']);
    await t.play('Pick the toll-chest');
    expect(gold()).toEqual(['take_out']);
    await t.play('Take a royal crown');
    expect(t.glance.acts.some(a => /toll-chest/.test(a.label) && a.why !== 'own')).toBe(false);
    expect(t.screen.aims?.map(a => a.id)).toEqual(['t__fetched']);
  });
});
