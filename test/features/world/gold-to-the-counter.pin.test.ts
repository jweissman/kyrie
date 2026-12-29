import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { Fold } from '../../../src/presentation/fold';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the counter (the owner's play of 4
// December: "The gold led me to trade with someone, but didn't actually highlight that trade action as gold"). Where
// the aim's next step is a thing bought, the gold leads to the seller, and in the talk Trade bears it (the fold of the
// counter: the services and each ware's buying, OR-7455), then the ware's own row inside the trade. The talk's
// question is what every client draws its rows' marks from: the page's talk (TalkStage) and the Spectrum's
// (ZxPlay.talk) read its marks, the terminal settles it here.
const fever = `
  Place hythe "Hythe" is settlement.
  Place green "the green at Hythe" is room within hythe outdoors.
  Place shop "the herb-shop" is room within hythe indoors.
  Passage shop_door "the herb-shop door" is door between green and shop.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 10.
  Relation dosed(group).
  Person mother "Ebba" at green { Role "the child's mother". Peaceable. Pronouns she. Wants herbs. }
  Person herbalist "Falkor" at shop { Role "a herbalist". Peaceable. Pronouns he. Sells herbs for 1 coin from 2. }
  Rule dosed_by when keeps(mother, ?i) and not dosed(mother) { Assert dosed(mother). }
  Objective fever when not dosed(mother) "A child on {green} has a fever; it needs herbs.".
  Goal false.`;
const asked = (t: Tiny) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const talk = QuestionAsked.settle(t.session, frame).talk!;
  return talk.rows.map(r => `${r.label}${Fold.mark(talk.marks[r.id] ?? [], true)?.tone === 'gold' ? ' (gold)' : ''}`);
};
describe('World › Gold to the counter', () => {
  it('gilds Trade where the aim\'s next step is a ware, and the ware inside it', async () => {
    const t = await Tiny.start(fever, { horizon: ['belongings', 'services'] });
    t.follow('fever');
    await t.play('To the herb-shop');
    // The page bids the buying itself (28 December, OR-13283), where it had led to the herbalist; his talk, opened all
    // the same, says no less.
    expect(t.gold.map(a => a.label)).toEqual(['Buy healing herbs from Falkor · 1 coin']);
    await t.perform('talk_to(t__herbalist)');
    expect(asked(t)).toContain('Trade (gold)');
    await t.perform('focus:trade:on');
    expect(asked(t).filter(r => r.endsWith('(gold)')).join()).toMatch(/Healing herbs/);
  });
});
