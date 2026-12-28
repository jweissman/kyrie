import { describe, expect, it } from 'bun:test';
import type { CreatureStore } from '../../src/creature-store';
import { SceneTold } from '../../src/frame/scene-told';
import { NeedStood } from '../../src/presentation/need-stood';
import type { Promoted } from '../../src/presentation/glance-types';
import { Tiny } from '../support/tiny';

// Why the gold stops is told once, and again when it changes or the company comes in to a site (NeedStood, OR-12834):
// "What is left of the old cisterns lies past more than the company can take as it stands" had stood on eighteen pages
// running, and was not read (impatient-presser-v3-8, P20 to P37). It is still what the page is led by.
const barrow = `
  Place yard "the yard" is room outdoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall" is room within barrow indoors.
  Place cell "the cell" is room within barrow indoors.
  Place den "the den" is room within barrow indoors.
  Passage track "the track" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Passage arch "the arch" is path between hall and cell.
  Passage crack "the crack" is path between cell and den.
  Person dead "the restless dead" at den { Role "bones, and awake". Species wolf. Numbers 6. Level 5. Lair den. }
  Relation delved(group).
  Objective delve when not delved(party) toward barrow "Bring the ring up out of {barrow}.".
  Company party "You" of 1 at yard.
  Goal false.`;
describe('why the gold stops', () => {
  it('is told once in a site, however many of its rooms are gone through, and again on coming in to it', async () => {
    const t = (await Tiny.start(barrow, { horizon: ['needs', 'inhabitants', 'conflict'] })).follow('delve');
    const told: number[] = [], led: number[] = [], past = /What is left of the barrow lies past more/;
    for (const to of ['track,t__mouth', 'stair,t__hall', 'arch,t__cell', 'arch,t__hall', 'arch,t__cell', 'arch,t__hall',
      'stair,t__mouth', 'track,t__yard', 'track,t__mouth', 'stair,t__hall']) {
      await t.perform(`go(t__${to})`);
      const count = (lines: readonly string[]) => lines.filter(x => past.test(x)).length;
      told.push(count(SceneTold.wanted(t.glance))); led.push(count(t.glance.need ?? []));
    }
    // From the cell, all else of it seen; each page led by it, and the first of them telling it.
    expect(led).toEqual([0, 0, 1, 1, 1, 1, 1, 1, 1, 1]);
    expect(told).toEqual([0, 0, 1, 0, 0, 0, 0, 0, 1, 0]);
  });
});

// But while no row is gold it is said on, in short, on every page: at the edge of a drowned hall it had been told on
// the first page of eleven, and the player did not know whether to wait, fight or go back (impatient-presser-v3-9, P74
// to P84; OR-13051). A page with a gold row says it once, as before.
describe('why no row is gold', () => {
  const why = 'The way on will be open in 40 minutes. The eels will not let you wait here.';
  const act = (continues: boolean) => ({ choice: 'go', label: 'Go on', continues }) as unknown as Promoted;
  it('is said on in its first sentence once it has been told, for as long as none is', () => {
    expect(NeedStood.still([act(false)], [why], [why])).toBe('The way on will be open in 40 minutes.');
    // Of one that says what is in the way, and what is wanted: what is wanted.
    const past = 'What is left of the barrow lies past more than you can take: more hands, or more seasoning, first.';
    expect(NeedStood.still([], [past], [past])).toBe('Your aim waits: more hands, or more seasoning, first.');
    expect(NeedStood.still([act(true)], [why], [why])).toBeUndefined();
    // Told whole on this page, or nothing to tell.
    expect([NeedStood.still([], [why], []), NeedStood.still([], [], [])]).toEqual([undefined, undefined]);
    expect(SceneTold.wanted({ need: [why], stood: [why], still: 'The way on will be open in 40 minutes.' }))
      .toEqual(['The way on will be open in 40 minutes.']);
  });
});

// "Wenna: filth fever coming on, numbed." had stood on fifty pages of ninety, and "Wenna: down. Wenna is down, and no
// way to a bed or a healer is known from here." said one thing twice (OR-12914; eight lives read page by page).
const lane = `
  Place lane "the lane" is room outdoors.
  Place wood "the wood" is room outdoors.
  Place far "the far wood" is room outdoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Passage path "the path" is path between lane and wood.
  Passage ride "the ride" is path between wood and far.
  Passage track "the track" is path between far and mouth.
  Company party "You" of 2 at lane.
  Goal false.`;
const hurt = (t: Tiny, hp: (max: number) => number) => {
  const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
  const lease = creatures.acquire([...t.campaign.readout.partyIds]), [, wenna] = lease.creatures;
  try { wenna!.state.hp = hp(t.screen.party[1]!.maxHp); lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
};
const two = () => Tiny.start(lane, { horizon: ['inhabitants'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' },
  { name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
describe('how the company stands', () => {
  it('is told once, and again when it changes or the company comes in to a site', async () => {
    const t = await two(), told: string[][] = [];
    hurt(t, max => Math.floor(max / 2.5));
    for (const to of ['path,t__wood', 'ride,t__far', 'track,t__mouth']) {
      await t.perform(`go(t__${to})`);
      told.push(SceneTold.wanted(t.glance).filter(x => x.startsWith('Wenna')));
    }
    hurt(t, () => 1);
    await t.perform('go(t__track,t__far)');
    told.push(SceneTold.wanted(t.glance).filter(x => x.startsWith('Wenna')));
    expect(told).toEqual([['Wenna: badly hurt'], [], ['Wenna: badly hurt'], ['Wenna: near death']]);
  });
  it('says once of one who is down that they are', async () => {
    const t = await two();
    hurt(t, () => 0);
    await t.perform('go(t__path,t__wood)');
    expect((t.glance.need ?? []).join(' ').match(/down/g)).toHaveLength(1);
  });
});
