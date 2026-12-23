import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim that names two places, from the first of them: what it wants is the other, and where no way to it is known the
// page says so, as it does of an aim that names one (OR-10565). It had said that nothing there would further the aim.
const town = `
  Place town "Ness" is settlement at 0, 0.
  Place inn "the inn" is room within town at 0, 0 indoors.
  Place quay "the quay" is room within town at 1, 0 outdoors.
  Place mill "the mill" is room within town at 2, 0 indoors.
  Passage door "the inn's door" is door between inn and quay.
  Passage race "the race path" is path between quay and mill.
  Company party "You" of 1 at inn.
  Relation told(group).
  Rule tells when at(party, mill) and not told(party) { Assert told(party). }
  Objective tell when not told(party) toward inn, mill "Carry the word from the inn to the mill.".
  Goal false.`;
const said = (t: Tiny) => t.glance.continuance;
describe('an aim that names two places', () => {
  it('says of the first that the way to the other is not known, and leads there once it is', async () => {
    const t = (await Tiny.start(town, { horizon: [] })).follow('tell');
    expect([t.gold, said(t)]).toEqual([[], { kind: 'frontier', said: 'You do not know the way to the mill yet.' }]);
    await t.perform('go(t__door,t__quay)');
    expect(t.gold.map(a => a.label)).toEqual(['To the mill']);
    // The way seen, the inn leads on to it.
    await t.perform('go(t__door,t__inn)');
    expect(t.gold.map(a => a.label)).toEqual(['To the mill']);
  });
  it('says that nothing here will do where the aim is here alone', async () => {
    const t = (await Tiny.start(town.replace('toward inn, mill', 'toward inn'), { horizon: [] })).follow('tell');
    expect(said(t)).toEqual({ kind: 'frontier',
      said: 'This is where your aim is, but nothing that would further it can be done here now.' });
  });
});
