import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Sittings } from '../../src/paintings/sittings';
import { PresentationResources } from '../../src/ports/presentation-resources';
import { ScreenModel } from '../../src/ui/screen-model';

// Who sits for which painting is worked out for the module as it stands between frames, after a take-up (OR-7614: the
// first act's screen had worked it out whole, 80 to 110 ms of a1's way into the green), and what is worked out then is
// what the frame would have worked out itself: the oracle, the cast made ahead against the cast made at the frame.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person ama "Ama" at yard { Role "a carter". Ancestry human. Calling commoner. Peaceable. }
  Person bo "Bo" at yard { Role "a smith". Ancestry human. Calling warrior. Peaceable. }
  Person cy "Cy" at yard { Role "a girl with geese". Ancestry human. Calling commoner. Peaceable. }
  Goal false.`;
const sitting = (campaign: Tiny['campaign']) => (Sittings as unknown as {
  sitting(c: Tiny['campaign']): Map<string, string | undefined> }).sitting(campaign);
describe('the paintings sat for ahead of the frame (OR-7614)', () => {
  it('are the paintings the frame would have given them', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), ready = PresentationResources.sittings().ready;
    expect(ready).toBeDefined();
    const cold = ScreenModel.build(t.campaign).people.map(p => [p.id, p.portrait?.src]);
    ready!(t.campaign);
    expect(Sittings.held(t.campaign)).toEqual([...new Set([...sitting(t.campaign).values()]
      .filter((p): p is string => !!p))].sort());
    for (const id of ['t__ama', 't__bo', 't__cy']) { expect(Sittings.of(t.campaign, id)).toBe(sitting(t.campaign).get(id)); }
    expect(ScreenModel.build(t.campaign).people.map(p => [p.id, p.portrait?.src])).toEqual(cold);
  });
});
