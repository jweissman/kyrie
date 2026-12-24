import { DeclaredLines } from 'kyr-lang';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';

// Why the life is in the mill's toll-pit is its origin's (OR-8022): a reason in the oubliette's module for each origin
// the reference country offers (order, map, lost; the wanderer and the debt the default's), each a fact the life knows.
// Morrow asks who is there, come to the grate for the light, and the reason is one of the answers (DR-390: his talk is
// where a life first says itself; it had been Wenna's to tell, asked, OR-8721); it is never told in the dark unasked.
// And the band the prose counts is the band the world fights. Read from the files, no world: the script, and the
// module lowered from it.
const lowered = DeclaredLines.text((await StockOpenings.load(NodeBundleSource.shared, 'oubliette')).source);
// The pit's choices are written under its pages in the script (OR-8097).
const script = readFileSync('data/openings/oubliette/opening.scene', 'utf8');
describe("the mill's reason for coming", () => {
  it('writes each reference origin its own reason, a known fact that is an answer to Morrow', () => {
    expect(['wanderer', 'debt', 'order', 'map', 'lost'].map(o => StockOpenings.reason(lowered, o)))
      .toEqual(['default', 'default', 'order', 'map', 'lost']);
    // Known from the start, in the front matter's words (`known: why {reason}`), the opening's slot filled by the life.
    expect(script).toMatch(/^known: why \{reason\}$/m);
    expect(lowered).toContain('Initially Assert knows(party, why_{reason}).');
    expect(lowered).toContain('Initially Assert established(why_{reason}).');
    for (const r of ['default', 'order', 'map', 'lost']) {
      expect(lowered).toMatch(new RegExp(`Entity why_${r}: fact "`));
      // Said to Morrow who asks, by the one whose reason it is, and he has his own word on it.
      expect(lowered).toMatch(new RegExp(`Topic \\w+ with captain "Say you [^"]+" answering captain_who when `
        + `\\(knows\\(party, why_${r}\\)\\) \\{\\s+Says "'[^"]+'"`));
      expect(lowered).not.toMatch(new RegExp(`Observe pit_dark[^\\n]*why_${r}`));
    }
    // And two answers that are any life's: a lie worth telling, and nothing.
    expect(lowered.match(/answering captain_who when true/g)).toHaveLength(2);
  });
  it("gates the ford road on Morrow holding the yard, in the module's own words", () => {
    // The mill Morrow's from the start, said by the script's cast (OR-8433), as the module holds it.
    expect(script).toMatch(/^CAPTAIN MORROW: .*\n(?: {4}.*\n)* {4}holds the yard; has spoken to you$/m);
    expect(lowered).toContain('Initially Assert holds(captain, yard).');
    // The script's ways, in words (OR-8097): the ford road open only when the mill is free of Morrow.
    expect(script).toMatch(new RegExp('^the ford road down into \\{town\\}: a road from the yard to the road, '
      + '.*open when the mill is free of Morrow or the ford lets you pass', 'm'));
    expect(script).toContain('the mill is free of Morrow: not holds(captain, yard)');
  });
  it('counts the band the prose says: six riders in the barn', () => {
    // The band in the script's cast, in words (OR-8097): six of them, and every count of them the prose says, six.
    expect(script).toMatch(/^MORROW'S RIDERS: .*\n {4}six human warriors/m);
    const said = [...lowered.replace(/^\s*\/\/.*$/gm, '').matchAll(/\b(?:his|the) (two|three|four|five|six|seven)\b|\b(two|three|four|five|six|seven) (?:riders|men|names)\b/gi)]
      .map(m => (m[1] ?? m[2])!.toLowerCase());
    expect(said.length).toBeGreaterThan(3);
    expect(new Set(said)).toEqual(new Set(['six']));
  });
});
