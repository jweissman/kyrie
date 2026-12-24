import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { Played } from '../support/played';

// The gold never ends at "no map" where the first town has one who draws maps (OR-8852; the lead's ruling, 19
// December): an aim whose way leaves the hex leads, while no map is carried, to finding out where the map is had, and
// then to the map bought (MapEarned.sought). The reference game's first town keeps its surveyor sought: the loft's
// stair is found only once it is known where they are, and that is learned by asking after the map pinned up by the
// inn's door (data/origins/reference.kyrt's surveyor_sought; on pufopude the owner's thief, told to climb Cloudtower a
// hex off, had stood at "no map" with nothing gold). What tells it is read from what the acts do (leadsTo, toldBy),
// never named.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place inn "the inn" is room within hythe at 1, 0.
  Place loft "Kell's loft" is room within hythe at 0, 1.
  Place barrow "Lacrimerecs" is site within region at 0, 0.
  Place mouth "a door of stone in a long mound" is room within barrow at 0, 0 outdoors.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow).
  Initially Assert knows(party, heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Passage inn_door "the inn door" is door between green and inn.
  Passage loft_stair "the outside stair up to Kell's loft" is stair between green and loft hidden until kell_known.
  Discovery kell_known "Kell, who draws the maps of the country, has a loft up an outside stair by the green.".
  Initially Assert leadsTo(kell_known, loft). Initially Assert leadsVia(kell_known, loft_stair).
  Person kell "Kell" at loft { Role "who draws the maps of the country". Ancestry human. Peaceable. Pronouns she. }
  Initially Assert drawsMaps(kell).
  Person brann "Brann" at inn { Role "the innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Entity pinned_seen: fact "A map of the country round Hythe is pinned up by the inn door.".
  Observe pinned at inn as feature when not knows(party, kell_known) "A map of the country is pinned up by the door, drawn in a careful hand." teaches pinned_seen.
  Topic asked with brann "Ask Brann who drew the map by the door" when knows(actor, pinned_seen) once {
    Says "'Kell did,' says Brann. 'Up the outside stair by the green: she'll draw you one for five coin.'".
    On discuss { Assert knows(actor, kell_known). }
  }
  Company party "You" of 1 at t1.
  Relation looked(entity). Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const start = async (coin = 8) => {
  const t = await Tiny.start(fen, { chart, horizon: ['belongings', 'care', 'people'] });
  t.journey.coin(coin);
  await Played.leg(t.session, 'follow:t__mound');
  return t.look();
};
const gold = (t: Tiny) => t.glance.acts.find(a => a.continues);
describe('an aim across the hex, the map-maker\'s loft not yet known', () => {
  it('leads to the inn, to asking after the map by the door, up the stair, and to the map bought', async () => {
    const t = await start();
    expect(gold(t)?.command).toBe('go(t__green_out,t__green)');
    await t.perform(gold(t)!.command!);
    // On the green, the loft's stair unseen: to the inn, where the map is pinned up.
    expect(gold(t)?.command).toBe('go(t__inn_door,t__inn)');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: AimContinuity.unmapped });
    await t.perform(gold(t)!.command!);
    // There, the talk with the innkeeper, for the asking.
    // It is the aim's step inside the talk too, before what else there is to ask (Leaves.word; OR-11102).
    expect(gold(t)).toMatchObject({ subject: 't__brann', for: 't__asked' });
    expect(gold(t)!.inside?.[0]).toMatchObject({ command: 't__asked', whys: expect.arrayContaining(['advance']) });
    await t.perform('t__asked');
    await t.perform('go(t__inn_door,t__green)');
    expect(gold(t)?.command).toBe('go(t__loft_stair,t__loft)');
    await t.perform(gold(t)!.command!);
    expect(gold(t)).toMatchObject({ subject: 't__kell', for: 'buy_survey(t__kell)' });
    await t.perform('buy_survey(t__kell)');
    expect(t.screen.surfaces).toContain('the_map');
  });
  // Where nothing tells of a map, nothing is gold toward one: what stands is said (AimContinuity.unmapped).
  it('says what stands where the world tells of no map to be had', async () => {
    const t = await Tiny.start(fen.replace(/Initially Assert drawsMaps\(kell\)\./, ''),
      { chart, horizon: ['belongings', 'care', 'people'] });
    t.journey.coin(8);
    await Played.leg(t.session, 'follow:t__mound');
    t.look();
    expect(gold(t)).toBeUndefined();
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier', said: AimContinuity.unmapped });
  });
});
