import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { CompanyKnowledge } from '../../src/presentation/company-knowledge';

// What the company only heard is never "seen for yourself" (the careful reader's second cold run, 24 December,
// OR-10046: Wenna's topics on the toll-silver and Morrow were grounded "· seen for yourself" on the threat, which a
// whisper in the dark had taught, and the first act after it, having no speaker, had filed it as the company's own
// eyes'). A sound teaches what is heard, from no one by name; words said by someone (an Event's `said by`) are heard
// from them; a sight is still seen.
const world = `Place pit "the pit" is room. Company party "You" of 1 at pit.
  Person wenna "Wenna" at pit { Ancestry human. Peaceable. }
  Person morrow "Morrow" at pit { Ancestry human. Peaceable. }
  Entity threat: fact "Morrow hangs the miller at noon.". Entity band: fact "Six riders sleep in the barn.".
  Entity grate: fact "The grate is bolted.".
  Relation struck(group).
  Observe whisper at pit as sound when true "'Noon,' says Wenna, in the dark." teaches threat.
  Event shout at pit when struck(party) "'Six of us up here!'" said by morrow teaches band then { }
  Observe bars at pit when struck(party) "The grate is bolted far above." teaches grate.
  Action strike(actor: group) "Strike a match" { Requires able(actor) and at(actor, pit) and not struck(actor).
    On success { Assert struck(actor). } Result "The straw takes.". }`;
describe('what was heard', () => {
  it('is heard, never witnessed: a sound from no one, a speech from its speaker, and a sight seen', async () => {
    const t = await Tiny.start(world, { pages: true, horizon: [], unread: true });
    await t.play('Strike a match');
    const known = (id: string) => CompanyKnowledge.of(t.campaign, 'party', new Map([['t__morrow', 'Morrow']]))
      .find(k => k.id === `t__${id}`);
    expect([known('threat')?.source, t.journey.holds('witnessed', 'party', 't__threat')]).toEqual(['heard', false]);
    expect([known('band')?.source, known('band')?.from]).toEqual(['heard', 'Morrow']);
    expect(known('grate')?.source).toBe('seen');
  });
});
