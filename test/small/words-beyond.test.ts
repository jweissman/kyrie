import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { Undertakings } from '../../src/presentation/undertakings';

// A word of a place across the hex is held while no map is carried (the lead's call on OR-8852, 19 December, under
// compactification): a topic that would teach only such words is not offered, and no aim is given on such a word,
// until a map is had or the company stands in its hex. A word of a place within the hex is said as ever. On pufopude a
// commoner thief had been told to climb Cloudtower, a hex off, with no map to go by, and the gold stopped. Hythe on
// its fen, the tower out on the heath beyond, the mere by the town.
const land = (at: string) => `
  Place region "the Reedlands" is region.
  Place t0 "the heath" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place mere "the mere" is room within t1 outdoors.
  Place tower "Cloudtower" is room within t0 outdoors.
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the heath road" is path between t1 and t0.
  Passage t1_mere "the reed path" is path between t1 and mere.
  Entity tower_named: fact "Cloudtower: a round tower on the heath".
  Entity mere_named: fact "the mere by Hythe".
  Initially Assert leadsTo(tower_named, tower). Initially Assert leadsTo(mere_named, mere).
  Person wat "Wat" at ${at} { Role "a traveller". Ancestry human. Peaceable. Pronouns he. }
  Topic tower_hook with wat "Ask Wat about the towers on the heights" when not knows(actor, tower_named) once {
    Says "'Cloudtower, out on the heath,' says Wat.". On discuss { Assert knows(actor, tower_named). } }
  Topic mere_hook with wat "Ask Wat about the mere" when not knows(actor, mere_named) once {
    Says "'The mere, by the town,' says Wat.". On discuss { Assert knows(actor, mere_named). } }
  Relation climbed(place). Relation seen(place).
  Objective tower_sought when knows(party, tower_named) and not climbed(tower) "Climb Cloudtower.".
  Objective mere_sought when knows(party, mere_named) and not seen(mere) "See the mere.".
  Company party "You" of 1 at ${at}.
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, tower: 0, mere: 1 } };
const start = (at = 'green', earned = false) => Tiny.start(land(at), { chart, horizon: [], earned });
const asked = (t: Tiny) => PlayerView.choices(t.campaign).map(r => r.action.schema ?? r.action.id);
const aims = (t: Tiny) => Undertakings.held(t.campaign).map(o => o.id);
const know = (t: Tiny, fact: string) => t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert',
  call: { kind: 'call', name: 'knows', args: ['party', `t__${fact}`] } }]));
describe('a word of a place across the hex, with no map', () => {
  it('is not said, while a word of a place within the hex is', async () => {
    const t = await start();
    expect(asked(t)).not.toContain('t__tower_hook');
    expect(asked(t)).toContain('t__mere_hook');
  });
  it('gives no aim where it is known all the same, while a word within the hex does', async () => {
    const t = await start();
    know(t, 'tower_named'); know(t, 'mere_named');
    expect(aims(t)).toEqual(['t__mere_sought']);
  });
  it('is said, and its aim given, once a map is had', async () => {
    const t = await start('green', true);
    expect(asked(t)).toContain('t__tower_hook');
    know(t, 'tower_named');
    expect(aims(t)).toContain('t__tower_sought');
  });
  it('is said, and its aim given, where the company stands in its hex', async () => {
    const t = await start('tower');
    expect(asked(t)).toContain('t__tower_hook');
    know(t, 'tower_named');
    expect(aims(t)).toContain('t__tower_sought');
  });
});
