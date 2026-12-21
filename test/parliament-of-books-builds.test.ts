import { describe, expect, it } from 'bun:test';
import { Calamy } from './support/calamy';
import type { CreatureGenerationContext } from '../src/content';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 1 test).

// Who the protagonist is changes what they can do in Calamy and before the Parliament: not a number on a roll, but
// another way through (doc/adventures/parliament-of-books (archived: docs-compact-2026-12-28), the build matrix). Each
// journey is one person, alone.
const one = (classId: string, backgroundId: string, level = 1, raceId = 'human'): CreatureGenerationContext[] =>
  [{ name: 'Sam', raceId, classId, backgroundId, level } as CreatureGenerationContext];

describe('A Parliament of Books: who you are', () => {

  it('a healer guesses the burnt-off fourth herb and cures the ague without the Imprimatur\'s pages', async () => {
    const j = await Calamy.start('healer', one('cleric', 'medic'));
    await Calamy.play(j, 'go:pudding_lane', 'go:nance_room', 'Talk to Goody', 'about the ague', 'Take your leave', 'go:physic_garden',
      'painted-over board: Examine', 'go:nance_room', 'Talk to Goody', 'under the paint', 'Take your leave', 'must be horehound',
      'go:mudbank', '=48', 'go:reed_edge', '=60', 'go:reed_heart', 'calamus root: Take', 'go:nance_room', 'Give a calamus');
    expect(Calamy.holds(j, 'cured', 'nance')).toBe(true);
    await Calamy.play(j, '=110', 'go:pudding_lane');
    expect(Calamy.said(j, j.taken.length - 1)).toContain('eating bread and dripping');
  }, 300000);

});
