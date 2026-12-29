import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { Doable } from '../../src/presentation/doable';
import { AimAside } from '../../src/presentation/aim-aside';

// Ways to another hex appear only on the map, the map had or not (the owner, 25 November: "The scene's menu offers
// only the ways within its hex; crossing hexes begins by opening the map, and an aim whose way leaves the hex leads,
// in gold, to the map"; OR-9840). On talirawe, once the map was had, the town's glance had led the road out, the
// edge of another country and Icelake hexes off, and a life led by the page left the hex. Here Hythe's green has a
// causeway west into the near fen, the next hex.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region.
  Place t1 "the fen about Hythe" is wilderness within region.
  Place hythe "Hythe" is settlement within region.
  Place green "the green" is room within hythe outdoors.
  Place barrow "Lacrimerecs" is site within region.
  Place mouth "a door of stone in a long mound" is room within barrow outdoors.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow).
  Initially Assert knows(party, heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage green_road "the causeway west" is path between green and t0.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Company party "You" of 1 at green.
  Relation looked(entity). Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const mapped = async () => {
  const t = await Tiny.start(fen, { chart, horizon: ['belongings', 'care'], earned: true });
  expect(t.screen.surfaces).toContain('the_map');
  return t.look();
};
const beyond = (t: Tiny) => t.glance.acts.filter(a => DoableJourneys.beyond(t.screen, a));
// The four as every client draws them: none sets out across the hex; a row led there opens the map.
const across = (t: Tiny) => Doable.flat(Doable.of(t.glance, t.screen)).filter(r => r.led
  && DoableJourneys.beyond(t.screen, { command: r.does }));
describe('a way beyond the hex, the map had', () => {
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
  // Told of the barrow's keepers, the page leads to what is nearer first, and to the barrow after all. What is told of
  // a place across the hex is told wherever the company stands, and so holds it off from no place it stood in
  // (OR-11691: a warrior told so of Cloudtower had been held off it for good).
  it('is led to again, whatever is told of its keepers, from any place the company stood in', async () => {
    const t = await Tiny.start(fen.replace('toward barrow', 'toward mouth').replace('  Company', `
  Person ogres "the ogres" at mouth { Role "ogres". Species ogre. Numbers 6. Temperament territorial. }
  Company`), { chart, horizon: ['belongings', 'care', 'conflict', 'inhabitants'], earned: true });
    await Played.leg(t.session, 'follow:t__mound');
    expect(AimAside.kept(t.campaign, 't__green')?.said).toMatch(/^By all they say of Lacrimerecs/);
    expect(AimAside.keeps(t.campaign, 't__green')).toBe(false);
  });
});

// A howe gone into only from the ring of stones on the ridge below it, itself a site, in a wild country drawn a hex
// from the crag at the ridge's foot (OR-11697): it had stood at the wild country's own hex, so that at the crag,
// knowing no way on past the ridge's lookout, the map offered to set out for it, went nowhere, and was led to again,
// four times.
const howe = `
  Place region "the high country" is region.
  Place t0 "the near fells" is wilderness within region.
  Place t1 "the far fells" is wilderness within region.
  Place wild "the Long Fells" is wilderness within region.
  Place crag "the High Cave" is room within wild outdoors.
  Place ridge "the Long Ridge" is site within wild.
  Place lookout "the lookout" is room within ridge outdoors.
  Place ring "the ring of stones" is room within ridge outdoors.
  Place howe "the king-howe" is site within wild.
  Place mouth "the forecourt" is room within howe outdoors.
  Entity heard: fact "a king's howe over the ridge".
  Initially Assert established(heard). Initially Assert leadsTo(heard, howe). Initially Assert knows(party, heard).
  Passage steep "the steep path" is path between crag and lookout.
  Passage post "the path on" is path between lookout and ring.
  Passage sunwise "the way sunwise" is path between ring and mouth.
  Relation looked(entity). Objective king when not looked(howe) toward howe "Look into the king-howe.".
  Company party "You" of 1 at crag.
  Goal false.`;
describe('a site gone into only out of another', () => {
  it('is in that one\'s hex, and no journey is offered to it that goes nowhere', async () => {
    const t = (await Tiny.start(howe, { horizon: ['belongings', 'care'], earned: true, chart: { ...chart,
      places: { t0: 0, t1: 1, wild: 0, crag: 1 } } })).follow('king');
    expect(t.screen.destinations).toEqual([]);
    expect(t.gold.map(a => a.command)).toEqual(['go(t__steep,t__lookout)']);
  });
});
