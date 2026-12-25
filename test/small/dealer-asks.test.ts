import { describe, expect, it } from 'bun:test';
import { StandingTown as S } from '../support/standing-town';
import type { Tiny } from '../support/tiny';
import { RegionWoods } from '../../src/world/region-woods';
import { SettlementArchetypes } from '../../src/world/settlement-archetypes';
import type { Settlement } from '../../src/world/region-writer';

// The first town's people start things, and remember how they came out (OR-10824; OR-149: "people who ask, interrupt,
// refuse and take initiative"): the one who buys what the wild gives, once the company is bound for the stones, says
// who went there before it and asks who goes with it; someone at the fire who hears that it knows no one puts in a
// word; come back up, it is asked after her; carrying her bell, where it lay; and what was done with the bell is read
// by what they say next. In a fragment (StandingTown), the company already bound there.
const keeper = S.nature('provider');
const bound = async (more = '') => {
  const t = await S.start(keeper, l => `${l}\nInitially Assert oak_wood_bound(party).\n${more}`);
  await t.play('To the green', "To Finnan's house", '^Talk to Finnan');
  return t;
};
const answers = (t: Tiny) => S.labels(t).filter(l => /^(Say|Hold)/.test(l));
const down = async (t: Tiny, ...there: string[]) => {
  await t.play('?^Take your leave', 'To the green', '>t__oak_ud', ...there, '>t__oak_green');
};
describe('the one who buys what the wild gives', () => {
  it('says whose mother went alone, asks who goes with the company, and is kept', async () => {
    const t = await bound();
    expect(S.told(t)).toMatch(/'My mother kept the shrine here,' says Finnan\. .*Who goes with you\?'/);
    expect(S.holds(t, 'knows', 'party', 't__oak_mother')).toBe(true);
    // Their speech, though it teaches: no wonder of the place, set apart.
    const line = t.leaf.exchange?.lines.find(l => l.text.includes('My mother'));
    expect([line?.kind, line?.by] as unknown[]).toEqual(line ? ['speech', 'Finnan'] : [undefined, undefined]);
    expect(answers(t)).toEqual(['Say you know no one here', 'Say you go better alone']);
    await t.play('^Say you go better alone');
    expect(S.told(t)).toMatch(/'So she said,' says Finnan\. 'Come and tell me when you're back\.'/);
    expect(S.told(t)).not.toContain('Thea');
  });
  it('is overheard: whoever at the fire would come puts in a word, and is no stranger after', async () => {
    const t = await bound();
    await t.play('^Say you know no one here');
    expect(S.told(t)).toMatch(/'I'm sitting right here,' says Thea from the fire\. 'Ask me\.'/);
    await t.play('^Take your leave', '^Talk to Thea');
    expect(S.told(t)).not.toMatch(/new face|don.t know you|stranger/i);
    // One who has said already that they would come has nothing to put in.
    const said = await bound('Initially Assert willing(oak_traveller, party).');
    await said.play('^Say you know no one here');
    expect(S.told(said)).not.toContain('sitting right here');
  });
  it('asks after her when the company comes back up, and says where to look', async () => {
    const t = await bound();
    await t.play('^Say you go better alone');
    await down(t);
    await t.play("To Finnan's house", '^Talk to Finnan');
    expect(S.told(t)).toMatch(/'You went down,' says Finnan\. 'Did you see anything of my mother\?'/);
    await t.play('^Say you found no one');
    expect(S.told(t)).toMatch(/Search the stair under the fallen stones, if you go again/);
    expect(S.holds(t, 'knows', 'party', 't__oak_bell_lost')).toBe(true);
  });
  // The gold follower of 24 December (gold-follower-v3-1, P57 to P109) was told "the foot of the stair", went twice to
  // the room of that name in the deep below, and never found her (OR-11210).
  it('makes an aim of where to look, whose gold goes to the stair and to the search, past a room called its foot', async () => {
    const t = await bound('Place oak_low "the foot of the stair" is room within oak at 1, 8 underground. '
      + 'Passage oak_lower "the lower steps" is steps between oak_ud and oak_low.');
    await t.play('^Say you go better alone');
    await down(t, '>t__oak_low', '>t__oak_ud');
    await t.play("To Finnan's house", '^Talk to Finnan', '^Say you found no one');
    await t.perform('follow:t__oak_bell_find');
    expect(t.screen.aims?.find(a => a.followed)?.text)
      .toBe("Search the stair under the fallen stones for the shrine's bell.");
    const gold = () => t.glance.acts.filter(a => a.continues).map(a => a.choice);
    await t.play('?^Take your leave');
    expect(gold()).toEqual(['exit:t__oak_green']);
    await t.play('To the green');
    expect(gold()).toEqual(['exit:t__oak_ud']);
    await t.play('>t__oak_ud');
    expect(gold()).toEqual(['company/0:Search here']);
    await t.play('Search here');
    await t.play('Take');
    // Found, it is taken on to whoever is to hang it.
    expect(t.screen.aims?.find(a => a.followed)?.text).toContain("Take the shrine's bell to Samwise");
    expect(gold()).toEqual(['exit:t__oak_green']);
  });
  it('asks where the bell was, will not take it, and hears it hung', async () => {
    const t = await bound(), before = S.standing(t, 'innkeeper');
    await t.play('^Say you go better alone');
    await down(t, 'Search here', 'Take');
    await t.play("To Finnan's house", '^Talk to Finnan');
    expect(S.told(t)).toMatch(/Finnan has seen the bell\. 'Where was it\?'/);
    expect(answers(t)).toEqual(['Say it lay at the stair under the fallen stones', 'Hold the bell out to Finnan']);
    await t.play('^Hold the bell out to Finnan');
    expect(S.told(t)).toMatch(/'No,' says Finnan\. 'Give it to Samwise\. I want to hear it\.'/);
    await t.play('^Take your leave', 'To the green', 'To the shrine of Lugh', '?^Talk to Samwise',
      '^Give Samwise the bell from under the stones', '?^Take your leave', 'To the green', "To Finnan's house");
    expect(S.told(t)).toMatch(/'I heard the bell,' says Finnan\. 'I was at the door before I knew why\.'/);
    expect(S.standing(t, 'innkeeper') - before).toBe(3);
  });
  it('says what it is to see the bell for sale', async () => {
    const t = await bound();
    await t.play('^Say you go better alone');
    await down(t, 'Search here', 'Take');
    await t.play("To Levan's store", '?^Talk to Levan', '?^Say you wanted more light', 'Sell › A bronze hand-bell',
      '?^Take your leave', 'To the green', "To Finnan's house");
    expect(S.told(t)).toMatch(/'Levan has my mother's bell on a shelf,' says Finnan\. 'With a price on it\.'/);
  });
});
describe('what the store lays in', () => {
  it('is what the company says it wanted under the stones, by the next day', async () => {
    const t = await S.start(keeper), oil = () => t.world.number({ kind: 'call', name: 'shelf', args: ['t__oak_merchant', 'lamp_oil'] });
    await t.play('To the green', '>t__oak_ud', '>t__oak_green', "To Levan's store", '^Talk to Levan');
    expect(S.told(t)).toMatch(/What did you want most, down there\?'/);
    const before = oil();
    await t.play('^Say you wanted more light');
    expect([oil(), S.told(t)]).toEqual([before, expect.stringMatching(/'Oil,' says Levan, and chalks it up/)]);
    await t.play('?^Take your leave', 'Wait until dark', 'Wait until first light', 'Wait until dark', 'Wait until first light');
    expect(oil()).toBe(before + 4);
  });
});
// Written once for the four archetypes' towns (OR-10824), each archetype's own words of its wild put in.
describe('the dealer\'s talk, written once', () => {
  for (const archetype of SettlementArchetypes.all) {
    it(`is said of the ${archetype.id} in its own words`, () => {
      const text = RegionWoods.lines({ id: 'n', name: 'Newmeet' } as Settlement,
        { w: 'n_ud', site: 'the barrow', old: 'the Barrow-Kin', sky: ['fair'], archetype }).join('\n');
      for (const topic of ['asked', 'why', 'why_herbs', 'why_stones', 'plant', 'plant_unknown', 'burners_told']) {
        expect(text.split(`Topic n_wood_${topic} with`)).toHaveLength(2);
      }
      // Every word of theirs is put in: what is left in braces is Kyr's own (someone's name, the one taught).
      const said = [...text.matchAll(/"([^"\n]*\{n_innkeeper\}[^"\n]*)"/g)].map(m => m[1]!);
      expect(said.flatMap(l => [...l.matchAll(/\{(\w+)\}/g)].map(m => m[1]!))
        .filter(x => !['n_innkeeper', 'n_priest', 'pupil', 'n_traveller'].includes(x))).toEqual([]);
      expect(said.length).toBeGreaterThan(10);
    });
  }
});
