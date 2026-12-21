import { describe, expect, it } from 'bun:test';
import { Invocations, Transitions, World } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { HostTransitions } from '../../src/campaign/host-transitions';

// Command Kyr selects and invokes (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28)
// §6.1, the note's decision 7 and
// success criterion 6; the language lane's brief, lang4-1201 item 3): for the family the host runs through the IR
// (change_thing), the player's command (the page's row), the runner's command (its line) and an invocation an author
// writes (a Mercy act naming the transition and its arguments) are one Invocation, invoke(transition, args): the act
// each is done as is the same, and the world after it the same.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Thing latch "the gate's latch" at yard {
    State down "The latch is down.".
    State up "The latch is up.".
    Change lift "Lift the latch" from down to up.
  }
  Initially Assert state(latch, down).
  Company party "You" of 1 at yard.
  Goal false.`;
const authored = 'change_thing(party,t__latch_lift,t__latch,t__down,t__up)';
const row = (t: Tiny) => [...t.screen.things].flatMap(r => r.acts ?? []).flatMap(a => [a, ...a.children ?? []])
  .find(a => a.label === 'Lift the latch')!;
const latch = (w: World) => [...w.related('state', 't__latch'), ...w.related('changedBy', 't__latch')]
  .map(World.format);
const start = () => Tiny.start(yard, { horizon: ['probing'] });
describe('one invocation identity for a command, an internal command and an authored invocation', () => {
  it('is the same invocation, and the same act, whoever sends it', async () => {
    const page = await start(), runner = await start(), author = await start();
    const schema = page.campaign.operators.schema(page.campaign.operator(authored)!)!;
    const t = HostTransitions.of(schema)!;
    // The player's: the page's row, as the page sends it.
    await page.perform(row(page).command!);
    // The runner's: its line, as a runner or cold agent sends it.
    const said = await new Runner(runner.session).ask(JSON.stringify({ act: row(runner).command }));
    expect('error' in said).toBe(false);
    // The author's: an invocation written, read once at the boundary.
    const invocation = Invocations.read([t], authored);
    expect(invocation).toEqual({ transition: 'change_thing',
      args: { actor: 'party', how: 't__latch_lift', thing: 't__latch', origin: 't__down', result: 't__up' } });
    // One identity: the act each was done as is the invocation's, and the host's own invocation of it the same.
    const done = [page, runner].map(x => x.campaign.history.at(-1)!.action);
    expect(done).toEqual([Invocations.key(t, invocation), Invocations.key(t, invocation)]);
    expect(HostTransitions.invocation(page.campaign.operator(done[0]!)!)).toEqual(invocation);
    // And invoked, to the same world the page's act and the runner's made of it.
    const { world, trace } = Transitions.invoke([t], author.world, invocation);
    expect(trace.outcome).toBe('committed');
    expect([latch(page.world), latch(runner.world)]).toEqual([latch(world), latch(world)]);
    expect(latch(world)).toEqual(['state(t__latch, t__up)', 'changedBy(t__latch, party)']);
  });
  it('refuses a command that invokes no declared transition, or with the wrong arguments, by name', async () => {
    const x = await start(), t = HostTransitions.of(x.campaign.operators.schema(x.campaign.operator(authored)!)!)!;
    expect(() => Invocations.read([t], 'change_thing(party,t__latch_lift)')).toThrow(/takes 5 arguments, not 2/);
    expect(() => Invocations.read([t], 'pick_lock(party)')).toThrow(/no transition pick_lock/);
    expect(() => Invocations.read([t], 'travel:t__yard')).toThrow(/Not an invocation/);
  });
});
