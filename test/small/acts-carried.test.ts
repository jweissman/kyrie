import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';

// A choice taken by its words is sent with the act its row carries (OR-8750): the screen's choices hold it
// (ChoiceGrouping, Choice.act) and a journey gives it to the session (Journey.offer), which never has to find the act
// again from the row's id through the frame (PlayerView.resolve, kept for the old transcripts' keys).
const world = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place barn "the barn" is room at 1, 0.
  Passage door "a door" is path between yard and barn.
  Company party "You" of 1 at yard.
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. } Result "The beasts go in at a run.". }
  Goal false.`;
const was = PlayerView.resolve;
afterEach(() => { PlayerView.resolve = was; });
describe('a choice taken by its words', () => {
  it('is sent with its act, never found again through the frame', async () => {
    const t = await Tiny.start(world, { horizon: [] }), framed: string[] = [];
    PlayerView.resolve = function (campaign, command) {
      framed.push(command); return was.call(this, campaign, command);
    };
    await t.play('Drive the beasts on', 'barn');
    expect(t.where()).toBe('t__barn');
    expect(framed).toEqual([]);
  });
});
