import { describe, expect, it } from 'bun:test';
import { GoneContract } from '../support/gone-contract';
import { Tiny } from '../support/tiny';
import { Narrator } from '../../src/presentation/narrator';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';

// Whoever or whatever was on the last page and is gone is accounted for in words (OR-11382): the check itself, on a
// world where a man goes off with a word of it, and a bell melts away with none.
describe('whoever or whatever was on the last page', () => {
  const world = `
    Place yard "The yard" is room.
    Place barn "The barn" is room.
    Passage door "the barn door" is door between yard and barn.
    Company party "You" of 1 at yard.
    Person tam "Tam" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
    Item bell "a brass bell" is jeweled_box at yard.
    Relation called(place).
    Action call(actor: group, site: place) "Whistle down the lane" { Time 1. Requires at(actor, site) and not called(site).
      On success { Assert called(site). } Result "A dog answers.". }
    RULE
    Goal false.`;
  const turn = async (rule: string, press: string) => {
    const t = await Tiny.start(world.replace('RULE', rule), { horizon: ['belongings', 'inhabitants'],
      party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    const c = t.campaign, gone = new GoneContract(), snapshot = PlayerView.observe(c), from = c.history.length;
    gone.before(ScreenModel.build(c));
    await t.play(press);
    const screen = ScreenModel.build(c), event = c.history[from]!;
    const feedback = ActionFeedbackView.read(c, event, snapshot);
    const leaf = Narrator.leaf(c, screen, { event, feedback, moved: false });
    return gone.turn(c, screen, leaf.exchange?.lines ?? [], false).map(b => b.change);
  };
  const off = 'Retract at(tam, yard). Assert at(tam, barn).', whistle = 'Whistle down the lane';
  it('is accounted for by the engine\'s own sentence, where someone goes and no rule says so', async () => {
    expect(await turn(`Rule goes when called(yard) and at(tam, yard) { ${off} }`, whistle)).toEqual([]);
  }, 20000);
  it('is accounted for by the line of the rule that sent him, name or none', async () => {
    expect(await turn(`Rule goes at yard when called(yard) and at(tam, yard) says "The carter goes in to see to it." { ${off} }`,
      whistle)).toEqual([]);
  }, 20000);
  it('is looked for only where the company stayed', async () => {
    expect(await turn('', 'To the barn')).toEqual([]);
  }, 20000);
  it('is gone without a word where nothing told says so', async () => {
    expect(await turn('Rule melts when called(yard) and at(bell, yard) { Retract at(bell, yard). }', whistle))
      .toEqual(['t__bell was here and is not, unsaid; the world has it nowhere']);
  }, 20000);
  it('is not missed where the company has taken it', async () => {
    expect(await turn('', 'Take')).toEqual([]);
  }, 20000);
});
