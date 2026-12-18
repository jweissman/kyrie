import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Delta } from 'kyr-lang';
import { ActConsequences } from '../../src/campaign/act-consequences';

// What an act did is told (OR-8131; the owner, 9 December: "we can't tell the consequences or outcome of an action very
// clearly"): the act's committed writes typed as consequences on its event (ActConsequences), and told after the act's
// own sentence where no line of the engine's told them (ToldConsequences): a thing come into the company, coin gained,
// someone joining. A thing a resolution took is told by its own line, once.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place nowhere "nowhere" is room at 9, 9 indoors.
  Company party "You" of 1 at yard.
  Kind bone_comb "a bone comb" is treasure worth 2 weighing 1.
  Item comb "a bone comb" is bone_comb at yard.
  Item purse "a purse of fourteen silver pennies" is bone_comb at yard.
  Person ama "Ama" at yard { Role "a carter". Peaceable. }
  Topic wage with ama "Ask Ama for your wage" when true once {
    Says "'Here,' says Ama.". On discuss { Increase quantity(actor, gold) by 14. }
  }
  Topic paid with ama "Tell Ama the rats are dead" when true once {
    Says "'Ten coin,' says Ama, 'and a light for the drain.'".
    On discuss { Increase quantity(actor, gold) by 10. Give lantern to actor. Give 2 lamp_oil to actor. }
  }
  Topic gift with ama "Ask Ama what she found" when true once {
    Says "'Have it,' says Ama.". On discuss { Give bone_comb to actor. }
  }
  Goal false.`;
const lines = (t: Tiny) => t.leaf.exchange?.lines.map(l => l.text) ?? [];
const ask = async (t: Tiny, topic: string) => {
  if (!t.campaign.offered().some(o => o.id.startsWith(`t__${topic}`))) {
    await t.perform(t.campaign.offered().find(o => o.id.startsWith('talk_to'))!.id);
  }
  return t.perform(t.campaign.offered().find(o => o.id.startsWith(`t__${topic}`))!.id);
};
describe('what an act did, told (OR-8131)', () => {
  it('tells coin an act gave, typed on its event, after the act\'s own words', async () => {
    const t = await ask(await Tiny.start(yard, { horizon: ['belongings'] }), 'wage');
    expect(t.campaign.history.at(-1)?.consequences).toEqual([{ kind: 'acquired', of: 'gold', quantity: 14, left: 14,
      name: 'coin', handled: 'told' }]);
    expect(lines(t)).toEqual(['‘Here,’ says Ama.', 'You gain 14 coin.']);
    expect(t.leaf.exchange?.lines.at(-1)?.update).toBe(true);
  });
  it('tells a thing an author\'s act gave, by its name, once', async () => {
    const t = await ask(await Tiny.start(yard, { horizon: ['belongings'] }), 'gift');
    expect(t.campaign.history.at(-1)?.consequences?.filter(c => c.kind === 'acquired' && 'item' in c)
      .map(c => 'item' in c && c.name)).toEqual(['a bone comb']);
    expect(lines(t)).toEqual(['‘Have it,’ says Ama.', 'You take a bone comb.']);
  });
  it('tells what a pile gathered held, what and how many, in one sentence', async () => {
    const t = await Tiny.start(yard, { horizon: ['belongings'] });
    await t.perform(t.campaign.offered().find(o => o.id.startsWith('take_pile'))!.id);
    expect(t.campaign.history.at(-1)?.consequences?.filter(c => c.kind === 'acquired' && 'item' in c)
      .map(c => 'item' in c && c.name))
      .toEqual(['a bone comb', 'a purse of fourteen silver pennies']);
    // Gathered at once, said together in one sentence, the line of each folded into it (OR-8133).
    expect(lines(t)).toEqual(['You gather up what lies here.',
      'You gather a bone comb and a purse of fourteen silver pennies.']);
  });
  const gate = (dropped: string) => `
  Place green "the green" is room at 0, 0 outdoors.
  Place close "the close" is room at 1, 0 outdoors.
  Passage gate "the lych-gate" is gate between green and close.
  Company party "You" of 1 at green.
  Thing rope "the rope across the gate" on gate {
    State roped blocking "A rope is stretched across the lych-gate.".
    ${dropped}
  }
  Action unbar(actor: group) "Drop the rope" { Requires at(actor, green) and state(rope, roped). Time 1.
    On success { Assert state(rope, dropped). } Result "The rope comes away.". }
  Goal false.`;
  it('tells a way the act opened to the company', async () => {
    const t = await Tiny.start(gate('State dropped "".'), { horizon: ['probing'] });
    await t.perform(t.campaign.offered().find(o => o.id.includes('unbar'))!.id);
    expect(t.campaign.history.at(-1)?.consequences).toEqual([{ kind: 'opened', way: 't__gate', name: 'the lych-gate',
      through: ['t__rope'], handled: 'told' }]);
    expect(lines(t)).toContain('The lych-gate is open to you now.');
  });
  it('leaves a way opened to what is seen of it, where the company sees it so', async () => {
    const t = await Tiny.start(gate('State dropped "The rope lies coiled by the gate.".'), { horizon: ['probing'] });
    await t.perform(t.campaign.offered().find(o => o.id.includes('unbar'))!.id);
    expect(t.campaign.history.at(-1)?.consequences?.map(c => c.handled)).toEqual(['covered']);
    expect(lines(t)).not.toContain('The lych-gate is open to you now.');
  });
  // The mage walk's turn 51 (the rats' job paid): what came at once told together, each thing once and counted, coin
  // after; neither a flask told twice nor two told as one.
  it('tells what came at once together, counted: a lantern, two flasks, and the coin', async () => {
    const t = await ask(await Tiny.start(yard, { horizon: ['belongings'] }), 'paid');
    expect(lines(t)).toEqual(['‘Ten coin,’ says Ama, ‘and a light for the drain.’',
      'You take a lantern and two flasks of lamp oil.', 'You gain 10 coin.']);
    // The coin an update, the log's (OR-8822), the things the flow's.
    expect(t.leaf.exchange?.lines.filter(l => l.update).map(l => l.text)).toEqual(['You gain 10 coin.']);
  });
  // Read from the command's own delta (OR-9912), not a second comparison of its two worlds: given the same world twice
  // and a delta that moved the purse and brought a thing, the consequences are the delta's; and a command played says
  // what its delta has (the coin above, its record written from the same delta: OR-9505).
  it('reads what the act did from its command\'s delta', async () => {
    const t = await Tiny.start(yard, { horizon: ['belongings'] }), w = t.world;
    const delta = Delta.made([{ sign: '-', name: 'quantity', args: ['party', 'gold'], value: 4 },
      { sign: '+', name: 'quantity', args: ['party', 'gold'], value: 9 },
      { sign: '+', name: 'ownedItem', args: ['t__comb', 'party'] }]);
    expect(ActConsequences.of('party', w, w, { delta }).map(c => [c.kind, 'of' in c ? c.quantity : 'item' in c ? c.item : '']))
      .toEqual([['acquired', 't__comb'], ['acquired', 5]]);
    expect(ActConsequences.of('party', w, w)).toEqual([]);
  });
});
