import { describe, expect, it } from 'bun:test';
import { Processes } from '../../src/process/processes';
import { Tiny } from '../support/tiny';

// What an aim waits for, read of its condition: when it is due and with what, the hour before which it cannot end,
// when time alone ends it, what opens it, what bars a fact it wants, and where that is to be had (OR-11678). Each asked
// of a condition its author wrote out and of the same one by a name, two names deep, the aim's own and those of the
// rules and acts that end it.
class Spelt {
  // Each condition named in the text as <name: condition>, written out where it stands, or by a Query declared for it.
  static of(kyr: string, named: boolean): string {
    const queries: string[] = [];
    const body = kyr.replace(/<(\w+): ([^>]*(?:>=[^>]*)*)>/g, (_, name: string, means: string) => {
      queries.push(`Query ${name}Deep() means ${means}. Query ${name}() means ${name}Deep().`);
      return named ? `${name}()` : means;
    });
    return `${named ? [...new Set(queries)].join('\n') : ''}\n${body}\nGoal false.`;
  }
  static start(kyr: string, named: boolean): Promise<Tiny> {
    return Tiny.start(this.of(kyr, named), { horizon: ['services', 'needs', 'probing', 'belongings'] });
  }
  static async aim(kyr: string, named: boolean) {
    const t = await this.start(kyr, named), found = Processes.find(t.campaign, 't__aim');
    if (!found) { throw new Error('No aim is held'); }
    return found;
  }
}
const yard = `Place yard "the yard" is room outdoors. Place hall "the hall" is room outdoors.
  Passage door "the door" is passage between yard and hall. Company party "You" of 1 at yard.
  Relation called(group). Relation given(group). Relation sitting(place).`;
const debt = `${yard}
  Event met when <fifthDay: watch(clock) >= 576> and not called(party) "He comes." then { Assert called(party). }
  Event paid when <fifthDay: watch(clock) >= 576> and <inHand: quantity(party, gold) >= 100> and not called(party)
    "He is paid." then { Assert called(party). }
  Objective aim when not <done: called(party)> "Keep 100 coin.".`;
const hearing = `${yard}
  Rule opens when <seventhNoon: watch(clock) >= 900> { Assert sitting(hall). }
  Action give "Give the finding" at yard { Requires <sat: sitting(hall)>. Time 1. On success { Assert given(party). } Result "Given.". }
  Objective aim when not <done: given(party)> "Give the finding.".`;
const dusk = `${yard}
  Rule comes when <dusk: hour(clock) >= 19> { Assert sitting(yard). }
  Action sit "Sit out the day" at yard { Requires not <dusk: hour(clock) >= 19>. Time until hour 19. Result "It gets dark.". }
  Objective aim when not <done: sitting(yard)> "Be here when they come at dusk.".`;
const pit = `${yard}
  Initially Assert given(party). Initially Assert sitting(yard).
  Action wait_out "Sit in the straw" at yard { Requires given(actor) and sitting(yard). Time 6. Result "Nobody comes.". }
  Objective aim when <held: given(party) and sitting(yard)> "Nothing to do but wait.".`;
const valley = `${yard}
  Action lie "Lie by the stone until the road opens" at yard {
    Requires not (<open: hour(clock) >= 19 and dark() or given(party)>). Time until hour 19. Result "The road opens.". }
  Objective aim when not <done: called(party)> and not (<evening: hour(clock) >= 19>) toward yard "Wait until the road opens.".`;
const turf = `${yard}
  Action rest_on "Sit on till evening" at yard { Time until hour 19. Result "It is evening.". }
  Action cut "Cut turf" at yard { Requires not (<late: hour(clock) >= 19>). Time 1. On success { Assert called(actor). } Result "Cut.". }
  Objective aim when not <done: called(party)> "Cut the turf by day.".`;
const grant = `${yard}
  Thing grant "the grant" at yard { State shut "It is folded.". State read "The seal is the reeve's.".
    Change construe "Read the grant" from shut to read needing lore. }
  Entity seal: fact "The seal on the grant is the reeve's.".
  Observe seal_seen near yard when <isRead: state(grant, read)> "It is the reeve's seal." teaches seal.
  Objective aim when not <known: knows(party, seal)> "Find whose seal it is.".`;
const torc = `${yard}
  Person clerk "the clerk" at yard { Role "a clerk". Ancestry human. Peaceable. Pronouns she. }
  Entity said: fact "There is a crowbar in the hall.". Initially Assert established(said).
  Initially Assert knows(party, said). Initially Assert leadsTo(said, hall).
  Action hand(actor: group, site: place) "Hand it over" { Speaker clerk.
    Requires at(actor, site) and at(clerk, site) and holding(actor, crowbar). Time 1. On success { Assert given(actor). } Result "Given.". }
  Objective aim when <told: knows(party, said)> and not <done: given(party)> toward clerk "She will pay for a crowbar.".`;
const both = (kyr: string) => Promise.all([false, true].map(named => Spelt.aim(kyr, named)));
describe('a condition named and one written out', () => {
  it('are due alike, the day and the coin', async () => {
    const [written, named] = await both(debt);
    expect(written!.waitsOn.due).toEqual({ watch: 576, coin: 100 });
    expect(named!.waitsOn.due).toEqual(written!.waitsOn.due!);
  });
  it('wait alike for the hour before which nothing ends them, and for time alone', async () => {
    const [written, named] = await both(hearing);
    expect(written!.waitsOn.opens).toBe(900);
    expect(named!.waitsOn.opens).toBe(900);
    expect(written!.waitsOn.comes).toBeGreaterThanOrEqual(900);
    expect(named!.waitsOn.comes).toBe(written!.waitsOn.comes!);
  });
  it('are opened alike by an act that waits the time out, and by one that only passes it', async () => {
    for (const [kyr, act] of [[dusk, 'sit'], [pit, 'wait_out']] as const) {
      const [written, named] = await both(kyr);
      expect(written!.openings).toEqual([{ act: `t__${act}`, at: 't__yard' }]);
      expect(named!.openings).toEqual(written!.openings);
    }
  });
  it('end alike with the hour a story counts by, and are opened by the wait for it, whatever else would open it', async () => {
    const [written, named] = await both(valley);
    expect(written!.waitsOn.comes).toBeGreaterThan(0);
    expect(written!.openings).toEqual([{ act: 't__lie', at: 't__yard' }]);
    expect([named!.waitsOn.comes, named!.openings]).toEqual([written!.waitsOn.comes, written!.openings]);
  });
  it('are barred alike by the hour, once it is late', async () => {
    for (const named of [false, true]) {
      const t = await Spelt.start(turf, named);
      const bars = () => Processes.find(t.campaign, 't__aim')!.steps.map(x => x.bars.length);
      expect(bars()).toEqual([0]);
      await t.perform(t.campaign.offered().find(o => o.id.startsWith('t__rest_on'))!.id);
      expect(bars()).toEqual([1]);
    }
  });
  it('are barred alike from a fact seen only once something is so', async () => {
    const [written, named] = await both(grant);
    expect(written!.waitsOn.barred).toEqual([{ at: 't__yard', thing: 't__grant', needs: ['lore'] }]);
    expect(named!.waitsOn.barred).toEqual(written!.waitsOn.barred);
  });
  it('lead alike to where what is to be handed over is said to be', async () => {
    const [written, named] = await both(torc);
    expect(written!.waitsOn.fetched).toEqual(['t__hall']);
    expect(named!.waitsOn.fetched).toEqual(['t__hall']);
  });
});
