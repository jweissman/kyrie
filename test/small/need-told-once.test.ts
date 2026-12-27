import { describe, expect, it } from 'bun:test';
import { SceneTold } from '../../src/frame/scene-told';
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
