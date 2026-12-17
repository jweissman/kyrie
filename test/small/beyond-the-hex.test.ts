import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { Doable } from '../../src/presentation/doable';

// Ways to another hex appear only on the map, the map carried or not (the owner, 25 November: "The scene's menu offers
// only the ways within its hex; crossing hexes begins by opening the map, and an aim whose way leaves the hex leads,
// in gold, to the map"; OR-9840). On talirawe, once a map was carried, the town's glance had led the road out, the
// edge of another country and Icelake hexes off, and a life led by the page left the hex. Here Hythe's green has a
// causeway west into the near fen, the next hex; Kell on the green sells a map of the country.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place barrow "Lacrimerecs" is site within region at 0, 0.
  Place mouth "a door of stone in a long mound" is room within barrow at 0, 0 outdoors.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow).
  Initially Assert knows(party, heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage green_road "the causeway west" is path between green and t0.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Person kell "Kell" at green { Role "who draws the maps of the country". Ancestry human. Peaceable. Pronouns she. }
  Initially Assert drawsMaps(kell).
  Company party "You" of 1 at green.
  Relation looked(entity). Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const mapped = async () => {
  const t = await Tiny.start(fen, { chart, horizon: ['belongings', 'care'] });
  t.journey.coin(8);
  await t.perform('buy_survey(t__kell)');
  expect(t.screen.surfaces).toContain('the_map');
  return t.look();
};
const beyond = (t: Tiny) => t.glance.acts.filter(a => DoableJourneys.beyond(t.screen, a));
// The four as every client draws them: none sets out across the hex; a row led there opens the map.
const across = (t: Tiny) => Doable.flat(Doable.of(t.glance, t.screen)).filter(r => r.led
  && DoableJourneys.beyond(t.screen, { command: r.does }));
describe('a way beyond the hex, the map carried', () => {
  it('is never led by the scene with no aim of it: the causeway west is the map\'s', async () => {
    const t = await mapped();
    expect(t.screen.exits.some(e => e.crosses)).toBe(true);
    expect(beyond(t).map(a => a.label)).toEqual([]);
    expect(across(t).map(r => r.label)).toEqual([]);
  });
  it('is led only as the aim\'s step, in gold to the map', async () => {
    const t = await mapped();
    await Played.leg(t.session, 'follow:t__mound');
    t.look();
    expect(beyond(t).map(a => [a.command, !!a.continues])).toEqual([['travel:t__barrow', true]]);
    expect(across(t)).toEqual([]);
    const led = Doable.flat(Doable.of(t.glance, t.screen)).filter(r => /^view:map:/.test(r.does ?? ''));
    expect(led.map(r => r.does)).toEqual(['view:map:t__barrow']);
    expect(led[0]!.witnesses.some(w => w.aspects.includes('undertaking'))).toBe(true);
  });
});
