import { describe, expect, it } from 'bun:test';
import { StandingTown as S } from '../support/standing-town';
import { Tiny } from '../support/tiny';
import { WaysShown } from '../support/ways-shown';

// The shrine's bell found and brought home, one sequence from the press before it is found to a later day (OR-12640),
// in four ways: the leader carries it or a companion does, and the tinker's account has been heard or never has. A
// blind player had come home with the bell in her companion's pack, been told of it in her own and spoken to of a
// tinker nobody had named, and led to the store to sell it (returner-v3-2). Every mend before had been held by a spec
// of its own moment, and the next moment had failed.
const bell = 't__oak_shrine_bell', finnan = 't__oak_innkeeper';
const leader = 't__member_party_1', thea = 't__member_oak_traveller_person';
const home = "To Finnan's house";
class Home {
  // With Thea come along, and Finnan asked about the bell or not, down the stair and the bell in sight.
  static async start(heard: boolean): Promise<Tiny> {
    const kyr = S.kyr(S.nature('provider'))
      .replace(/Goal false\.$/, 'Initially Assert willing(oak_traveller, party). Initially Set hire(oak_traveller) to 0.\nGoal false.');
    const t = await Tiny.start(kyr, { horizon: [...S.horizon, 'people', 'inhabitants', 'needs', 'care'],
      seed: 'standingWith', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never] });
    await t.play('To the green', home, '(Take|Ask) Thea (on|to join)', 'To the green');
    if (heard) { await t.play(home, '?^Talk to Finnan', "^Ask Finnan about the shrine's bell", '?^Take your leave', 'To the green'); }
    return t.play('>t__oak_ud', 'Search here');
  }
  // The rows of the page's first four, by their words.
  static rows(t: Tiny): string[] { t.look(); return WaysShown.page(t)!.rows.map(r => r.label); }
  static sells(t: Tiny): boolean { return t.look().glance.acts.some(a => /, to sell /.test(a.label)); }
  static carriers(t: Tiny): string[] { return [leader, thea].filter(m => S.holds(t, 'ownedItem', bell, m)); }
  static async said(t: Tiny, ...steps: string[]): Promise<string> { await t.play(...steps); return S.told(t).trim(); }
}
describe.each([[leader, false], [leader, true], [thea, false], [thea, true]])('the bell come home with %s, the tinker heard of: %p',
  (who, heard) => {
    it('is known at the door, answered for, hung, and spoken of again on a later day', async () => {
      const t = await Home.start(heard);
      await t.perform(`take_item(party,${bell},oak_bell_kind,${who},t__oak_ud)`);
      expect(Home.carriers(t)).toEqual([who]);
      await t.play('>t__oak_green');
      expect(Home.rows(t)).toContain(home);
      // What Finnan says of it is of the bell, in nobody's pack, and of a tinker only as the company was told of him.
      expect(await Home.said(t, home)).toStartWith(heard
        ? "'So the tinker threw it away,' says Finnan, seeing the bell. 'Take it to Samwise.'"
        : "'That was my mother's,' says Finnan, seeing the bell. 'A tinker went off with it. Take it to Samwise.'");
      // Told whose it is and who is to have it, the company is led to nobody to sell it (OR-12643), and Finnan, with
      // something to ask, is on the page (OR-12642).
      expect([Home.sells(t), Home.rows(t)]).toEqual([false, expect.arrayContaining(["Resolve to take the shrine's bell to Samwise",
        'Talk to Finnan'])]);
      expect(await Home.said(t, '^Talk to Finnan')).toContain("'Where was her bell?' says Finnan.");
      await t.play('^Say it was under the bottom step', '^Take your leave', 'To the green');
      expect([Home.sells(t), Home.rows(t)]).toEqual([false, expect.arrayContaining(["Resolve to take the shrine's bell to Samwise"])]);
      await t.play('To the shrine of Lugh', '?^Talk to Samwise', '^Give Samwise the bell');
      expect([Home.carriers(t), S.holds(t, 'keeps', 't__oak_priest', bell)]).toEqual([[], true]);
      await t.play('?^Take your leave', 'To the green', 'Wait until dark', 'Wait until first light');
      expect(Home.rows(t)).toContain(home);
      expect(await Home.said(t, home)).toContain("'I heard the bell,' says Finnan. 'I was at the door before I knew why.'");
      expect(S.holds(t, 'asks', finnan, 'party')).toBe(false);
    });
  });
