import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { RegionDwellers } from '../../src/world/region-dwellers';
import { WrittenKyr } from '../../src/world/written-kyr';

// Who lives in a makers' work is told from the rooms beside theirs before they are met (OR-10761; the owner's playtest
// of 28 December: a wyvern at an aim's end killed the party at once): a sound where they keep their ground, a sign
// where they lie in wait, and what keeps its ground can be drawn out, so the way in carries the forecast of the fight.
describe('a makers\' work\'s dwellers', () => {
  const work = (temper: string, more = '') => WrittenKyr.of([
    '  Place tower "Lightwatch" is site.', '  Place foot "the foot of the tower" is room.',
    '  Place floor "the floor" is room within tower.', '  Place ring "the ring-room" is room within tower.',
    '  Passage door "the door" is doorway between foot and floor.',
    '  Passage stair "the stair" is stair between floor and ring.',
    `  Person wyvern "the wyvern" at ring { Role "a wyvern". Species wyvern. Level 4. Temperament ${temper}. ${more} }`],
  CanonVocabulary.context());
  const told = (temper: string, more = '') => RegionDwellers.written(work(temper, more)).join('\n');
  it('are heard from every room beside theirs, and drawn out, where they keep their ground', () => {
    const lines = told('territorial');
    expect(lines).toContain('Assert drawable(wyvern).');
    expect(lines).toContain('Initially Assert gives(wyvern, snd_wings).');
    expect(lines).not.toContain(' at foot ');
  });
  it('are heard on their feet where they are people', () => {
    expect(DeepSounds.beside({ id: 'robbers', room: 'camp', temperament: 'territorial', person: true }, ['road'], true)
      .join('\n')).toContain('Initially Assert gives(robbers, snd_feet).');
  });
  it('show a sign anyone sees where they lie in wait, and are not drawn out', () => {
    const lines = told('ambush');
    expect(lines).toContain('Assert lurks(wyvern, ring).');
    expect(lines).toMatch(/Observe wyvern_seen_ring_floor at floor by sight when /);
    expect(lines).not.toContain('drawable');
  });
  it('are left to be met where they are wary or peaceable', () => {
    expect(told('wary')).toBe('');
    expect(told('territorial', 'Peaceable.')).toBe('');
  });
});
