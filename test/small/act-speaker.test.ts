import { describe, expect, it } from 'bun:test';
import { Transitions } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The speaker in Kyr (the language lane's brief, lang6-1201 item 3): who says the words after an act is its
// transition's (Transition.speaker), carried through the IR both ways, kept with the act as it is committed
// (CampaignEvent.speaker, the telling's record: OR-2501) and read from there by the engine's telling, which every
// client draws (a speech line `by` its speaker; the answer as theirs; whom the company spoke with).
const porch = `
  Place porch "the porch" is room outdoors.
  Company party "You" of 1 at porch.
  Person nell "Nell Arkle" at porch { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Topic weather with nell "Ask Nell about the weather" when true { Says "'Rain by dark,' says Nell.". }
  Topic fee with nell "Ask Nell the price" when true { Says "'12 coin,' says Nell, counting them out.". }
  Topic nod with nell "Show Nell the lamp" when true { Says "Nell Arkle answers with a nod.". }
  Topic gate with nell "Ask Nell about the gate" when true {
    Says "She closes the shutter. 'The gate is barred. The wall is high. The guard sleeps. Bring rope.'".
  }
  Goal false.`;
describe('who says the words after an act, carried by its transition', () => {
  it('credits a price to its speaker in the exchange and the remembered answer', async () => {
    const t = await Tiny.start(porch, { horizon: [], unread: true });
    await t.perform('t__fee(party,t__porch)');
    t.session.owe(t.leaf.exchange);
    for (const lines of [t.leaf.exchange!.lines, t.session.said(t.campaign.history.length - 1)!]) {
      expect(lines.find(l => l.text.includes('12 coin'))).toMatchObject({ kind: 'speech', by: 'Nell Arkle' });
    }
  });
  it('keeps a silent gesture separate and credits the next answer without a name in its prose', async () => {
    const t = await Tiny.start(porch, { horizon: [], unread: true });
    await t.perform('t__nod(party,t__porch)');
    expect(t.leaf.exchange?.lines.find(l => l.text.includes('with a nod'))?.kind).toBe('telling');
    await t.perform('t__gate(party,t__porch)');
    const lines = t.leaf.exchange!.lines;
    expect(lines.find(l => l.text.includes('shutter'))?.kind).toBe('telling');
    expect(lines.find(l => l.text.includes('gate is barred'))?.by).toBe('Nell Arkle');
    expect(t.leaf.exchange?.owed?.with).toBe('t__nell');
  });
  it('is the transition\'s, kept with the act committed, and the telling\'s speaker', async () => {
    const t = await Tiny.start(porch, { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], horizon: [] });
    const topic = t.campaign.module.actions.find(a => a.id === 't__weather')!;
    const carried = Transitions.ofOperator(topic);
    expect(carried.speaker).toBe('t__nell');
    expect(Transitions.operator(carried, { description: '' }).speaker).toBe('t__nell');
    await t.perform('t__weather(party,t__porch)');
    expect(t.campaign.events.at(-1)?.speaker).toBe('t__nell');
    const speech = t.leaf.exchange?.lines.filter(l => l.kind === 'speech') ?? [];
    expect(speech.length).toBeGreaterThan(0);
    expect(speech.every(l => l.by === 'Nell Arkle')).toBe(true);
  }, 30000);
});
