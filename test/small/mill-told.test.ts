import { DeclaredLines } from 'kyr-lang';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';
import { Voice } from '../../src/narrative/voice';

// The oubliette as a careful reader met it (the cold run careful-reader-v3-1, 24 December): what the script tells is
// what the world holds. Read from the script and the module lowered from it alone, no world (the walk's own proofs are
// test/features/world/the-contested-opening's).
const lowered = DeclaredLines.text((await StockOpenings.load(NodeBundleSource.shared, 'oubliette')).source);
const script = readFileSync('data/openings/oubliette/opening.scene', 'utf8');
const action = (id: string) => new RegExp(`Action ${id}[^]*?\n {2}\\}`).exec(lowered)?.[0] ?? '';
describe('the mill told as it is', () => {
  it("speaks of the life in its own pronoun, never one the script fixes (OR-9930)", () => {
    // `{them you}` in the dialect is the company's word, lowered for every told passage (a choice's or a page's).
    expect(action('bank_the_fire')).toContain('since you threw {them party}');
    expect(lowered).not.toMatch(/threw him/);
  });
  it('keeps the straw rope in the gear, and says the gear was taken and how Aled is cut loose (OR-9933, OR-9934, OR-9935)', () => {
    expect(action('feel_through_the_straw')).toContain('Give 1 rope to actor.');
    expect(lowered).toContain('Rule dc_grate_eased when (holding(party, rope))');
    expect(lowered).not.toMatch(/ropeFound/);
    expect(lowered).toMatch(/Observe pit_dark_\d+ at pit as felt [^\n]*"They took your gear/);
    expect(action('cut_aled_hale_loose_from_the_wheel_shaft')).toMatch(/Result "You saw the ropes through on a sickle/);
  });
  it('says nothing stale of the bell-rope and the rats in the cellar (OR-9936)', () => {
    // The rope said by its own states, cut or taut, never also by the cellar's line; Wenna asks for it only while it
    // can ring; the rats gone back into the race once beaten.
    expect(lowered).toContain('Observe cellar_1 at cellar when true "Black water runs under the floor. Grey daylight '
      + 'falls through the wheel-slot.".');
    expect(lowered).toMatch(/Event good_now_that_bell_rope[^\n]*\(state\(bellrope, taut\)\) "'Good\. Now/);
    expect(lowered).not.toMatch(/A real blade/);
    expect(lowered).toContain('when (yielded(rats, party)) and (at(rats, cellar)) { Retract at(rats, cellar). }');
  });
  it('arms its people as the script says, in words (OR-9900)', () => {
    expect(script).toMatch(/^ {4}a human warrior, with a light flail; he;/m);
    expect(lowered).toMatch(/Person miller "Aled Hale"[^}]*Carries light_flail\./);
    expect(lowered).toMatch(/Person wenna "Wenna Hale"[^}]*Carries handaxe\./);
    expect(lowered).toMatch(/Person captain "Captain Morrow"[^}]*Carries battleaxe\./);
  });
  it('gives Wenna, once free, something new to say of what has just happened (OR-9937)', () => {
    expect(lowered).toMatch(/Topic wenna_next with wenna "Ask Wenna what now" when \(travelsWith\(wenna, party\)\)/);
    expect(lowered).toContain('Topic wenna_gone with wenna "Ask Wenna where Morrow went" when (travelsWith(wenna, party))');
  });
});
describe('a voice in the dark (OR-9931)', () => {
  it('greets and lets go unseen, whatever the manner, where the company cannot see', () => {
    const dark = { sight: 'dark', kind: 'person', manner: 'grim', moment: 'first', bond: 'stranger', present: 'here' };
    expect(Voice.fitting('address', dark).map(l => l.id)).toEqual(['address.dark']);
    expect(Voice.fitting('farewell', dark).map(l => l.id)).toEqual(['farewell.dark']);
    // And in the light, no one goes "back to work" who has none (a prisoner in the wet pen).
    expect(Voice.table('farewell')!.lines.map(l => l.text).join(' ')).not.toMatch(/back to work/);
  });
});
describe("the shrine's roof (OR-9938)", () => {
  it('is one roof, thatch, and its leak is no rain falling now', () => {
    expect(readFileSync('data/generation/tables/faith.json', 'utf8')).not.toMatch(/roof of shingles/);
    expect(readFileSync('data/generation/town/bond.kyrt', 'utf8')).not.toMatch(/Rain has come in/);
  });
});
