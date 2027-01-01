import { describe, expect, it } from 'bun:test';
import { Narration } from '../../src/presentation/narration';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import type { CombatEvent } from '../../src/model';
import { Tiny } from '../support/tiny';
import { ToldYou } from '../support/told-you';

// Whoever plays is "you" in every line that is not someone's speech, in company as alone, and a companion keeps their
// name (OR-10936, DR-383; the owner, 28 December: "Inconsistent narratology. 'Sibyl takes your sister's cloak pin'. But
// Sibyl is you (the protag) so -- this is _her_ sister").
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 2 at yard.
  Kind pin_kind "a cloak pin" is treasure worth 2 weighing 1.
  Item pin "your sister's cloak pin" is pin_kind at yard.
  Item cup "Sibyl's Comfort" is pin_kind at yard.
  Goal false.`;
const company = () => Tiny.start(yard, { horizon: ['belongings'], party: [
  { name: 'Sibyl', raceId: 'human', classId: 'warrior' }, { name: 'Bran', raceId: 'human', classId: 'warrior' }] });
const [sibyl, bran] = ['t__member_party_1', 't__member_party_2'] as const;
const done = async (t: Tiny, command: string) => {
  await t.perform(command);
  return t.leaf.exchange?.lines.map(l => l.text) ?? [];
};
describe('the one who plays, told in company', () => {
  it('takes her own sister\'s cloak pin as "you", and a companion takes it by name', async () => {
    expect(await done(await company(), `take_item(party,t__pin,pin_kind,${sibyl},t__yard)`))
      .toEqual(["You take your sister’s cloak pin."]);
    expect(await done(await company(), `take_item(party,t__pin,pin_kind,${bran},t__yard)`))
      .toEqual(["Bran takes your sister’s cloak pin."]);
  });
  // Bran carries a pin already, and so would be handed any other: a thing of her own story is hers all the same (a
  // cold play, 25 December: "Thamior takes your sister's cloak-pin", a pedlar hired that morning; OR-11566).
  it('picks up what is of her own story herself, whoever else would have been handed it', async () => {
    const taking = async (more: string) => {
      const t = await Tiny.start(yard.replace('Goal false.', `${more} Goal false.`),
        { horizon: ['belongings'], party: ['Sibyl', 'Bran'].map(name => ({ name, raceId: 'human', classId: 'warrior' })), unread: true });
      await t.perform(`take_item(party,t__cup,pin_kind,${bran},t__yard)`);
      await t.perform(t.screen.things.find(x => x.id === 't__pin')!.acts.find(a => a.command)!.command!);
      return t.leaf.exchange?.lines.map(l => l.text);
    };
    expect(await taking('')).toEqual(["Bran takes your sister’s cloak pin."]);
    expect(await taking('Initially Assert keepsake(pin).')).toEqual(["You take your sister’s cloak pin."]);
  });
  // One company for what passes between the two of them, and for what is only read.
  const between = company();
  it('gives to a companion, and is given to, each by who stands where in the act', async () => {
    const t = await between;
    expect((await done(t, `transfer_item(party,t__party_1__torch,${sibyl},${bran})`))[0]).toBe('You hand a torch to Bran.');
    expect((await done(t, `transfer_item(party,t__party_2__candle,${bran},${sibyl})`))[0]).toBe('Bran hands a candle to you.');
  });
  // A weapon handed to empty hands is taken up (OR-13999: it had gone into the pack).
  it('puts a weapon in the hands of whoever has none there, and in the pack of one who has', async () => {
    const t = await between, carried = (n: number) => t.campaign.readout.creatures[n]!.state.inventory!;
    const weapon = (n: number) => carried(n).find(i => i.equipped && t.campaign.catalog.get(i.definition).slot === 'weapon')!;
    const [hers, his] = [weapon(0), weapon(1)];
    const give = (id: string, from: string, to: string) => done(t, `transfer_item(party,${id},${from},${to})`);
    expect((await give(his.id, bran, sibyl))[0]).toEndWith(' to you.');
    expect(carried(0).find(i => i.id === his.id)!.equipped).toBe(false);
    expect((await give(hers.id, sibyl, bran))[0]).toEndWith(' to Bran, who takes it in hand.');
    expect(weapon(1).id).toBe(hers.id);
  });
  it('leaves a thing called by her name as it is called: no name is looked for in the words', async () => {
    expect(await done(await company(), `take_item(party,t__cup,pin_kind,${sibyl},t__yard)`))
      .toEqual(["You take Sibyl’s Comfort."]);
  });
  it('gains with her company as "You and Bran", and falls in a fight as "you"', () => {
    const state = { you: 'a', combatants: [{ id: 'a', name: 'Sibyl' }, { id: 'b', name: 'Bran' }] } as never;
    const event = (type: string, actor: string) => ({ type, turn: 0, actor, target: actor, detail: 'experience',
      amount: 28 }) as unknown as CombatEvent;
    expect(['a', 'b'].map(id => CombatPresenter.format(event('death', id), state))).toEqual(['You fall.', 'Bran falls.']);
    const gained = ['a', 'b'].map(id => ({ kind: 'event', text: 'Gained.', ...Narration.gain(event('gain', id), state) }));
    expect(Narration.tidied(gained, false).map(l => l.text)).toEqual(['You and Bran each gain 28 experience.']);
  });
  it('is held by the telling\'s contract: her name in a line is a breach, in speech or a thing\'s name beside it none',
    async () => {
      const { campaign } = await between;
      expect(ToldYou.named(campaign, ['Sibyl takes the pin.', 'You take the pin.', '‘Good day, Sibyl,’ says Ama.',
        'Bran falls.'].map(text => ({ text })))).toEqual(['Sibyl takes the pin.']);
    });
});
