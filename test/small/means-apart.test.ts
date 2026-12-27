import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ActionPresentation } from '../../src/presentation/action-presentation';
import { PlayerFrame } from '../../src/presentation/player-frame';

// One act done by either of two means, offered once (the owner's play, 30 November, a sev-0: "Ambiguous public
// command: an action label hides a parameter that distinguishes choices", thrown to the page at the portal stone's
// counterweight, "Lever the jammed counterweight free" needing brawn or crowbar, by a warrior who carried a crowbar,
// and every act with it; drawn-first and two-beds were the same class before). Lowered once for each means, the same
// words twice were refused; now the same words are offered once, and acts of other words are each told apart.
const stair = `
  Place top "the stair-head" is room indoors.
  Place foot "the stair-foot" is room indoors.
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
  // Two watchtowers stood on the heights of a led life's country, and one traveller told of each (27 December).
  it('is so of two things one person can be asked in the same words, the second when the first has been', async () => {
    const tower = (id: string, name: string) => `Entity ${id}: fact "the tower called ${name}".
      Topic ${id}_hook with tolman "Ask Tolman about the towers" when not knows(actor, ${id}) once {
        Says "'There is one they call ${name},' says Tolman.". On discuss { Assert knows(actor, ${id}). } }`;
    const t = await Tiny.start(`Place green "the green" is room outdoors. Company party "You" of 1 at green.
      Person tolman "Tolman" at green { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
      ${tower('one', 'Starfell')} ${tower('two', 'Cloudtower')} Goal false.`, { horizon: ['probing', 'conflict'] });
    const asked = () => PlayerFrame.of(t.campaign).rows
      .filter(r => r.choice.name === 'Ask Tolman about the towers').length;
    expect(asked()).toBe(1);
    await t.play('Ask Tolman about the towers');
    expect(t.journey.taken.at(-1)!.told).toContain('Starfell');
    expect(asked()).toBe(1);
    await t.play('Ask Tolman about the towers');
    expect(t.journey.taken.at(-1)!.told).toContain('Cloudtower');
    expect(asked()).toBe(0);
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
