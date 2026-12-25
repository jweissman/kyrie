import { describe, expect, it } from 'bun:test';
import { InspectTool } from '../../src/cli/inspect-tool';
import { Tiny } from '../support/tiny';

// Where someone is, as an author moves them (AU-38, The Warm Wall's friction: found by trying, the guide silent). A
// person or a company is in one place, so `Assert at(…)` alone moves them there, and `Retract at(person, ?p)` takes a
// person out of the world, in a Rule and in an act alike: an act's changes are written by what its Requires finds
// (OR-11240: it had told its Result and left her where she was). The sentences of doc/dev/authoring.md (§3, Actions)
// are these cases.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place barn "the barn" is room at 1, 0.
  Passage door "the barn door" is door between yard and barn.
  Company party "You" of 1 at yard.
  Person nan "Nan" at yard { Role "a drover". Ancestry human. Peaceable. Pronouns she. }
  Person hob "Hob" at barn { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Relation dismissed(group).
  Action send "Send Nan to the barn" at yard { Requires at(nan, yard). On success { Assert at(nan, barn). }
    Result "Nan goes in.". }
  Action slip "Slip into the barn" at yard { On success { Assert at(actor, barn). } Result "You are in the barn.". }
  Action dismiss "Send Nan away" at barn { Requires not dismissed(nan). On success { Assert dismissed(nan). }
    Result "Nan goes off down the road.". }
  Rule nan_goes when dismissed(nan) and at(nan, ?p) { Retract at(nan, ?p). }
  Action part "Send Hob home" at barn { Requires at(hob, barn). On success { Retract at(hob, barn). }
    Result "Hob goes home.". }
  Action home(actor: group) "Send Nan home, wherever she is" { Requires at(nan, ?p). On success { Retract at(nan, ?p). }
    Result "Nan goes home.". }
  Topic fetch with hob "Ask Hob to walk Nan home" when at(nan, ?p) and not dismissed(nan) {
    Says "'Aye,' says Hob.". On discuss { Retract at(nan, ?p). } }
  Relation token(place).
  Action hand "Hand the tokens round" at yard { On success { Assert token(yard). Assert token(barn). }
    Result "Two tokens, two doors.". }
  Action lose "Lose the barn's token" at yard { Requires token(barn). On success { Retract token(barn). }
    Result "It is gone down the drain.". }
  Action spend "Take back the token" at yard { Requires token(?at). On success { Retract token(?at). }
    Result "The token is back in the box.". }
  Goal false.`;
class Yard {
  static start(): Promise<Tiny> { return Tiny.start(yard, { horizon: [] }); }
  // Everywhere the world has someone, by the fact itself.
  static places(t: Tiny, who: string): string[] {
    return [...t.campaign.world.related('at')].filter(r => r.args[0] === who).map(r => r.args[1]!);
  }
  static here(t: Tiny): string[] { return t.screen.people.map(p => p.name); }
}

describe('where someone is, as an author moves them', () => {
  it('a person asserted at a place is there and no longer where they were', async () => {
    const t = await Yard.start();
    expect(Yard.places(t, 't__nan')).toEqual(['t__yard']);
    await t.play('Send Nan to the barn');
    expect(Yard.places(t, 't__nan')).toEqual(['t__barn']);
    expect(Yard.here(t)).toEqual([]);
  });
  it('the one who acts asserted at a place is the company moved there', async () => {
    const t = await Yard.start();
    await t.play('Slip into the barn');
    expect(Yard.places(t, 'party')).toEqual(['t__barn']);
    expect(t.screen.place.id).toBe('t__barn');
    expect(Yard.here(t)).toEqual(['Hob, a carter']);
  });
  it('a person retracted from wherever a rule finds them is out of the world, or from a place an act names', async () => {
    const t = await Yard.start();
    await t.play('Send Nan to the barn', 'Slip into the barn');
    expect(Yard.here(t)).toEqual(['Nan, a drover', 'Hob, a carter']);
    await t.play('Send Nan away');
    expect(Yard.places(t, 't__nan')).toEqual([]);
    expect(Yard.here(t)).toEqual(['Hob, a carter']);
    await t.play('Send Hob home');
    expect(Yard.places(t, 't__hob')).toEqual([]);
    expect(Yard.here(t)).toEqual([]);
  });
  it('an act takes a person from wherever its Requires finds them, as a rule does', async () => {
    const t = await Yard.start();
    await t.play('Send Nan home, wherever she is');
    expect(Yard.places(t, 't__nan')).toEqual([]);
    expect(Yard.here(t)).toEqual([]);
    // The same operator while the same is found, so that what is kept by it holds.
    const again = await Yard.start(), { operators } = again.campaign, home = operators.found(again.world, 't__home(party)');
    expect(home!.found).toEqual({ '?p': 't__yard' });
    expect(operators.found(again.world, 't__home(party)')).toBe(home!);
    const asked = await Yard.start();
    await asked.play('Send Nan to the barn', 'Slip into the barn', 'Ask Hob to walk Nan home');
    expect(Yard.places(asked, 't__nan')).toEqual([]);
    expect(Yard.here(asked)).toEqual(['Hob, a carter']);
  });
  it('an act that finds two things to write by is not offered, and says which variable; with one, it is', async () => {
    const t = await Yard.start(), spend = 't__spend(party,t__yard)';
    expect(() => t.campaign.execute(spend)).toThrow(`Unavailable campaign action: ${spend}`);
    await t.play('Hand the tokens round');
    expect(t.campaign.offered().map(o => o.id)).not.toContain(spend);
    expect(() => t.campaign.execute(spend)).toThrow(`${spend} (?at may be t__yard or t__barn)`);
    expect(t.campaign.within(() => InspectTool.report(t.campaign, 'Take back')).at(-1))
      .toBe('    cannot be done: ?at may be t__yard or t__barn, and an act is done once');
    expect(t.world.related('t__token')).toHaveLength(2);
    await t.play('Lose the barn\'s token', 'Take back the token');
    expect(t.world.related('t__token')).toHaveLength(0);
  });
});
