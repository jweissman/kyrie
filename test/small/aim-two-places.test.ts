import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim that names two places, from the first of them: what it wants is the other, and where no way to it is known the
// page says so, as it does of an aim that names one (OR-10565). It had said that nothing there would further the aim.
const town = `
  Place town "Ness" is settlement.
  Place inn "the inn" is room within town indoors.
  Place quay "the quay" is room within town outdoors.
  Place mill "the mill" is room within town indoors.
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
    const t = await Tiny.start(town, { horizon: [], follow: 'tell' });
    expect([t.gold, said(t)]).toEqual([[], { kind: 'frontier', said: 'You do not know the way to the mill yet.' }]);
    await t.perform('go(t__door,t__quay)');
    expect(t.gold.map(a => a.label)).toEqual(['To the mill']);
    // The way seen, the inn leads on to it.
    await t.perform('go(t__door,t__inn)');
    expect(t.gold.map(a => a.label)).toEqual(['To the mill']);
  });
  it('says that nothing here will do where the aim is here alone', async () => {
    const t = await Tiny.start(town.replace('toward inn, mill', 'toward inn'), { horizon: [], follow: 'tell' });
    expect(said(t)).toEqual({ kind: 'frontier',
      said: 'This is where your aim is, but nothing that would further it can be done here now.' });
  });
});

// Toward a place no known way comes to, from where the one way on not yet gone by is barred: what bars it is said too,
// being the reason, and what to try (OR-11779). At the fold below a king's howe, the gap up onto the ridge strung with
// tins and both ways past them led, the page had said that the way to the howe was not known, and no more.
const ridge = `
  Place road "the road" is room outdoors.
  Place hill "the long ridge" is site.
  Place fold "the old sheepfold" is room within hill outdoors.
  Place rise "the heather rise" is room within hill outdoors.
  Place howe "the king-howe" is site.
  Place hall "the hall" is room within howe indoors.
  Passage sheepway "the sheep-way" is track between road and fold.
  Passage gap "the gap in the wall" is path between fold and rise.
  Passage door "the great stone" is doorway between rise and hall.
  Thing tins "the line of tins" on gap is scenery {
    State strung blocking "A line of tins is strung across the gap.".
    State cut "The line hangs slack.".
    Change snip "Cut the thread" from strung to cut.
  }
  Company party "You" of 1 at road.
  Relation told(group).
  Objective torc when not told(party) toward howe "The clerk will pay for the torc of the king-howe.".
  Goal false.`;
describe('an aim toward a place no known way comes to', () => {
  it('says what bars the one way on not yet gone by, and leads what is done about it', async () => {
    const t = await Tiny.start(ridge, { horizon: ['probing'], follow: 'torc', unread: true });
    await t.perform('go(t__sheepway,t__fold)');
    const unknown = 'You do not know the way to the king-howe yet';
    expect(said(t)?.said).toBe(`${unknown}, and the line of tins bars the way on from here.`);
    expect(t.glance.acts.map(a => a.label)).toContain('Cut the thread');
    await t.play('Cut the thread');
    expect(said(t)?.said ?? unknown).not.toContain('bars the way');
  });
});
