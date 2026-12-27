import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Doable } from '../../src/presentation/doable';
import { Stakes } from '../../src/presentation/stakes';
import { Runner } from '../../src/cli/runner';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// Someone not yet met, led with for the question inside their talk, is led as talking to them, the question after it
// (the lead's ruling on cold play 4's CL-45 and cold play 5's CL-36: "Ask the factor about the king-barrow", led on
// the landing before anyone had said who the factor was; Gek asked before she was met). The blue pip and the question
// inside the talk stay as they were (test/small/blue-teaches). A verge with a wagoner who knows of the mill.
const verge = `
  Place vale "the vale" is settlement.
  Place verge "the verge" is room within vale outdoors.
  Company party "You" of 1 at verge.
  Person carter "the wagoner" at verge { Role "a wagoner with a wheel in the ditch". Ancestry human. Peaceable. Pronouns he. }
  Entity mill_burned: fact "The mill at the ford burned in the spring, and nobody knows who lit it.".
  Topic ask_mill with carter "Ask the wagoner about the mill" when true once {
    Says "'Burned in the spring,' he says. 'Nobody knows who lit it.'".
    On discuss { Assert knows(actor, mill_burned). }
  }
  Topic ask_road with carter "Ask the wagoner about the road" when true once { Says "'Mud,' he says.". }
  Goal false.`;
const talk = (t: Tiny) => Doable.of(t.glance, t.screen).find(r => r.id === t.glance.acts
  .find(a => a.subject === 't__carter')?.choice);
describe('a question led to someone not yet met', () => {
  it('is called talking to them, the question after it; blue still on him and on the question', async () => {
    const t = await start(verge), row = talk(t)!;
    expect(row.led).toBe(true);
    expect(row.for).toBe('t__ask_mill');
    expect(row.called).toBe('Talk to the wagoner — ask about the mill');
    const act = t.glance.acts.find(a => a.subject === 't__carter')!;
    expect(act.aspects).toContain('knowledge');
    expect(act.inside!.filter(i => i.aspects.includes('knowledge')).map(i => i.command)).toEqual(['t__ask_mill']);
  });
  // Once met, called by the question (MT-18: the engine had said nothing of it, the runner the question).
  it('is the question itself once he has been met', async () => {
    const t = await start(verge);
    await t.perform('t__ask_road');
    expect(talk(t)?.for).toBe('t__ask_mill');
    expect(talk(t)?.called).toMatch(/^Ask .+ about the mill$/);
  });
  // A traveller's kin are the traveller's (data/generation/scenes/fellows.kyrt), not the company's: the keeper of the
  // first inn had been known to it from the first, and of its family, by whose cousin she was (OR-10591).
  it('is still a stranger, and no family of the company, whoever else has him for kin', async () => {
    const kin = (whose: string) => start(verge.replace('Goal false.', `
      Person pedlar "the pedlar" at verge { Role "a pedlar". Ancestry human. Peaceable. Pronouns she. }
      Initially Assert kin(${whose}, carter). Goal false.`), { horizon: ['people'] });
    const theirs = await kin('pedlar'), ours = await kin('party');
    expect([talk(theirs)?.called, Stakes.of(theirs.campaign).has('t__carter')])
      .toEqual(['Talk to the wagoner — ask about the mill', false]);
    expect([talk(ours)?.called, Stakes.of(ours.campaign).has('t__carter')])
      .toEqual(['Ask the wagoner about the mill', true]);
  });
  // "Talk to Levan — a torch — 1 coin" had bought the torch at its press (OR-10592).
  it('is never talking to them for what they sell: the talk is a talk, the purchase itself', async () => {
    const t = await start(`
      Place shop "the shop" is room. Place hall "the hall" is room indoors.
      Passage door "the hall door" is door between shop and hall. Initially Assert unlit(hall).
      Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
        Sells torch for 1 coin from 6. }
      Company party "You" of 1 at shop. Goal false.`, { horizon: ['belongings', 'services'] });
    t.journey.coin(20);
    await t.play('a torch: Set down here', 'a candle: Set down here');
    const row = Doable.of(t.glance, t.screen).find(r => r.id === 't__mabel#talk')!;
    expect(row.for).toMatch(/^buy_item\(/);
    expect([row.called, row.label]).toEqual([undefined, 'Talk to Mabel']);
    const offered = new Runner(t.session).said().offer.primary.find(o => o.id === row.id)!;
    expect([offered.label, offered.does]).toEqual([expect.stringMatching(/^Buy a torch/), row.for!]);
    // Met, it had said "Buy a torch for Ama · 1 coin", and its press opened her talk and bought nothing (OR-10590).
    await t.perform('talk_to(t__mabel)');
    await t.perform('take_leave(t__mabel)');
    const met = Doable.of(t.glance, t.screen).find(r => r.id === row.id)!;
    expect(t.glance.acts.find(a => a.choice === row.id)?.unmet).toBeUndefined();
    expect([met.for, met.called, met.label]).toEqual([row.for, undefined, 'Talk to Mabel']);
  });
  it('drops whom the question names where the talk names them already, and keeps other words whole', () => {
    expect(Doable.called('Talk to Bran ap Ifor', 'Ask Bran what happened')).toBe('Talk to Bran ap Ifor — ask what happened');
    expect(Doable.called('Talk to Gesk', 'Whether he would come along')).toBe('Talk to Gesk — whether he would come along');
    // A stranger named by a longer name than the question says (a1's camp, foreground-browser): said once.
    expect(Doable.called('Talk to the sellsword on the green', 'Ask the sellsword what brings him here'))
      .toBe('Talk to the sellsword on the green — ask what brings him here');
    expect(Doable.called('Talk to a drover\'s boy', 'Ask the drover\'s boy what he was doing on the hill'))
      .toBe('Talk to a drover\'s boy — ask what he was doing on the hill');
    // And a greeting is the talk itself (OR-12451), where a thing given is not.
    expect(Doable.called('Talk to Eamon', 'Talk to Eamon')).toBe('Talk to Eamon');
    expect(Doable.called('Talk to Alison Wade', 'Speak with Alison Wade')).toBe('Talk to Alison Wade');
    expect(Doable.called('Talk to Alison Wade', 'Give healing herbs')).toBe('Talk to Alison Wade — give healing herbs');
  });
});
