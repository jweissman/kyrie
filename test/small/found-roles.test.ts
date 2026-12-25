import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { AwaitedStagings } from '../../src/campaign/awaited-stagings';
import { FoundRoles } from '../../src/campaign/found-roles';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';

// A story about whoever is there (Stage … when at(?who, inn) … { loser bound to ?who. }; OR-10640): its author names
// no one, and who it is about is found as it comes in, among all its condition finds. On the kernel, with a lost
// purse laid over the library: whoever is at the inn when the lamp is lit has lost it.
class Inn {
  static readonly situation = `Module purse "The lost purse" {
  Entity party: group "You".
  Place room "the inn" is room.
  Entity loser: group "the loser". Relation returned(group).
  Observe lost at room as feature when not returned(loser) "A purse lies under the settle. It is {loser}'s.".
  Action give "Give {loser} the purse" at room { Requires not returned(loser). On success { Assert returned(loser). }
    Result "{They loser} thanks you.". }
  Goal false.
}`;
  static readonly manifest = { version: 1, source: 'situation.kyr', rules: ['core'], globals: ['party'],
    imports: ['party', 'room', 'loser'], at: 'room',
    roles: { party: { type: 'group' }, room: { type: 'place' }, loser: { type: 'group' } } };
  static readonly source = new OverlayBundleSource(NodeBundleSource.shared, {
    'data/situations/purse/module.json': JSON.stringify(this.manifest),
    'data/situations/purse/situation.kyr': this.situation });
  static readonly people = { nan: 'Nan Pell', hob: 'Hob Ware', ede: 'Ede Marl', wat: 'Wat Orrin' };
  // at: who is at the inn, in the order they are written; the rest are in the yard.
  static start(at: string[], { seed = 'a', when = 'lit(party) and at(?who, inn)', where = 'inn' } = {}): Promise<Tiny> {
    const all = [...at, ...Object.keys(this.people).filter(p => !at.includes(p))];
    return Tiny.start(`Module t "An inn" {
  Place inn "the inn" is room at 0, 0. Place yard "the yard" is room at 1, 0 outdoors.
  Passage door "the door" is path between inn and yard taking 1 minute.
  Company party "You" of 1 at inn.
  ${all.map(p => `Person ${p} "${this.people[p as keyof typeof this.people]}" at ${at.includes(p) ? 'inn' : 'yard'} {
    Role "a drover". Ancestry human. Peaceable. Pronouns she. }`).join('\n  ')}
  Relation lit(group). Relation called(group). Relation careless(group). Initially Assert careless(hob).
  Action take(actor: group) "Take Hob on" { Requires able(actor) and at(actor, inn). Time 1 minute.
    Resolve enlist(hob, actor). On success { Assert travelsWith(hob, actor). Retract at(hob, inn). } }
  Action lamp "Light the lamp" at inn { Requires not lit(actor). On success { Assert lit(actor). } Result "It burns.". }
  Action call "Call Nan in" at inn { Requires not called(actor). On success { Assert called(actor).
    Retract at(nan, yard). Assert at(nan, inn). } Result "Nan comes in.". }
  Stage lost "the lost purse" of purse at ${where} when ${when} { loser bound to ?who. }
}`, { horizon: [], base: this.source, seed });
  }
  static loser(t: Tiny): string | undefined { return this.role(t, 'loser'); }
  static role(t: Tiny, role: string): string | undefined {
    return t.campaign.tickState.definition.installations!.find(m => m.id === 'tlost')?.roles?.find(r => r.role === role)?.entity;
  }
}

describe('a story whose role is found as it comes in', () => {
  it('is about whoever its condition finds, named on the page and in its acts', async () => {
    const t = await Inn.start(['hob']);
    expect(Inn.loser(t)).toBeUndefined();
    await t.play('Light the lamp');
    expect(Inn.loser(t)).toBe('t__hob');
    expect(JSON.stringify(t.screen)).toContain('It is Hob Ware\'s.');
    await t.play('Give Hob Ware the purse');
  });
  it('is never about the company, though its condition finds them; and waits until somebody fits', async () => {
    const t = await Inn.start([]);
    await t.play('Light the lamp');
    expect([Inn.loser(t), AwaitedStagings.waiting(t.campaign).length]).toEqual([undefined, 1]);
    await t.play('Call Nan in');
    expect([Inn.loser(t), AwaitedStagings.waiting(t.campaign).length]).toEqual(['t__nan', 0]);
  });
  it('is never about one who has joined the company', async () => {
    const t = await Inn.start(['hob'], { when: 'lit(party) and careless(?who)' });
    await t.play('Take Hob on', 'Light the lamp');
    expect([Inn.loser(t), AwaitedStagings.waiting(t.campaign).length]).toEqual([undefined, 1]);
  });
  it('is about one who has joined, where its condition asks for one who goes with the company', async () => {
    const t = await Inn.start(['hob', 'nan'], { when: 'lit(party) and travelsWith(?who, party)' });
    await t.play('Light the lamp');
    expect(Inn.loser(t)).toBeUndefined();
    const [waiting] = AwaitedStagings.waiting(t.campaign);
    await t.play('Take Hob on');
    expect(Inn.loser(t)).toBe('t__hob');
    // And of the people of the module that stages it alone: never an adventure's own companion.
    expect(FoundRoles.begun(t.campaign, waiting!)?.filled).toEqual({ loser: 't__hob' });
    expect(FoundRoles.begun(t.campaign, { ...waiting!, stagedBy: 'elsewhere' })).toBeUndefined();
  });
  it('is at whichever place its condition finds, and that is where it is seen', async () => {
    const t = await Inn.start(['hob'], { where: '?here', when: 'at(party, ?here) and at(?who, ?here) and careless(?who)' });
    expect([Inn.role(t, 'room'), Inn.loser(t)]).toEqual(['t__inn', 't__hob']);
    expect(JSON.stringify(t.screen)).toContain('It is Hob Ware\'s.');
    await expect(Inn.start(['hob'], { where: '?there' })).rejects.toThrow(
      /:\d+: Stage lost binds room to \?there, which its condition does not find/);
  });
  it('chooses among them by the world\'s seed, whatever order they are in, and not always the same one', async () => {
    const chosen = async (at: string[], seed: string) => {
      const t = await Inn.start(at, { seed });
      await t.play('Light the lamp');
      return Inn.loser(t);
    };
    const seeds = ['a', 'b', 'c', 'd', 'e', 'f'], people = Object.keys(Inn.people);
    const one = await Promise.all(seeds.map(s => chosen(people, s)));
    expect(await Promise.all(seeds.map(s => chosen([...people].reverse(), s)))).toEqual(one);
    expect(new Set(one).size).toBeGreaterThan(1);
  });
  it('is the same one in a game kept and taken up again; undone with its command, it waits still', async () => {
    const t = await Inn.start(Object.keys(Inn.people)), mark = t.session.mark();
    const kept = () => PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())))
      .extend(new AwaitedStagings(Inn.source));
    const again = Journey.of(kept(), true);
    await t.play('Light the lamp');
    await again.play('Light the lamp');
    expect(again.session.canonical()).toBe(t.session.canonical());
    expect(kept().canonical()).toBe(t.session.canonical());
    t.session.retract(mark, 'lamp');
    expect([Inn.loser(t), AwaitedStagings.waiting(t.campaign).length]).toEqual([undefined, 1]);
  });
  it('is refused at its line where its condition finds no such person', async () => {
    await expect(Inn.start(['hob'], { when: 'lit(party)' })).rejects.toThrow(/:\d+: Stage lost binds loser to \?who/);
  });
});
