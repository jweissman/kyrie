import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Walked } from '../support/walked';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { Doable } from '../../src/presentation/doable';
import { Played } from '../support/played';

// One projection (the owner, 2 December; OR-7280): a row no client draws is never offered. Before the map of the land
// is had, a way across the hex is drawn by no client (DoableJourneys.mapped hides it), so it is never among the four,
// never gold, and never what a walker takes (Walked): an aim whose next step it is says so (one with a place within the
// hex: an aim wholly past the edge is not held, aims-past-the-edge); once the map is had, the aim's way across leads in
// gold to the map, as AGENTS.md has it. Out in the fen about Hythe, the long mound across in the near fen.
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
  Company party "You" of 1 at t1.
  Relation looked(entity).
  Person kell "Kell" at green { Role "a reed-cutter". Ancestry human. Peaceable. Pronouns she. }
  Objective mound when not looked(barrow) toward barrow, kell "Look into the long mound for Kell of Hythe.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const start = async (earned = false) => {
  const t = await Tiny.start(fen, { chart, horizon: ['belongings', 'care'], earned });
  await Played.leg(t.session, 'follow:t__mound');
  return t.look();
};
const undrawn = (t: Tiny) => t.glance.acts.filter(a => DoableJourneys.undrawn(t.screen, a));
const gold = (t: Tiny) => t.glance.acts.find(a => a.continues);
describe('a row no client draws', () => {
  it('is never among the four before the map is had, and a walker that takes it fails', async () => {
    const t = await start();
    expect(t.screen.exits.some(e => e.crosses)).toBe(true);
    expect(undrawn(t)).toEqual([]);
    const across = t.screen.exits.find(e => e.crosses)!.acts[0]!.command!;
    expect(() => Walked.drawn(t.screen, across)).toThrow(/no client draws/);
    expect(() => Walked.drawn(t.screen, 'travel:t__barrow')).toThrow(/no client draws/);
  });
  it('is not gold either: what stands is said', async () => {
    const t = await start();
    expect(gold(t)).toBeUndefined();
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier', said: AimContinuity.unmapped });
  });
  it('leads in gold to the map once the map is had', async () => {
    const t = await start(true);
    const led = Doable.flat(Doable.of(t.glance, t.screen)).filter(r => /^view:map:/.test(r.does ?? ''));
    expect(led.map(r => r.does)).toEqual(['view:map:t__barrow']);
    expect(led[0]!.witnesses.some(w => w.aspects.includes('undertaking'))).toBe(true);
  });
});
