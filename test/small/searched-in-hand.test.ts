import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A search shows a thing; taking it up is an act of its own. "Your hand closes on a stick." had been said of a stick
// still in the dust, to be collected five presses on (OR-13537; the returner of 29 December).
const root = join(import.meta.dir, '../../data/generation');
const inHand = /\bhand closes on\b|\bcomes? into your hand|\bYou (?:take|pick) (?:it|them) up\b/;
class Searched {
  // Each thing found by searching that then lies there to be taken, with what the search says of it.
  static lying(text: string): string[] {
    const lies = new Set([...text.matchAll(/\bhidden until (\S+?)[.;\s]/g)].map(m => m[1]!));
    return [...text.matchAll(/Discovery (\S+) "[^"]*" \{([^]*?)\n {2}\}/g)].filter(m => lies.has(m[1]!))
      .flatMap(m => [...m[2]!.matchAll(/Found by searching \S+ "([^"]*)"/g)].map(s => s[1]!));
  }
}
describe('what a search says', () => {
  it('never says a thing is in the hand that lies there still, to be taken', () => {
    const said = [...new Glob('**/*.kyrt').scanSync(root)].flatMap(f => Searched.lying(readFileSync(join(root, f), 'utf8')));
    expect(said.length).toBeGreaterThan(3);
    expect(said.filter(s => inHand.test(s))).toEqual([]);
  });
});
