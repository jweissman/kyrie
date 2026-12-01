import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { Terminal } from '../../../src/cli/terminal';
import { Knowing } from '../../../src/presentation/knowing';
import { PlayerFrame } from '../../../src/presentation/player-frame';
import { Grounds } from '../../../src/presentation/grounds';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Choice & Consequence › A telling that moves someone
// (CL-31; the critical path's third gate, causal telling). "Tell the reeve how Mardle counts the droves", the company's
// best moment of cold play 3, had stood under the reeve's talk with no reason and no colour while the four led with two
// questions that would teach. A thing the company can say only because it learned it, to someone whose rule then acts
// on it, is inferred from what Kyr does (Telling), never declared: the topic's legality reads what the company knows,
// its saying writes the world, and that write wakes the reeve's rule, which takes the book off Mardle. No facet here
// says "telling".
const porthalen = `
  Place town "Porthalen" is settlement.
  Place customs "the customs-house" is room within town at 0, 0.
  Company party "You" of 1 at customs.
  Relation keeps(entity). Relation told(entity).
  Person reeve "the reeve" at customs { Role "the reeve of the march, who keeps the market". Ancestry human. Peaceable. Pronouns she. }
  Person clerk "Mardle" at customs { Role "the customs clerk, who shows every drover the tally-book". Ancestry human. Peaceable. Pronouns he. }
  Entity forged: fact "Mardle writes forty over thirty-six in fresher ink.".
  Entity market: fact "The market is on the fourth day.".
  Initially Assert keeps(clerk).
  Topic show_book with clerk "Ask Mardle to show you the tally-book" when not knows(actor, forged) once {
    Says "He turns the book round. Forty, written over thirty-six in fresher ink.".
    On discuss { Assert knows(actor, forged). }
  }
  Topic tell_reeve with reeve "Tell the reeve how Mardle counts the droves" when knows(actor, forged) {
    Says "'Show me,' she says.".
    On discuss { Assert told(reeve). }
  }
  Topic ask_market with reeve "Ask the reeve about the market" when true once {
    Says "'The fourth day,' she says.".
    On discuss { Assert knows(actor, market). }
  }
  Rule reeve_takes when told(reeve) and not keeps(reeve) once says "The reeve sends for Mardle's tally-book." {
    Retract keeps(clerk). Assert keeps(reeve).
  }
  Observe book_reeve at customs when keeps(reeve) "The reeve has Mardle's tally-book under her arm.".
  Goal false.`;
const start = () => Tiny.start(porthalen, { horizon: [] });
const offered = (t: Tiny, name: string) => t.campaign.offered().find(o => o.id.startsWith(`t__${name}(`))?.id;
const moved = (t: Tiny, name: string) => {
  const row = PlayerFrame.of(t.campaign).rows.find(r => r.choice.id === `t__${name}`);
  return row && Knowing.of(t.campaign).moved(row.action);
};
const framed = (t: Tiny) => MenuTree.framed({ title: '', screen: t.screen, entries: [], leaf: t.leaf, opening: [],
  chronicle: [], transcript: { steps: [] } } as unknown as Frame);
const learned = async () => {
  const t = await start();
  await t.perform(offered(t, 'show_book')!);
  return t;
};
describe('Choice & Consequence › A telling that moves someone', () => {
  it('is not offered before the company knows what it would tell, and is once it does', async () => {
    const t = await start();
    expect(offered(t, 'tell_reeve')).toBeUndefined();
    const after = await learned();
    expect(offered(after, 'tell_reeve')).toBeDefined();
  });
  it('finds the reeve\'s act it would cause, with a witness of the evidence, the telling and the act', async () => {
    const t = await learned();
    expect(moved(t, 'tell_reeve')).toEqual({ kind: 'consequence', evidence: ['t__forged'], telling: 't__tell_reeve',
      listener: 't__reeve', act: 't__reeve_takes' });
    // A question that teaches moves no one.
    expect(moved(t, 'ask_market')).toBeUndefined();
  });
  it('is led with for that reason, green, grounded on what the company learned, and first in her talk', async () => {
    const was = Grounds.mode;
    Grounds.mode = 'strict';
    try {
      const t = await learned();
      const act = t.glance.acts.find(a => a.subject === 't__reeve')!;
      expect(act.whys).toContain('sways');
      expect(act.for).toBe('t__tell_reeve');
      expect(act.inside?.find(i => i.command === 't__tell_reeve')?.aspects).toEqual(['payoff']);
      expect(act.aspects).toContain('payoff');
      expect(t.glance.grounds?.t__tell_reeve?.[0]).toEqual({ aspect: 'payoff', source: 'memory', signal: 'inferred',
        said: 'the reeve would act on what you know' });
      await t.perform('focus:talk:t__reeve');
      const talk = QuestionAsked.settle(t.session, framed(t)).talk!;
      expect(talk.rows[0]!.label).toBe('Tell the reeve how Mardle counts the droves');
    } finally { Grounds.mode = was; }
  });
  it('settles its write, and the next frame shows the world changed, the same row and mark in the terminal', async () => {
    const t = await learned();
    await t.perform('focus:talk:t__reeve');
    const question = QuestionAsked.settle(t.session, framed(t)), talk = question.talk!;
    const row = talk.rows.find(r => r.label === 'Tell the reeve how Mardle counts the droves')!;
    const page = talk.marks?.[row.id] ?? [];
    const shown = Terminal.foreground(t.session, t.glance, t.screen, { question }).first;
    const terminal = shown.find(c => c.name === row.label)!;
    expect(terminal).toBeDefined();
    expect(terminal.id).toBe(row.command!);
    const aspects = (leaves: typeof page) => [...new Set(leaves.flatMap(l => l.witnesses.flatMap(w => w.aspects)))];
    expect(aspects(page)).toEqual(['payoff']);
    expect(aspects(terminal.leaves ?? [])).toEqual(aspects(page));
    await t.perform(row.command!);
    expect(t.world.test(ModuleWriter.call('t__keeps', 't__reeve'))).toBe(true);
    expect(t.world.test(ModuleWriter.call('t__keeps', 't__clerk'))).toBe(false);
    await t.perform('focus:place');
    expect(t.leaf.situation).toContain('The reeve has Mardle’s tally-book under her arm.');
  });
  it('claims no consequence when said again', async () => {
    const t = await learned();
    await t.perform(offered(t, 'tell_reeve')!);
    expect(offered(t, 'tell_reeve')).toBeDefined();
    expect(moved(t, 'tell_reeve')).toBeUndefined();
    expect(t.glance.acts.find(a => a.subject === 't__reeve')?.whys ?? []).not.toContain('sways');
  });
});
