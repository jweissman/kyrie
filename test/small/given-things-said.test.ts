import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// A thing put in the company's hands is said as it is. A blind player was given a lantern on the road, and read "a
// lamp, and no oil for it" of it underground (OR-13185). And a thing the board pays to have back is no shop's to buy.
const sources = ['data/origins', 'data/generation'].flatMap(root =>
  readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(f => /\.kyrt?$/.test(f)).sort()
    .map(f => readFileSync(join(root, f), 'utf8')));
// Each act, topic and rule: from its head to the next of them.
const acts = sources.flatMap(s => s.split(/^(?= {2}(?:Action|Topic|Rule|Person|Thing|Observe|Objective)\b)/m));
describe('a thing given', () => {
  it('that burns oil, and comes with none, is said to have none', () => {
    const lanterns = acts.filter(a => /\bGive lantern to\b/.test(a));
    expect(lanterns.length).toBeGreaterThan(6);
    const said = /\bGive (?:\d+ )?lamp_oil to\b|\bno oil\b|\bburnt dry\b|\bdry lantern\b/;
    expect(lanterns.filter(a => !said.test(a)).map(a => a.split('\n')[0])).toEqual([]);
  });
  // The tally-stick sold for a coin at the store, and the board's job for it never done (OR-13187).
  it('that the board pays for is worth nothing over a counter', () => {
    const sticks = sources.join('\n').match(/^ *Kind \{j\}_stick_kind .*$/gm)!;
    expect(sticks.map(s => /\bworth (\d+)\b/.exec(s)?.[1])).toEqual(['0']);
  });
});
