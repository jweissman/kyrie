import { DeclaredLines } from 'kyr-lang';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';

// Why the life is in the mill's toll-pit is its origin's (OR-8022): a reason in the oubliette's module for each origin
// the reference country offers (order, map, lost; the wanderer and the debt the default's), each a fact the life knows,
// said in the dark by Wenna's voice (the oubliette as a situation, OR-8322), and read again later (the yard, the
// cellar). And the band the prose counts is the band the world fights.
// Read from the files, no world: the Kyr beside the script, and the module lowered from both (the reasons are the
// script's facts, OR-8097).
const source = readFileSync('data/openings/oubliette/opening.kyr', 'utf8');
const lowered = DeclaredLines.text((await StockOpenings.load(NodeBundleSource.shared, 'oubliette')).source);
// The pit's choices are written under its pages in the script (OR-8097).
const script = readFileSync('data/openings/oubliette/opening.scene', 'utf8');
describe("the mill's reason for coming", () => {
  it('writes each reference origin its own reason, a known fact said in the dark and read again later', () => {
    expect(['wanderer', 'debt', 'order', 'map', 'lost'].map(o => StockOpenings.reason(lowered, o)))
      .toEqual(['default', 'default', 'order', 'map', 'lost']);
    expect(source).toContain('Initially Assert knows(party, why_{reason}).');
    for (const r of ['default', 'order', 'map', 'lost']) {
      expect(lowered).toMatch(new RegExp(`Entity why_${r}: fact "`));

      // Said in the script's words: its glossary's reason, said in the dark and read again by a later line.
      const reason = new RegExp(`^(your reason is [^:]+): knows\\(you, why_${r}\\)$`, 'm').exec(script)?.[1];
      expect(reason).toBeDefined();
      expect(script.split(`and ${reason}`).length).toBeGreaterThan(2);
      // Said in the dark by Wenna, as a line heard (OR-8097: speech as lines; heard in the dark, ScenePages.heard).
      expect(script).toMatch(new RegExp(`^\\[when no match is struck yet and ${reason}\\] WENNA \\(in the dark`, 'm'));
    }
  });
  it("gates the ford road on Morrow holding the yard, in the module's own words", () => {
    // The mill Morrow's from the start, said by the script's cast (OR-8433), as the module holds it.
    expect(script).toMatch(/^CAPTAIN MORROW: .*\n(?: {4}.*\n)* {4}holds the yard; has spoken to you$/m);
    expect(lowered).toContain('Initially Assert holds(captain, yard).');
    expect(source).not.toContain('holds(captain, yard)');
    // The script's ways, in words (OR-8097): the ford road open only when the mill is free of Morrow.
    expect(script).toMatch(new RegExp('^the ford road down into \\{town\\}: a road from the yard to the road, '
      + '.*open when the mill is free of Morrow', 'm'));
    expect(script).toContain('the mill is free of Morrow: not holds(captain, yard)');
  });
  it('counts the band the prose says: six riders in the barn', () => {
    // The band in the script's cast, in words (OR-8097): six of them, and every count of them the prose says, six.
    expect(script).toMatch(/^MORROW'S RIDERS: .*\n {4}six human warriors/m);
    const said = [...`${lowered}`.matchAll(/\b(one|two|three|four|five|six|seven) riders\b/gi)].map(m => m[1]!.toLowerCase());
    expect(said.length).toBeGreaterThan(0);
    expect(new Set(said)).toEqual(new Set(['six']));
  });
});
