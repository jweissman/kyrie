import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Canon } from '../../src/canon/canon';
import { Circuit } from '../../src/paintings/circuit';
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

// "A farmer's son" splitting kindling had the white beard of an old soldier (OR-13439).
describe('whoever is called somebody\'s child, or is still learning', () => {
  const ages = (role: string, classId = 'warrior') => [...new Set(Array.from({ length: 40 }, (_, i) =>
    Likeness.sitter(CompanySitters.of({ classId, sex: 'man', key: `n${i}`, role })!)!.age))].sort();
  it('has a young face, and whoever is only told by their work any', () => {
    expect(ages('a farmer\'s son, splitting kindling with a sword too good for it')).toEqual(['young']);
    expect(ages('a student sorting candle-ends by length', 'mage')).toEqual(['young']);
    expect(ages('a soldier mending a fence').length).toBe(3);
  });
});

// Whoever is played is drawn as somebody who could be the hero of a life (DR-537, OR-13382: a woman who was a ranger
// had been the old market woman one time in three, and a man who was a cleric a bald elder), and nobody else is asked;
// every life creation could make is asked of in test/small/another-face.
describe('the hero of a life', () => {
  const { heroes, standing, stands } = CompanySitters, of = (id: string) => (['low', 'middling', 'high'] as const)
    .filter(s => standing[s].has(id));
  it('is marked on every sitter, with one standing each, a man and a woman at the least of every calling', () => {
    expect(Object.keys(stands).filter(id => of(id).length !== 1)).toEqual([]);
    expect([...heroes, ...standing.low, ...standing.middling, ...standing.high].filter(id => !stands[id])).toEqual([]);
    const short = [...new Set(Object.values(stands).flat())].flatMap(c => (['man', 'woman'] as const).filter(sex =>
      ![...heroes].some(id => stands[id]!.includes(c) && Likeness.sitter(id)!.sex === sex)).map(sex => `${c} ${sex}`));
    expect(short).toEqual([]);
  });
  it('is asked of nobody hired or met: they are drawn from everyone of their calling, as before', () => {
    const hired = Array.from({ length: 80 }, (_, i) => CompanySitters.of({ classId: 'cleric', sex: 'woman', key: `n${i}` })!);
    expect(new Set(hired.filter(id => !heroes.has(id))).size).toBeGreaterThan(1);
  });
});

// A company drawn by who looks where (DR-537, OR-13383).
describe('a circuit of sitters', () => {
  const drawn = Array.from({ length: 300 }, (_, i) => Circuit.drawn(`visit ${i}`));
  it('has one or two who look left, one or two who look at you, and one or two who look right, in turn', () => {
    const ways = drawn.map(d => d.map(Circuit.gaze).join(' '));
    expect(ways.filter(w => !/^(left ?){1,2}(viewer ?){1,2}(right ?){1,2}$/.test(w))).toEqual([]);
    expect(new Set(ways).size).toBe(8);
  });
  it('has nobody twice, nobody unfit to be a hero, and both men and women', () => {
    expect(drawn.filter(d => new Set(d).size < d.length || d.some(id => !CompanySitters.heroes.has(id)))).toEqual([]);
    expect(drawn.filter(d => new Set(d.map(id => Likeness.sitter(id)!.sex)).size < 2)).toEqual([]);
  });
  it('is the same for the same key, and brings nearly everybody in time', () => {
    expect(Circuit.drawn('visit 7')).toEqual(drawn[7]!);
    expect(new Set(drawn.flat()).size).toBeGreaterThan(CompanySitters.heroes.size * .9);
  });
});
