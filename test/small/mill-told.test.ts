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
    expect(action('cut_aled_hale_loose_from_the_wheel_shaft')).toContain('"Cut Aled Hale loose"');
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
// The second careful reader's run (careful-reader-v3-2, 24 December): what is carried is in the gear by the dialect's
// own items, the count of the matches is said where it is so, and Aled's fate is one fact.
describe('the mill told true again', () => {
  it('says no count of the matches in the aim, which the felt line and the strike say as they fall (OR-10044)', () => {
    expect(lowered).toContain('Objective o_dark when');
    expect(lowered).toMatch(/Objective o_dark [^\n]*"Pitch dark\. Make a light\."/);
    expect(lowered).not.toMatch(/and three matches/);
  });
  it('gives the iron bar and the toll-silver into the gear, and takes the silver from it when given (OR-10042, OR-10043)', () => {
    expect(lowered).toContain('Item bar "Aled\'s iron bar" is crowbar nowhere.');
    expect(lowered).toContain('Item tollsack "the toll-silver" is toll_silver nowhere.');
    expect(action('take_the_iron_bar_off_the_wheel_shaft')).toContain('Assert handed(bar, actor).');
    expect(action('lift_the_wheel_pit_flags_and_dig')).toContain('Assert handed(tollsack, actor).');
    expect(action('lever_up_the_race_grating_and_pull_wenna_out')).not.toContain('barTaken');
    expect(action('give_morrow_the_toll_silver')).toMatch(/carries\(actor, tollsack\)[^]*Assert handed\(tollsack, captain\)\./);
  });
  it('reads Aled dead only when he is slain, never a fall at no hit points; cut down only by himself up (OR-10047)', () => {
    const slain = String.raw`\(memberOf\(\?m, miller\) and slain\(\?m\)\)`;
    expect(lowered).toMatch(new RegExp(`Observe yard_\\d+ at yard when ${slain}[^\\n]*hangs from the rim`));
    expect(lowered).not.toMatch(/dead\(miller\)/);
    // Up by his own group, or, gone with the company, by his body there (OR-10123: a joined group is never able).
    expect(lowered).toMatch(
      /Event aled_cuts_the_noose[^\n]*\(able\(miller\) or \(joinedAs\(\?m, miller\) and awake\(\?m\)\)\)/);
    expect(lowered).not.toMatch(/the riders laugh/);
  });
  it('teaches the threat by what is heard: the whisper in the dark and Morrow at the grate (OR-10046)', () => {
    expect(lowered).toMatch(/Observe pit_dark_2 at pit of wenna as sound [^\n]*teaches threat\./);
    expect(lowered).toMatch(/Event light_down_there_good_hear_me [^\n]*said by captain teaches threat/);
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
