import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Walked } from '../support/walked';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { Doable } from '../../src/presentation/doable';
import { Played } from '../support/played';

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
  await Played.leg(t.session, 'follow:t__mound');
  return t.look();
};
const undrawn = (t: Tiny) => t.glance.acts.filter(a => DoableJourneys.undrawn(t.screen, a));
const gold = (t: Tiny) => t.glance.acts.find(a => a.continues);
describe('a row no client draws', () => {
  it('is never among the four with no map carried, and a walker that takes it fails', async () => {
    const t = await start();
    expect(t.screen.exits.some(e => e.crosses)).toBe(true);
    expect(undrawn(t)).toEqual([]);
    const across = t.screen.exits.find(e => e.crosses)!.acts[0]!.command!;
    expect(() => Walked.drawn(t.screen, across)).toThrow(/no client draws/);
    expect(() => Walked.drawn(t.screen, 'travel:t__barrow')).toThrow(/no client draws/);
  });
  it('leads, in its stead, to the map where it is earned, and the map bought there', async () => {
    const t = await start();
    // From the fen, back into the town to the one who draws maps; there, the talk with them, for the map.
    expect(gold(t)?.command).toBe('go(t__green_out,t__green)');
    await t.perform(gold(t)!.command!);
    expect(undrawn(t)).toEqual([]);
    expect(gold(t)).toMatchObject({ subject: 't__kell', for: 'buy_survey(t__kell)' });
    expect(t.glance.need ?? []).not.toContain(AimContinuity.unmapped);
    await t.perform('buy_survey(t__kell)');
    expect(t.screen.surfaces).toContain('the_map');
  });
  // Never toward one the company cannot pay (the census's gold walk, three coin to the map's five, had gone up the
  // surveyor's stair and down again, turn after turn): what stands is said.
  it('leads to no surveyor the company cannot pay, and says why it goes no further', async () => {
    const t = await start(3);
    expect(gold(t)).toBeUndefined();
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier',
      said: `${AimContinuity.unmapped} One costs 5 coin, and you have 3.` });
  });
  it('leads in gold to the map once the map is carried', async () => {
    const t = await start();
    await t.perform('go(t__green_out,t__green)');
    await t.perform('buy_survey(t__kell)');
    await t.perform('go(t__green_out,t__t1)');
    const led = Doable.flat(Doable.of(t.glance, t.screen)).filter(r => /^view:map:/.test(r.does ?? ''));
    expect(led.map(r => r.does)).toEqual(['view:map:t__barrow']);
    expect(led[0]!.witnesses.some(w => w.aspects.includes('undertaking'))).toBe(true);
  });
});
