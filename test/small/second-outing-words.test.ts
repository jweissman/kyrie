import { describe, expect, it } from 'bun:test';
import neighbours from '../../data/generation/town/neighbours.kyrt' with { type: 'text' };
import barrow from '../../data/generation/deep/barrow.json';
import deep from '../../data/generation/deep/deep.json';
import singing from '../../data/generation/deep/singing.json';
import snares from '../../data/generation/scenes/snares.json';
import waterworks from '../../data/generation/deep/waterworks.json';
import { DeepGuarded } from '../../src/world/deep/deep-guarded';

// Words the second outings of six lives were told that were untrue of what they were said of, or that a stranger could
// not follow (27 December, OR-12512): each read here in the table or the template it is written in.
describe('what a second outing is told', () => {
  it('names a thing the same each time: the dead man\'s tablet is no stick to the reeve, nor to the merchant', () => {
    const asked = /Topic \{t\}_(?:reeve|merchant)_oak\w* .*tablet.*\n\s*Says "([^"]*)"/g;
    const shown = [...neighbours.matchAll(asked)].map(m => m[1]!);
    expect(shown.length).toBe(2);
    expect(shown.filter(s => /\bstick\b/.test(s) || !/\btablet\b/.test(s))).toEqual([]);
  });
  it('says what is a trap, once it is seen', () => {
    const seen = JSON.stringify(snares).match(/"seen":"[^"]*/g)!;
    expect(seen.length).toBeGreaterThan(4);
    expect(seen.filter(s => /^"seen":"It is/.test(s))).toEqual([]);
  });
  // "The cisterns at the old cisterns under the beeches?"
  it('asks after a deep by its name once', () => {
    const heard = [barrow, deep, singing, waterworks].flatMap(d => (d as unknown as { rumours: string[] }).rumours);
    expect(heard.length).toBe(8);
    expect(heard.filter(r => /^'[^?]* at \{name\}\?/.test(r))).toEqual([]);
  });
  // "The stones they kept are there for the taking", of one snake.
  it('says a hoard is there to be taken, of one that kept it as of many', () => {
    expect(DeepGuarded.said).not.toMatch(/\b(they|their|it|its)\b/);
  });
});
