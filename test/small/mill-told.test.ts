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
  it("speaks of the life by no pronoun the script fixes (OR-9930)", () => {
    expect(action('bank_the_fire')).toContain("'And the stranger?' 'Dead, or near it.'");
    expect(lowered).not.toMatch(/threw (him|her)\b/);
  });
  it('keeps the straw rope in the gear, and says the gear was taken and how Aled is cut loose (OR-9933, OR-9934, OR-9935)', () => {
    expect(action('feel_through_the_straw')).toContain('Give 1 rope to actor.');
    expect(lowered).toContain('Rule dc_ambush_eased when (holding(party, rope))');
    expect(lowered).not.toMatch(/ropeFound/);
    expect(lowered).toMatch(/Observe pit_dark_\d+ at pit as felt [^\n]*"They took your gear/);
    expect(action('cut_aled_hale_loose_from_the_wheel_shaft')).toContain('"Cut Aled Hale loose"');
    expect(action('cut_aled_hale_loose_from_the_wheel_shaft')).toMatch(/Result "You cut the ropes with a sickle/);
  });
  it('says nothing stale of the bell-rope, the water and the rats (OR-9936)', () => {
    // The rope is told by its own states, and the weight over the steps only while it hangs there; each room the water
    // touches tells it by the water's state; the rats are gone back into the race once beaten.
    const steps = (told: string) => new RegExp(String.raw`Observe \w+ at cellar when ([^"]*) "${told}"`).exec(lowered)?.[1];
    expect([steps('[^"]*hung with an iron weight\\.'), steps('Daylight falls down the yard steps\\.')])
      .toEqual(['(state(bellrope, taut))', 'not (state(bellrope, taut))']);
    const water = [...lowered.matchAll(/Observe \w+ at (\w+)[^\n]*? when ([^\n"]*)"([^"\n]*)"/g)]
      .filter(([, , , told]) => /\brace\b|\bwater\b|drain has|has drained/i.test(told!));
    expect(new Set(water.map(m => m[1]))).toEqual(new Set(['pit', 'cellar', 'wheelpit', 'pen', 'bank']));
    expect(water.filter(([, , when]) => !/state\(sluice, (running|dry)\)/.test(when!)).map(m => m[3])).toEqual([]);
    expect(lowered).toContain('when (yielded(rats, party)) and (at(rats, wheelpit)) { Retract at(rats, wheelpit). }');
  });
  it('arms its people as the script says, in words (OR-9900)', () => {
    expect(script).toMatch(/^ {4}a human warrior, with a light flail; he;/m);
    expect(lowered).toMatch(/Person miller "Aled Hale"[^}]*Carries light_flail\./);
    expect(lowered).toMatch(/Person wenna "Wenna Hale"[^}]*Carries handaxe\./);
    expect(lowered).toMatch(/Person captain "Captain Morrow"[^}]*Carries battleaxe\./);
  });
  it('gives Wenna, once free, something to say of what has just happened (OR-9937)', () => {
    const said = (event: string) => new RegExp(String.raw`Event ${event} [^\n]*said by wenna`).exec(lowered)?.[0];
    expect(said('give_him_it\\w*')).toContain('(carries(party, tollsack)) and (travelsWith(wenna, party))');
    expect(said('they_rode_for_town\\w*')).toContain('(not holds(captain, yard)) and (travelsWith(wenna, party))');
  });
});
// The second careful reader's run (careful-reader-v3-2, 24 December): what is carried is in the gear by the dialect's
// own items, the count of the matches is said where it is so, and Aled's fate is one fact.
describe('the mill told true again', () => {
  it('says no count of the matches in the aim, which the felt line and the strike say as they fall (OR-10044)', () => {
    expect(lowered).toMatch(/Objective o_dark [^\n]*"Pitch dark\. Make a light\."/);
    expect(lowered).toMatch(new RegExp(String.raw`Observe pit_dark_\d+ at pit as felt when [^\n]*`
      + String.raw`matches\(party\) == 2\) "Pitch dark\. Two matches left\."`));
  });
  it('gives the iron bar into the gear, lays the silver where it is dug up, and takes it from the gear when given (OR-10042, OR-10043)', () => {
    expect(lowered).toContain('Item bar "Aled\'s iron bar" is crowbar nowhere.');
    expect(lowered).toContain('Item tollsack "the toll-silver" is toll_silver nowhere.');
    for (const drawn of ['draw_the_bar', 'let_the_wheel_go']) {
      expect(action(drawn)).toContain('Assert handed(bar, actor).');
    }
    expect(action('lift_the_loose_flag')).toContain('Assert at(tollsack, wheelpit).');
    expect(action('lever_the_grating')).toContain('carries(actor, bar)');
    expect(action('give_morrow_the_toll_silver')).toMatch(/carries\(actor, tollsack\)[^]*Assert handed\(tollsack, captain\)\./);
  });
  it('reads Aled dead only when he is slain, never a fall at no hit points; cut down only by himself up (OR-10047)', () => {
    const slain = String.raw`\(memberOf\(\?m, miller\) and slain\(\?m\)\)`;
    expect(lowered).toMatch(new RegExp(`Observe yard_\\d+ at yard when ${slain}[^\\n]*hangs from his own wheel`));
    expect(lowered).not.toMatch(/dead\(miller\)/);
    // Up by his own group, or, gone with the company, by his body there (OR-10123: a joined group is never able).
    expect(lowered).toMatch(
      /Event aled_cuts_the_noose[^\n]*\(able\(miller\) or \(joinedAs\(\?m, miller\) and awake\(\?m\)\)\)/);
  });
  it('teaches the threat by what is heard, the whisper in the dark as the hour has it (OR-10046)', () => {
    const told = [...lowered.matchAll(/Observe pit_dark_\d+ at pit of wenna as sound [^\n]*teaches threat\./g)];
    expect(told.map(([l]) => /"'(.*?),?'/.exec(l)?.[1])).toEqual(['Morrow hangs my father at noon',
      "They", "They"].map(x => x === 'They' ? expect.stringMatching(/^They/) as unknown as string : x));
  });
});
describe('a voice in the dark (OR-9931)', () => {
  it('greets and lets go unseen, whatever the manner, where the company cannot see', () => {
    const dark = { sight: 'dark', kind: 'person', manner: 'grim', moment: 'first', bond: 'stranger', present: 'here' };
    expect(Voice.fitting('address', dark).map(l => l.id)).toEqual(['address.dark', 'address.dark.2']);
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
