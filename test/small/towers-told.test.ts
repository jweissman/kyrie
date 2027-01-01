import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { AimSaid } from '../../src/presentation/aim-said';
import { WorkPlans } from '../../src/world/history/work-plans';
import waterworks from '../../data/generation/deep/waterworks.json';

const plan = (name: string) => WorkPlans.parse(readFileSync(`data/generation/works/${name}.kyrt`, 'utf8'));
// Whoever tells of a country's towers says the same of no two of them that differ in shape: at Elara's house Tolman had
// told of Cloudtower and of Spirewatch in the very same words, one press after the other (OR-12453).
it('tells two towers of a country in words of their own', () => {
  const told = (shape: string) => new Set(Array.from({ length: 40 }, (_, n) => WorkPlans.choose(plan('watchtower'), `w${n}`,
    { [shape]: 'yes' }).filter(s => s.group === 'hook').flatMap(s => s.lines.filter(l => l.includes('Says')))).flat()
    .filter(l => l.includes('{{teller}}')));
  const [round, square] = [told('shape0'), told('shape1')];
  expect([round.size, square.size]).toEqual([1, 1]);
  expect([...round]).not.toEqual([...square]);
});
// The water at the cisterns' door is told by the state of the springs, which turns, and never by the scene as well: it
// had run out from under the sill twice, and in the fen both brown with peat and clear (OR-12454).
it('tells the water at the door by the springs alone', () => {
  const doors = [waterworks.wooded, waterworks.coast.wooded, waterworks.marsh.wooded, waterworks.mountain.wooded];
  expect(doors.filter(d => /\bruns? out\b/.test(d))).toEqual([]);
  expect(JSON.stringify(waterworks).split('Water runs out from under the sill')).toHaveLength(2);
});
// An aim's first clause says it whole: "Your aim is met: now bring Sable", as it then was (OR-12455).
it('takes word to somebody, by the aim\'s first clause', () => {
  const said = /Objective \{w\}_word .*"([^"]+)"\./.exec(readFileSync('data/generation/works/renewal.kyrt', 'utf8'))![1]!
    .replace('{{w}}', 'Palelake').replace('{{hearer}}', 'Sable, innkeeper at Glenwatch');
  expect(AimSaid.title(said)).toBe('Take word of Palelake to Sable');
});
