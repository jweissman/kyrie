import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { CompanyPortraits, type Presentation } from '../../src/paintings/company-portraits';

// Every life the player can make has a portrait (data/paintings/pcs.json, the owner's sheets): each people offered
// at creation, and the lizardfolk (made playable next, lizardfolk-1129), in each calling it may take, as a man and as
// a woman, painted as it is, or by a fallback stated here. A calling no sheet paints is painted as the nearest that
// is (CompanyPortraits.near: a mystic as the monk); a people painted in a calling only as neither (a lizardfolk in
// armour, which says nothing of it), or only as women, lends that portrait to its men. A new gap fails here until it
// is painted or stated.
const stated: Record<string, string> = {
  'human mystic man': 'monk', 'human mystic woman': 'monk',
  'lizardfolk warrior man': 'neither', 'lizardfolk warrior woman': 'neither',
  'lizardfolk ranger man': 'neither', 'lizardfolk ranger woman': 'neither',
  'lizardfolk thief man': 'woman', 'lizardfolk commoner man': 'woman', 'lizardfolk noble man': 'woman',
};
const offered = [...Content.playableRaces, 'lizardfolk'];

describe('a portrait for every life offered', () => {
  it('paints each people offered, in each calling, as a man and as a woman, or as the fallback stated', () => {
    const fell: Record<string, string> = {};
    for (const people of offered) {
      for (const calling of Canon.ancestries[people]!.classes) {
        for (const as of ['man', 'woman'] as Presentation[]) {
          const p = CompanyPortraits.chosen({ raceId: people, classId: calling, presentation: as, key: 'k' });
          expect([people, calling, as, p?.ancestry]).toEqual([people, calling, as, people]);
          // (A noble, born to a house, is painted as the court's: CompanyPortraits.kind.)
          const own = calling === 'noble' ? 'aristocrat' : calling;
          const how = p!.class !== own ? p!.class : p!.presentation !== as ? p!.presentation : undefined;
          if (how) { fell[`${people} ${calling} ${as}`] = how; }
        }
      }
    }
    expect(fell).toEqual(stated);
  });
  it('has at least two of each calling for humans, elves and dwarves as women, and for humans and dwarves as men', () => {
    const counted = (people: string, calling: string, as: string) => CompanyPortraits.usable
      .filter(p => p.ancestry === people && p.class === calling && p.presentation === as).length;
    const kinds = ['warrior', 'mage', 'cleric', 'thief', 'bard', 'ranger', 'monk', 'commoner', 'aristocrat'];
    const few = kinds.flatMap(k => [['human', 'man'], ['human', 'woman'], ['elf', 'woman'], ['dwarf', 'man'],
      ['dwarf', 'woman']].filter(([people, as]) => counted(people!, k, as!) < 2).map(([people, as]) => `${people} ${k} ${as}`));
    expect(few).toEqual([]);
    // Elf men have two of each but the cleric, the ranger and the commoner (the second elves sheet painted humans in
    // those cells, and its elves again: data/paintings/pcs.json), one each.
    expect(kinds.filter(k => counted('elf', k, 'man') < 2)).toEqual(['cleric', 'ranger', 'commoner']);
  });
});
