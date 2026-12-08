import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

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
    expect(t.campaign.history.at(-1)?.consequences).toEqual([{ kind: 'quantity', of: 'gold', delta: 14, name: 'coin' }]);
    expect(lines(t)).toEqual(['‘Here,’ says Ama.', 'You gain 14 coin.']);
  });
  it('tells a thing an author\'s act gave, by its name, once', async () => {
    const t = await ask(await Tiny.start(yard, { horizon: ['belongings'] }), 'gift');
    expect(t.campaign.history.at(-1)?.consequences?.map(c => c.kind === 'gained' && c.name)).toEqual(['a bone comb']);
    expect(lines(t)).toEqual(['‘Have it,’ says Ama.', 'You take a bone comb.']);
  });
  it('tells a thing gathered up once, by its own line, what and how many', async () => {
    const t = await Tiny.start(yard, { horizon: ['belongings'] });
    await t.perform(t.campaign.offered().find(o => o.id.startsWith('take_pile'))!.id);
    expect(t.campaign.history.at(-1)?.consequences?.map(c => c.kind === 'gained' && c.name))
      .toEqual(['a bone comb', 'a purse of fourteen silver pennies']);
    expect(lines(t)).toEqual(['You gather up what lies here.', 'You take a bone comb.',
      'You take a purse of fourteen silver pennies.']);
  });
});
