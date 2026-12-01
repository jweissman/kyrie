import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ActionPresentation } from '../../src/presentation/action-presentation';

// One act done by either of two means, offered once (the owner's play, 30 November, a sev-0: "Ambiguous public
// command: an action label hides a parameter that distinguishes choices", thrown to the page at the portal stone's
// counterweight, "Lever the jammed counterweight free" needing brawn or crowbar, by a warrior who carried a crowbar,
// and every act with it; drawn-first and two-beds were the same class before). Lowered once for each means, the same
// words twice were refused; now the same words are offered once, and acts of other words are each told apart.
const stair = `
  Place top "the stair-head" is room at 0, 0 indoors.
  Place foot "the stair-foot" is room at 1, 0 indoors.
  Thing gear "the portal stone's counterweight" at top {
    State seized "The counterweight hangs jammed in its slot.".
    State turning "The counterweight runs free in its slot.".
    Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.
  }
  Initially Assert state(gear, seized).
  Company party "You" of 1 at top.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const labels = (t: Tiny) => [...t.screen.things, ...t.screen.exits].flatMap(r => r.acts ?? [])
  .flatMap(a => [a, ...a.children ?? []]).map(a => a.label);
describe('one act by either of two means', () => {
  it('is offered once to a warrior with a crowbar, and done', async () => {
    const t = await Tiny.start(stair, { party, horizon: ['probing', 'belongings'] });
    t.journey.give('crowbar');
    t.look();
    expect(labels(t).filter(l => l === 'Lever the jammed counterweight free')).toHaveLength(1);
    const act = [...t.screen.things].flatMap(r => r.acts ?? []).flatMap(a => [a, ...a.children ?? []])
      .find(a => a.label === 'Lever the jammed counterweight free')!;
    await t.perform(act.command!);
    t.look();
    expect(labels(t)).not.toContain('Lever the jammed counterweight free');
  });
  it('tells apart acts of other words that share an id, and keeps one of the same words', () => {
    const op = (id: string, name: string, bindings: Record<string, string>) =>
      ({ choice: { id: 'x(a)', name }, action: { id, schema: 'x', name, bindings } });
    const out = ActionPresentation.apart([op('x1', 'Same', { m: 'brawn' }), op('x2', 'Same', { m: 'crowbar' }),
      op('y1', 'One', { t: 'a' }), op('y2', 'Other', { t: 'b' })].map(c => ({ ...c, choice: { ...c.choice,
      id: c.choice.name === 'Same' ? 'x(a)' : 'y(z)' } })) as never);
    expect(new Set(out.map(c => c.choice.id)).size).toBe(out.length);
    expect(out.map(c => c.choice.name)).toEqual(['Same', 'One', 'Other']);
  });
});
