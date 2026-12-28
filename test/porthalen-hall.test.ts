import { KnownWays } from '../src/presentation/known-ways';
import { describe, expect, it } from 'bun:test';
import { FirstQuarter } from '../scripts/first-quarter';
import { AutoplayRun } from '../src/autoplay/run';
import { Pursuit } from '../src/session/pursuit';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import type { Quarter } from '../scripts/first-quarter';
import { Played } from './support/played';

// Gold that leads where nothing is gold (OR-171), on the first quarter hour's walk (iscoed, a warrior, the kin life):
// the reeve's receipt read, its aim (hold it up against the Hall's seal, in the muniment room) went to Porthalen
// Hall, and the forecourt led into the great hall and the great hall back out to the forecourt, fifty times. Inside a
// site, toward a room no known way reaches, a way on into it is the step, never one back (Glance.toward). The library
// found, the press-door to the muniments locked, and nothing in the company to open it (the old key, lockwork, a
// crowbar), the aim's place is shut to it: no step, and the need says so (Shut), as a keeper beyond the company is
// (Guarded, OR-167), from anywhere on the way. And the lettered flag's aim, its ring to be found in the ossuary, had
// been gold on into the crypt, and from the crypt back (OR-168): where what an aim waits on lies here, no way out is
// its step.
const fro = (q: Quarter, steps = q.steps) => steps.map(x => x.place)
  .filter((p, i, all) => i > 1 && p === all[i - 2] && p !== all[i - 1]).length;
// Below: the steps under the town and in the sites (Step.under). Over the country, out of the undercroft and on toward
// the Rì's dragon, the walk is the gold-follower's at an aim's step said across the hex with no map carried (OR-7112),
// which led to the march-stone of Brynach and nothing gold there, and back to Gatesend (3 times on main, 8 once the
// fights went otherwise on the keyed dice): not the to-and-fro below this guards (OR-168).
const below = (q: Quarter) => fro(q, q.steps.filter(x => x.under));
const spec = { seed: 'iscoed', origin: 'kin', policy: 'gold' as const, steps: 1,
  protagonist: { name: 'Wenna', raceId: 'human', classId: 'warrior' } };
describe('Porthalen Hall, by the gold', () => {
  // The way in is the mage's: a warrior is told at the landing, the receipt read, that the grant wants lore she has
  // not got, and the ways toward a place shut to the company are not led (OR-411: never its ways, which go on toward
  // what is shut). The fight the warrior's walk had met was the Hall cellar's rats, come to by the dead man's tablet,
  // read off the bar; it is the innkeeper's to hand over now (OR-370), and the rats are the press key's chain
  // (test/press-key).
  it('goes on into the Hall to the press-door, and is told it is shut, not walked to and fro', async () => {
    // Twenty steps (from fourteen, thread-1130): with each talk's row bearing what its replies teach, the walk asks the
    // five at the landing who have something to tell before the receipt, then goes the same way into the Hall.
    // The receipt is read first, as its reader would who means to go there: with nothing read, the notice's first job
    // is what is led to (OR-12910).
    const q = await FirstQuarter.walk('iscoed', 'kin', 'mage',
      { steps: 20, asked: ['change_thing(region__s1_receipt_a_read)'] });
    const places = q.steps.map(x => x.place);
    expect(places).toContain('the library');
    expect(q.steps.map(x => x.command)).toContain('push(region__s1_manor_press)');
    expect(fro(q)).toBeLessThanOrEqual(3);
    // Walked to the press-door and back to the forecourt: the aim's place is shut, said as a need, and nothing gold.
    const s = await AutoplayRun.start(spec, AutoplayRun.empty()), c = s.campaign;
    for (const x of ['change_thing(region__s1_receipt_a_read)', 'go(region__s1_manor_avenue,region__s1_manor_front)',
      'go(region__s1_manor_door,region__s1_manor_hall)', 'go(region__s1_manor_libdoor,region__s1_manor_library)',
      'push(region__s1_manor_press)', 'go(region__s1_manor_libdoor,region__s1_manor_hall)',
      'go(region__s1_manor_door,region__s1_manor_front)']) {
      // (The Hall's avenue off the home fields, its quarter: KnownWays.quarterFirst, OR-8098.)
      for (const a of KnownWays.quarterFirst(c, x)) { await Played.leg(s, a); }
    }
    Pursuit.follow(c, 'region__s1_rooke_aim_seal');
    const screen = ScreenModel.build(c), g = Narrator.leaf(c, screen).glance!;
    expect(screen.place.name).toBe('the forecourt of Porthalen Hall');
    expect(g.acts.filter(a => a.continues)).toEqual([]);
    expect(g.continuance).toMatchObject({ kind: 'frontier', need: true });
    // A warrior: the grant beyond the press-door wants lore she has not got, and that is said first (OR-175).
    expect(g.need ?? []).toContain('The road-grant in the press: it wants lore, and the company has none of it.');
  }, 600000);
  it('looks for the lettered flag\'s ring in the ossuary, not on into the crypt, and is not walked to and fro below', async () => {
    // (The buck rat worn down first, as in test/first-quarter: OR-11018.)
    const q = await FirstQuarter.walk('iscoed', 'debt', 'warrior', { steps: 70, asked: [
      'region__s1_u_notice_read(party,region__s1_green)', 'go(region__s1_shop_door,region__s1_shop)',
      'region__s1_u_rats_job_ask'], worn: ['region__s1_u_buck'] });
    expect(q.steps.map(x => x.command)).toContain('region__s1_u_flag_pressed(party,region__s1_u_undercroft)');
    expect(below(q)).toBeLessThanOrEqual(4);
    // The ring is found now where the rats come up into the drain turned it over (OR-413, OR-414: the second trip's
    // search, led), so the flag is pressed before the ossuary is come to, and the walk is never led on into the crypt
    // for it.
    const commands = q.steps.map(x => x.command), pressed = commands.indexOf('region__s1_u_flag_pressed(party,region__s1_u_undercroft)');
    expect(commands.indexOf('search(region__s1_u_drain)')).toBeLessThan(pressed);
    const ossuary = q.steps.findIndex(x => x.place === 'the ossuary');
    expect(ossuary < 0 || ossuary > pressed).toBe(true);
  }, 600000);
});
