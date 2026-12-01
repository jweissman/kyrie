import { afterAll, describe, expect, it } from 'bun:test';
import { KyrInterpreter, ModuleParser, Transitions } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { HostTransitions } from '../../src/campaign/host-transitions';

// An act's watch in Kyr (the language lane's brief, lang6-1201 item 2; ground-up-kyr.md §5.4: InterruptWhen, While):
// what may break an act off as it runs (`Interrupted when …`), whether it notices more (`Watchful.`) and what holds
// meanwhile (`Meanwhile …`) are its transition's (Watching), carried through the IR both ways (Transitions.ofOperator
// and operator) and read by the host only from it (Transitions.watch: the watch loop, the interruption, the campaign).
// One that may be broken off and is done by no check comes to its writes by a choice of two means: ran its course,
// while the watch kept (the host's to say), or broken off, its failure; played on the kernel and broken off, it commits
// its failure through its transition (HostTransitions.ended), as its Operator's path did.
const text = `Module t "t" {
  Place yard "the yard" is room. Company party "You" of 1 at yard.
  Relation alarmed(group). Relation dozing(group). Relation rested(group). Relation startled(group).
  Action doze(actor: group) "Doze" { Time 2. Interrupted when alarmed(actor). Meanwhile dozing(actor).
    On success { Assert rested(actor). } On failure { Assert startled(actor). } }
  Action keep_watch(actor: group) "Keep watch" { Time 2. Interrupted when alarmed(actor). Watchful. }
  Action look(actor: group) "Look" { Time 1. }
  Goal false.
}`;
const watched = ModuleParser.parse(text);
describe('an act\'s watch, carried by its transition', () => {
  afterAll(() => { HostTransitions.oracle = false; });
  it('is said in Kyr and carried by the transition both ways', () => {
    const watches = Object.fromEntries(watched.actions.map(a => [a.id, Transitions.ofOperator(a).watch]));
    const alarmed = { kind: 'call' as const, name: 'alarmed', args: ['actor'] };
    expect(watches).toEqual({ doze: { until: alarmed, meanwhile: [{ kind: 'call' as const, name: 'dozing', args: ['actor'] }] },
      keep_watch: { until: alarmed, watchful: true }, look: undefined });
    for (const a of watched.actions) {
      const back = Transitions.operator(Transitions.ofOperator(a), { description: '' });
      expect([back.interrupt, back.watchful, back.meanwhile, back.success, back.failure, back.resolve])
        .toEqual([a.interrupt, a.watchful, a.meanwhile, a.success, a.failure, a.resolve]);
    }
  });
  it('runs its course where the watch keeps, and is broken off by the host\'s watch into its failure', () => {
    const doze = Transitions.ofOperator(watched.actions[0]!);
    const checked = KyrInterpreter.check(text);
    if ('error' in checked) { throw new Error(checked.error); }
    const world = KyrInterpreter.start(checked.module).world;
    const ran = Transitions.run(world, doze, { actor: 'party' });
    expect([ran.trace.means, ran.world.test({ kind: 'call', name: 'rested', args: ['party'] })])
      .toEqual(['ran its course', true]);
    const broken = Transitions.ended(world, doze, { actor: 'party' }, { kept: () => false });
    expect([broken.trace.means, broken.world.test({ kind: 'call', name: 'startled', args: ['party'] })])
      .toEqual(['broken off', true]);
  });
  it('is broken off on the kernel by what comes to hold, and commits its failure through its transition', async () => {
    HostTransitions.oracle = true;
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation alarmed(group). Relation dozing(group). Relation rested(group). Relation startled(group).
      Action doze(actor: group) "Doze" { Requires able(actor) and not startled(actor). Time 3.
        Interrupted when alarmed(actor). Meanwhile dozing(actor).
        On success { Assert rested(actor). } On failure { Assert startled(actor). } }
      Rule geese when dozing(party) and not alarmed(party) says "Geese clatter up from the yard." { Assert alarmed(party). }
      Goal false.`, { horizon: [] });
    const before = HostTransitions.checkedBy.get('watch')?.committed ?? 0;
    await t.play('Doze');
    expect([t.journey.holds('startled', 'party'), t.journey.holds('rested', 'party'), t.journey.holds('dozing', 'party')])
      .toEqual([true, false, false]);
    expect(t.campaign.events.at(-1)?.cut).toBe(true);
    expect(HostTransitions.checkedBy.get('watch')?.committed).toBe(before + 1);
  }, 30000);
});
