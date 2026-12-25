import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Undertakings } from '../../src/presentation/undertakings';
import { Earned, ModuleWriter } from 'kyr-lang';

// Nothing an aim asks of a company without the map of the land lies over the edge of its hex (DR-409, OR-11254;
// BeyondEdge): an aim whose every place is in another hex is told of, as anything heard is, and held only once the map
// is had. One with a place within the hex, or on no hex at all, is held as it was. Hythe stands in the fen about it, a
// barrow lies out in the next hex, and a house between the worlds stands on none.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place barrow "Lacrimerecs" is site within region at 0, 0.
  Place mouth "a door of stone in a long mound" is room within barrow at 0, 0 outdoors.
  Place house "the house between" is site at 5, 5.
  Place hall "the hall of the house" is room within house at 0, 0.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow). Initially Assert knows(party, heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Passage hall_door "the door that was not there" is door between green and hall.
  Person osk "Osk" at mouth { Role "a digger". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at green.
  Relation looked(entity).
  Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Objective digger when not looked(osk) toward osk "Find Osk, out at the mound.".
  Objective both when not looked(barrow) and not looked(green) "See the mound, and the green it was dug from.".
  Objective between when not looked(house) toward house "Go into the house between.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const start = (earned = false) => Tiny.start(fen, { chart, horizon: ['belongings', 'care'], earned });
const held = (t: Tiny) => Undertakings.held(t.campaign).map(o => o.id.replace('t__', '')).sort();
describe('an aim wholly past the edge of the hex', () => {
  it('is not held before the map is had, and what was told of it is known all the same', async () => {
    const t = await start();
    expect(held(t)).toEqual(['between', 'both']);
    expect(t.world.test(ModuleWriter.call('knows', 'party', 't__heard'))).toBe(true);
    expect(t.screen.objectives.join(' ')).not.toContain('Look into the long mound');
  });
  it('is not held from a place on no hex either, the company\'s own hex being the one it came from', async () => {
    const t = await start();
    await t.perform('go(t__hall_door,t__hall)');
    expect(held(t)).toEqual(['between', 'both']);
  });
  it('is held once the map is had', async () => {
    const t = await start();
    Earned.grant(t.campaign);
    expect(held(t)).toEqual(['between', 'both', 'digger', 'mound']);
    expect(held(await start(true))).toEqual(['between', 'both', 'digger', 'mound']);
  });
  // Its aim done and its next part over the edge, a story is gone on with by its one other aim (Pursuit.meanwhile):
  // nothing had been followed, the story half done (the sea-gate shut, and the reeve to be told in the next hex).
  const story = fen.replace(/ {2}Objective [\s\S]*$/, `
  Action wind "Wind the gate shut" at green { On success { Assert looked(green). } }
  Objective shut when not looked(green) toward green "Wind the gate shut.".
  Objective who when not looked(hythe) toward green "Find out who sawed the pin.".
  Objective tell when looked(green) toward osk "Tell Osk, out at the mound, that it shuts.".
  Goal false.`);
  const wound = async (earned: boolean) => {
    const t = (await Tiny.start(story, { chart, horizon: ['belongings', 'care'], earned })).follow('shut');
    await t.play('Wind the gate shut');
    return Undertakings.followed(t.campaign)?.id;
  };
  it('leaves its story followed by the one other aim held, and is followed itself where the map is had', async () => {
    expect(await wound(false)).toBe('t__who');
    expect(await wound(true)).toBe('t__tell');
  });
});
