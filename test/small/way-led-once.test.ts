import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { LedAgain } from '../../src/presentation/led-again';
import { LedPages } from '../../src/presentation/led-pages';
import { Promotion, type Candidate, type Situation } from '../../src/presentation/promotion';
import type { Promoted } from '../../src/presentation/glance-types';

// The gold never goes round (AT-14), held for every lead, of any setting (OR-2096): a way the page led with and the
// company took, nothing happened since, is not led again from where it was taken, so that the page never leads twice
// between two rooms with nothing changed; and a change counts once toward the story's mark, so that what is only done
// again (an ear laid to the same stone, its listening let go on leaving) moves nothing. On the reference seed the page
// had led a mage between the barrow's forecourt and its back-stone and back, then out to the stair and in again, then
// between the stair and the fallen stones four times over, an ear to the humming stone on each visit.
// Two sites side by side, each walked through: the way out of each is into the other.
const sites = `
  Place hill "the hill" is wilderness.
  Place barrow "the barrow" is site within hill.
  Place mouth "the forecourt" is room within barrow indoors.
  Place back "the back-stone" is room within barrow indoors.
  Place halls "the halls below" is site within hill.
  Place foot "the foot of the stair" is room within halls indoors.
  Place bones "the hall of bones" is room within halls indoors.
  Passage way_in "the way in" is doorway between hill and mouth.
  Passage through "the passage" is doorway between mouth and back.
  Passage stair "the stair down" is stair between back and foot.
  Passage arch "the arch" is doorway between foot and bones.
  Company party "You" of 1 at back.
  Initially Assert been(party, hill). Initially Assert been(party, mouth). Initially Assert been(party, back).
  Initially Assert been(party, foot).
  Goal false.`;
// A marvel that hums whenever an ear is laid to it, and the room beside it.
const stone = `
  Place stones "the fallen stones" is room outdoors.
  Place ride "the old ride" is room outdoors.
  Passage slope "the slope" is path between stones and ride.
  Thing doorstone "the humming stone" at stones { Marvel. Tries listening. State still "A stone lies on its back.". }
  Company party "You" of 1 at stones.
  Goal false.`;
describe('a way led once', () => {
  it('is not led again from where it was taken, nothing happened since', async () => {
    const t = await Tiny.start(sites, { horizon: ['inhabitants'] });
    const led = new Set<string>(), walked: string[] = [];
    for (let i = 0; i < 12; i++) {
      const lead = t.glance.acts[0];
      if (!lead?.command) { break; }
      const way = `${t.where()}|${lead.command}|${lead.why}|${LedAgain.of(t.campaign).mark}`;
      expect([walked.join(' / '), led.has(way)]).toEqual([walked.join(' / '), false]);
      led.add(way);
      walked.push(lead.label);
      await t.perform(lead.command);
    }
    // The hall of bones not yet been to, the page had led into it, and then on (each way out into the other site).
    expect(walked).toContain('To the hall of bones');
  });
  it('counts a change once: an ear laid to the same stone again moves no mark', async () => {
    const t = await Tiny.start(stone, { horizon: ['inhabitants', 'probing'] });
    const listen = 'listen(t__doorstone)';
    await t.perform(listen);
    await t.perform('go(t__slope,t__ride)');
    await t.perform('go(t__slope,t__stones)');
    const mark = LedAgain.of(t.campaign).mark;
    expect(t.journey.holds('tried', 't__doorstone', 'listening')).toBe(false);
    await t.perform(listen);
    expect(t.journey.holds('tried', 't__doorstone', 'listening')).toBe(true);
    expect(LedAgain.of(t.campaign).mark).toBe(mark);
  });
  // Where nothing leads but the ways themselves, one led and taken from here once, however the company came back, is
  // the last of them to lead: the store at Streamhold, its keeper left without a word, had led again and again from the
  // landing, the first of its ways.
  it('gives its place among the bare ways to one not taken yet', async () => {
    const t = await Tiny.start(stone, { horizon: ['inhabitants', 'probing'] });
    const way = (id: string, order: number) => ({ choice: id, command: `go(t__slope,${id})`, label: id, kind: 'way',
      whys: [], order, marks: [], visited: true }) as Candidate;
    const ways = [way('t__ride', 0), way('t__store', 1)], bare = () =>
      Promotion.pick(LedAgain.hold(t.campaign, 't__stones', ways), {} as Situation).map(a => a.choice);
    expect(bare()).toEqual(['t__ride', 't__store']);
    LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [{ choice: 't__ride', command: 'go(t__slope,t__ride)', why: 'way' } as Promoted], []) });
    await t.perform('go(t__slope,t__ride)');
    LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [], []) });
    await t.perform('go(t__slope,t__stones)');
    expect(bare()).toEqual(['t__store', 't__ride']);
  });
  // The aim's gold never turns back on itself: led out for the aim to a place already been, nothing come of it, the way
  // straight back is not the aim's; led out for anything else, an aim only held among it, it is (OR-8125: Wrayford's
  // gatehouse and the road; OR-11780: the light-box, and the stones).
  it('is not led straight back for the aim where the aim has just led the company out', async () => {
    const back = async (out: Promoted['why']) => {
      const t = await Tiny.start(stone, { horizon: ['inhabitants', 'probing'], unread: true });
      await t.through(...['t__ride', 't__stones'].map(to => `go(t__slope,${to})`));
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [{ choice: 't__ride', command: 'go(t__slope,t__ride)', why: out } as Promoted], []) });
      await t.perform('go(t__slope,t__ride)');
      return LedAgain.hold(t.campaign, 't__ride', [{ choice: 't__stones', command: 'go(t__slope,t__stones)',
        label: 'back', kind: 'way', whys: ['toward'], order: 0, marks: [], visited: true } as Candidate])[0]!.held ?? false;
    };
    expect([await back('advance'), await back('leads'), await back('held')]).toEqual([true, false, false]);
  });
  // A way led for no aim, gone by and come back from as the page led, waits for something of where it goes or of the
  // aim, a night or a companion among them: out of Goldrest by the north-west road, in again by the only way there is,
  // and out once more for anything done in the town meanwhile (OR-11721).
  it('is not led out again for what is done where the company came back to, but is after a night or a hire', async () => {
    const after = async (act: RegExp) => {
      const t = await Tiny.start(stone.replace('Goal false.', `Person isot "Isot" at stones { Role "a sellsword".
          Ancestry human. Peaceable. Pronouns she. }
        Topic hire with isot "Ask Isot to join you" when not travelsWith(isot, actor) { Says "'Aye.'".
          On discuss { Assert travelsWith(isot, actor). } }
        Goal false.`), { horizon: ['inhabitants', 'probing', 'services'] });
      const go = async (to: string, why: Promoted['why']) => {
        const command = `go(t__slope,${to})`;
        LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [{ choice: to, command, why } as Promoted], []) });
        await t.perform(command);
      };
      const held = () => LedAgain.hold(t.campaign, 't__stones', [{ choice: 't__ride', command: 'go(t__slope,t__ride)',
        label: 'out', kind: 'way', whys: ['out'], order: 0, marks: [], visited: true } as Candidate])[0]!.held ?? false;
      await go('t__ride', 'out');
      await go('t__stones', 'entry');
      const { mark } = LedAgain.of(t.campaign);
      await t.perform('listen(t__doorstone)');
      const listened = [LedAgain.of(t.campaign).mark > mark, held()];
      await t.perform(t.campaign.offered().find(o => act.test(o.id))!.id);
      return [...listened, held()];
    };
    expect(await after(/^(wait_for|camp|rest)/)).toEqual([true, true, false]);
    expect(await after(/^t__hire/)).toEqual([true, true, false]);
  });
});
