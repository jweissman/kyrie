import { describe, expect, it } from 'bun:test';
import { SceneTold } from '../../src/frame/scene-told';
import { Tiny } from '../support/tiny';

// Where the aim's way on is a row at a risk, which is never gold, the page says which row it is (GoldSaid.stops,
// OR-13143). A cleric's page at the head of a shaft had four plain rows, the way over a pressure plate among them, and
// no word that it was the aim's; so had another's, at the foot of a barrow's passage.
const site = `
  Place mine "the mine" is site.
  Place head "the shaft head" is room within mine indoors.
  Place pass "the ore pass" is room within mine indoors.
  Hazard spikes "a row of spikes" means "Deal (1) physical damage to ally.".
  Passage chute "the chute" is path between head and pass.
  Thing plate "the pressure plate" on chute {
    State set dangerous "A flag sits a little proud of the rest.". State sprung "The flag has sunk.".
    Hurts with spikes when set then sprung.
  }
  Relation found(group).
  Objective ore when not found(party) toward pass "Look in {pass}.".
  Company party "You" of 1 at head.
  Goal false.`;
describe('the aim\'s way on, where it is at a risk', () => {
  it('is said on the page that offers it, and on every page while no row is gold', async () => {
    const t = (await Tiny.start(site, { horizon: ['probing', 'needs'] })).follow('ore');
    // First what is no risk, gold: a prod with a pole from well back.
    await t.perform(t.gold[0]!.command!);
    const said = 'Your aim\'s way on is to the ore pass — risk the pressure plate, at a risk.', told: string[][] = [];
    for (let n = 0; n < 2; n++) {
      expect([t.gold, t.glance.acts.map(a => a.label)]).toEqual([[], ['To the ore pass — risk the pressure plate']]);
      told.push(SceneTold.wanted(t.glance));
      await t.perform('wait(party)');
    }
    expect(told).toEqual([[said], [said]]);
  });
});
