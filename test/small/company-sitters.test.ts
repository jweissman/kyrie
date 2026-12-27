import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Canon } from '../../src/canon/canon';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Likeness } from '../../src/paintings/likeness';

// Whoever is of a company is one of the owner's sitters (DR-487): each who could be has their figure cut out of the
// ground (scripts/sitters-figures.py), so that a company stands on one; there are enough of them for every calling as a
// man and as a woman that a company of one calling has no two alike; and who somebody is drawn as is theirs alone.
const web = join(import.meta.dir, '../../web/reader');
describe('the sitters who stand for a company', () => {
  const callings = Object.entries(Canon.classes).filter(([, c]) => c.adventuring !== false).map(([id]) => id);
  it('have each their figure, and are all of them sitters', () => {
    const without = Object.keys(CompanySitters.stands).filter(id => !Likeness.sitter(id)
      || !existsSync(join(web, 'paintings/figure', `${id}.webp`)));
    expect(Object.keys(CompanySitters.stands).length).toBeGreaterThan(90);
    expect(without).toEqual([]);
  });
  it('are at least four of each calling, as a man and as a woman', () => {
    const few = callings.flatMap(c => (['man', 'woman'] as const).filter(sex => Object.entries(CompanySitters.stands)
      .filter(([id, of]) => of.includes(c) && Likeness.sitter(id)!.sex === sex).length < 4).map(sex => `${c} ${sex}`));
    expect(few).toEqual([]);
  });
  it('give a company of one calling no two alike, each the same however often they are asked for', () => {
    for (const classId of callings) {
      const taken = new Set<string>(), drawn = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => {
        const id = CompanySitters.of({ classId, sex: 'woman', key }, taken)!;
        expect(CompanySitters.of({ classId, sex: 'woman', key }, taken)).toBe(id);
        taken.add(id);
        return id;
      });
      expect([classId, new Set(drawn).size]).toEqual([classId, 6]);
      expect(drawn.every(id => Likeness.sitter(id)!.sex === 'woman')).toBe(true);
    }
  });
});
