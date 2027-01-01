import { describe, expect, it } from 'bun:test';
import { FourWhys } from '../../src/presentation/four-why';
import { Sent } from '../support/sent';
import { Tiny } from '../support/tiny';

// A thing where the aim's step goes that holds what it waits on to be learned, and that nothing the company has would
// change: one record of the runtime's (Recourses, OR-8751, OR-8840), read by what is said of it, the reasons and the
// client, with what it wants.
const row = `
  Place town "Hythe" is settlement.
  Place hall "the hall" is room within town indoors.
  Place muniments "the muniment room" is room within town indoors.
  Passage door "the press-door" is door between hall and muniments.
  Company party "You" of 1 at hall.
  Relation rung(place).
  Entity grant: fact "The road is the road's, fifty paces either side.".
  Thing deed "the road-grant" at muniments {
    State folded "A parchment folded in thirds, in the old script.".
    State read "The grant of the road.".
    Change read "Read the grant" from folded to read needing lore.
  }
  Observe deed_learned at muniments of deed as reading when state(deed, read) "It is older than the Hall." teaches grant.
  Action ring(actor: group) "Ring the handbell" { Requires able(actor). On success { Assert rung(muniments). } }
  Action unfold(actor: group) "Smooth the deed out" { Requires able(actor) and at(actor, muniments).
    On success { Retract state(deed, folded). Assert state(deed, read). } }
  Objective find when not knows(party, grant) toward muniments "Find the paper that says whose the road-wood is.".
  Goal false.`;
const unread = (t: Tiny) => t.glance.recourses?.find(r => r.why === 'unread');
const said = 'The road-grant: it wants lore, and the company has none of it.';
const begun = async () => {
  const t = await Tiny.start(row, { party: [{ name: 'Brann', raceId: 'dwarf', classId: 'warrior' }],
    horizon: ['inhabitants', 'probing'], unread: true });
  await t.play('>t__muniments');
  return t.follow('find');
};
describe('what the aim waits on, in a thing nothing the company has would change', () => {
  it('is one record, with what it wants: what is said, the reasons, the client', async () => {
    const t = await begun(), at = unread(t)!;
    expect(at).toEqual({ of: 't__find', by: 'thing', what: 't__deed', why: 'unread', needs: ['lore'] });
    expect(t.glance.continuance?.said).toBe(said);
    expect(FourWhys.lines(t.glance.why!)).toContain('> the aim\'s thing t__deed [unread] wants lore');
    expect((await Sent.glance(t.session)).recourses).toContainEqual(at);
  }, 60000);
  it('stands as it was after a change it does not turn on, and is gone with one that it does', async () => {
    const t = await begun(), was = unread(t)!;
    await t.perform('t__ring');
    expect(unread(t)).toBe(was);
    await t.perform('t__unfold');
    expect(unread(t)).toBeUndefined();
  }, 60000);
});
