import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Belief moved by the world (the corpus thread's first laws:
// doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28)):
// a refuting fact heard shakes a claim a degree, and stays a reason; evidence heard of holds it the firmer, and brings
// back one who doubted it without a reason. On the kernel and belief alone.
const green = `Place green "the green" is room outdoors. Company party "You" of 1 at green.
Person kids "the children" at green { Role "children at play". Ancestry human. Level 1. Peaceable. Pronouns they. }
Entity legend: claim "Garrick Thorne kills wolves".
Entity shakes: fact "Garrick Thorne's sword hand shakes".
Entity pelts: fact "Two wolf pelts hang on Garrick Thorne's door".
Initially Assert believes(kids, legend). Initially Set conviction(kids, legend) to 2.
Initially Assert refutes(shakes, legend). Initially Assert supports(pelts, legend).
Action tell_kids(actor: group) "Tell the children his hand shakes" {
  Requires at(actor, green).
  On success { Assert heardOf(kids, shakes). }
}
Action show_pelts(actor: group) "Show the children the pelts" {
  Requires at(actor, green).
  On success { Assert heardOf(kids, pelts). }
}`;
const held = (t: Tiny) => ({
  believes: t.world.test(ModuleWriter.call('believes', 't__kids', 't__legend')),
  doubts: t.world.test(ModuleWriter.call('doubts', 't__kids', 't__legend')),
  conviction: t.world.number(ModuleWriter.call('conviction', 't__kids', 't__legend')),
});

describe('belief moved by the world', () => {
  it('shakes a claim a degree when a fact against it is heard, once, and the second such telling changes nothing', async () => {
    const t = await Tiny.start(green, { horizon: ['belief'] });
    expect(held(t)).toEqual({ believes: true, doubts: false, conviction: 2 });
    await t.perform('t__tell_kids(party)');
    expect(held(t)).toEqual({ believes: true, doubts: false, conviction: 1 });
    expect(t.world.test(ModuleWriter.call('reasoned', 't__kids', 't__legend'))).toBe(true);
    await t.perform('t__tell_kids(party)');
    expect(held(t).conviction).toBe(1);
  }, 30000);

  it('holds a claim the firmer for evidence heard of, to the third degree', async () => {
    const t = await Tiny.start(green, { horizon: ['belief'], unread: true });
    await t.perform('t__show_pelts(party)');
    expect(held(t)).toEqual({ believes: true, doubts: false, conviction: 3 });
  }, 30000);

  it('lets a claim go once its conviction is spent, and evidence does not bring back one who let it go for a reason', async () => {
    const t = await Tiny.start(green.replace('conviction(kids, legend) to 2', 'conviction(kids, legend) to 1'),
      { horizon: ['belief'], unread: true });
    await t.perform('t__tell_kids(party)');
    expect(held(t)).toEqual({ believes: false, doubts: true, conviction: 0 });
    await t.perform('t__show_pelts(party)');
    expect(held(t).believes).toBe(false);
  }, 30000);
});
