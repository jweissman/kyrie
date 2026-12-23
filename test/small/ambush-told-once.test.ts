import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';

// A company set upon by what it did, and beaten: who came at it is said as the fight opens, and not again of the foe
// that still stands over it (OR-10563: "The four sleep-tithe wardens come at you!" twice in one act at Thrume).
describe('an ambush lost', () => {
  it('says once that its foe comes at the company', async () => {
    const t = await Tiny.start(`
      Place road "the salt road" is room at 0, 0 outdoors. Company party "You" of 1 at road.
      Person troll "the grey troll" at road { Role "a troll". Species troll. Level 9. Peaceable. }
      Action stand "Stand against the troll" at road { Time 1 minute.
        On success { Retract peaceable(troll). Assert assails(troll, actor). } Result "The chain goes across the road.". }
      Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior', level: 1 }] });
    const offered = t.campaign.offered().find(o => o.id.startsWith('t__stand'))!.id;
    await Played.leg(t.session, offered);
    const { prelude, response, combat } = t.campaign.history.at(-1)!;
    expect(combat.some(e => e.type === 'end' && e.outcome === 'goblins')).toBe(true);
    expect(prelude?.response).toBe('The chain goes across the road. The grey troll comes at you!');
    expect(response ?? '').not.toContain('comes at you!');
  });
  // The first beaten, what is said to come is the other of its name: told between the fights, not dropped as a repeat.
  it('says that another of the same name comes, the first beaten', async () => {
    const t = await Tiny.start(`
      Place road "the salt road" is room at 0, 0 outdoors. Company party "You" of 1 at road.
      Person one "the gutter thief" at road { Role "a thief". Ancestry human. Calling thief. Level 1. Peaceable. }
      Person two "the gutter thief" at road { Role "a thief". Ancestry human. Calling thief. Level 1. Peaceable. }
      Action stand "Stand against the thieves" at road { Time 1 minute. On success { Retract peaceable(one).
        Retract peaceable(two). Assert assails(one, actor). Assert assails(two, actor). } Result "The chain drops.". }
      Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior', level: 12 }] });
    await Played.leg(t.session, t.campaign.offered().find(o => o.id.startsWith('t__stand'))!.id);
    const { prelude, combat } = t.campaign.history.at(-1)!;
    expect(combat.filter(e => e.type === 'end' && e.outcome === 'fighters')).toHaveLength(2);
    expect(prelude?.response).toBe('The chain drops. The gutter thief comes at you!');
    expect(prelude?.onsets?.map(o => o.told)).toEqual([['The gutter thief comes at you!']]);
  });
});
