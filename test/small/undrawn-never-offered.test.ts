import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Walked } from '../support/walked';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { Doable } from '../../src/presentation/doable';

// One projection (the owner, 2 December; OR-7280): a row no client draws is never offered. With no map carried, a way
// across the hex is drawn by no client (DoableJourneys.mapped hides it), so it is never among the four, never gold,
// and never what a walker takes (Walked): the aim whose step it is says so, and leads instead to where the map is
// earned (MapEarned), which is gold; once the map is carried, the aim's way across leads in gold to the map, as
// AGENTS.md has it. Out in the fen about Hythe, the long mound across in the near fen; one who draws the country's
// maps on Hythe's green.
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
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Person kell "Kell" at green { Role "who draws the maps of the country". Ancestry human. Peaceable. Pronouns she. }
  Initially Assert drawsMaps(kell).
  Company party "You" of 1 at t1.
  Relation looked(entity). Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const start = async (coin = 8) => {
  const t = await Tiny.start(fen, { chart, horizon: ['belongings', 'care'] });
  t.journey.coin(coin);
  return t.look();
};
const undrawn = (t: Tiny) => t.glance.acts.filter(a => DoableJourneys.undrawn(t.screen, a));
// The world map off (the owner's play of 6 December, R1: "there shouldn't be many POIs at all outside the first hex
// due to compactification, and the world map layer should be considered disabled until everything is in a single
// hex"; OR-7895, OR-7896): nothing leads toward an aim across the hex, in gold or otherwise, and no surveyor sells
// the map that would; a way across is still drawn by no client.
describe('a row no client draws', () => {
  it('is never among the four, and a walker that takes it fails', async () => {
    const t = await start();
    expect(t.screen.exits.some(e => e.crosses)).toBe(true);
    expect(undrawn(t)).toEqual([]);
    const across = t.screen.exits.find(e => e.crosses)!.acts[0]!.command!;
    expect(() => Walked.drawn(t.screen, across)).toThrow(/no client draws/);
    expect(() => Walked.drawn(t.screen, 'travel:t__barrow')).toThrow(/no client draws/);
  });
  // Re-premised 6 December (OR-7932, the lead's call): only a distant work's aim from rumour is let go across the
  // hex; this aim (no work's _sought) is held until OR-7900 brings it inside, and its gold is not silent: it says
  // plainly that the way lies across the country with no map, in one line and no row.
  it('leads nowhere for an aim across the hex, not to the map, which no one sells, and says so', async () => {
    const t = await start();
    expect((t.screen.aims ?? []).map(a => a.id)).toEqual(['t__mound']);
    t.follow('mound');
    expect(t.glance.acts.filter(a => a.continues)).toEqual([]);
    expect(t.glance.need ?? []).toContain(AimContinuity.unmapped);
    await t.perform('go(t__green_out,t__green)');
    expect(t.glance.acts.filter(a => /buy_survey/.test(a.command ?? '') || a.for?.startsWith('buy_survey'))).toEqual([]);
    expect(Doable.flat(Doable.of(t.glance, t.screen)).filter(r => /^view:map/.test(r.does ?? ''))).toEqual([]);
  });
});
