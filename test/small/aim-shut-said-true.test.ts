import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// What the page says of an aim that cannot be gone on with is true, and says what would change it (the cold players of
// 28 December). Three false readings, each on its own small world.
// A way kept by day and open at night, as the ford road to the mill (OR-10860; careful-reader-v3-8, #134 to #141): the
// company led back to where the way starts, told why it is shut, and the night waited for there. The aim had had no
// gold and no word anywhere.
const ford = `
  Place vale "the vale" is settlement.
  Place store "the store" is room within vale at 0, 0 indoors.
  Place green "the green" is room within vale at 1, 0 outdoors.
  Place road "the ford road" is room within vale at 2, 0 outdoors.
  Place mill "the mill yard" is room within vale at 3, 0 outdoors.
  Passage door "the store's door" is path between store and green.
  Passage lane "the lane" is path between green and road.
  Passage gate "the ford gate" is path between road and mill opening when dark() "Morrow keeps the ford gate by day.".
  Relation held(place). Initially Assert held(mill).
  Action free(actor: group) "Cut the miller down" { Requires able(actor) and at(actor, mill) and held(mill).
    On success { Retract held(mill). } }
  Objective back when held(mill) toward mill "Go back to {mill}, and cut the miller down.".
  Company party "You" of 1 at mill.
  Goal false.`;
// In the pit, the grate bolted: nothing to do but wait, and the one act there that waits (OR-10861; #89 to #95:
// "nothing here bears on your aim").
const pit = `
  Place pit "the pit" is room at 0, 0 underground.
  Place yard "the yard" is room at 1, 0 outdoors.
  Passage grate "the grate" is path between pit and yard opening when not caged(party) "The grate is bolted.".
  Relation caged(group). Initially Assert caged(party).
  Action sit(actor: group) "Sit in the straw and wait" { Requires able(actor) and at(actor, pit) and caged(actor).
    Time 6. Result "The light goes across the wall.". }
  Rule freed when watch(clock) >= 12 and caged(party) { Retract caged(party). }
  Objective bolted when caged(party) "Bolted in. There is nothing to do but wait.".
  Company party "You" of 1 at pit.
  Goal false.`;
// Gone below with no light lit, the search to be made above in the daylight (OR-10862; impatient-presser-v3-4, P47:
// "Your aim waits: nothing that would further it can be done now", the way up beside it).
const shaft = `
  Place wood "the wood" is site at 0, 0.
  Place top "the head of the shaft" is room within wood at 0, 0 outdoors.
  Place works "the workings" is site at 1, 0.
  Place foot "the foot of the shaft" is room within works at 1, 0 underground 1 down.
  Passage rungs "the rungs" is path between top and foot.
  Initially Assert unlit(foot).
  Discovery pin_found "A cloak-pin catches the light." { Found by searching top. }
  Item pin "your sister's cloak-pin" is cloak_pin at top hidden until pin_found.
  Objective gone when not carries(party, pin) toward top "Search {top} for any sign of her.".
  Company party "You" of 1 at top.
  Goal carries(party, pin).`;

describe('an aim that waits, on the page', () => {
  it('is led back to where its way is kept by day, says why it is shut, and waits there for the night', async () => {
    const t = await (await Tiny.start(ford, { horizon: ['needs'] })).play('=2:00');
    await t.perform('go(t__gate,t__road)');
    for (const go of ['lane,t__green', 'door,t__store']) { await t.perform(`go(t__${go})`); }
    await t.play('=9:00'); t.follow('back');
    const led: string[] = [];
    for (let n = 0; n < 6 && t.where() !== 't__mill'; n++) {
      expect(t.gold, `at ${t.where()}`).toHaveLength(1);
      if (t.where() === 't__road' && !t.world.test(ModuleWriter.call('dark'))) {
        expect((t.glance.need ?? []).join(' ')).toContain('Morrow keeps the ford gate by day.');
      }
      led.push(t.gold[0]!.label);
      await t.perform(t.gold[0]!.command!);
    }
    // The store to the ford road in one walk, over ground it has walked (AimStride).
    expect(led).toEqual(['To the ford road', 'Wait until dark', 'To the mill yard']);
  });
  it('that nothing but the time ends has the act that passes it for its step', async () => {
    const t = (await Tiny.start(pit, { horizon: [] })).follow('bolted');
    expect(t.gold.map(a => a.label)).toEqual(['Sit in the straw and wait']);
    for (let n = 0; n < 3 && t.gold.length; n++) { await t.perform(t.gold[0]!.command!); }
    expect(t.world.test(ModuleWriter.call('t__caged', 'party'))).toBe(false);
  });
  it('is not said to be past furthering for the dark the company stands in, with its place in the daylight', async () => {
    const t = (await Tiny.start(shaft, { horizon: ['probing', 'belongings'] })).follow('gone');
    await t.perform('go(t__rungs,t__foot)');
    expect((t.glance.need ?? []).join(' ')).not.toContain('nothing that would further it can be done now');
    expect(t.gold.map(a => a.command)).toEqual(['go(t__rungs,t__top)']);
  });
});
