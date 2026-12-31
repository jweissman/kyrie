import { beforeAll, describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { ScreenModel } from '../../src/ui/screen-model';
import { Alone } from '../support/alone';
import { Glanced } from '../support/glanced';

// Whoever is seen bound in a raiders' hold, and left, is led back to (OR-14017): the hobs had come down to the pit
// behind a debtor, who climbed out, rang their bell, and went home with it, and no row led to the boy again. Each
// folk's own module, on a hold of four rooms.
const host = `
  Place land "the downs" is wilderness.
  Place outside "Joygate" is room within land outdoors.
  Place road "the road" is room within land outdoors.
  Place town "Brookfast" is settlement.
  Place green "the green" is room within town outdoors.
  Place keep "the hold" is site within land.
  Place yard "the yard" is room within keep.
  Place pens "the pens" is room within keep.
  Place far "the far fell" is room within land outdoors.
  Passage gate "the gate" is path between outside and yard.
  Passage hatch "the hatch" is path between yard and pens.
  Passage down "the town road" is road between outside and green.
  Entity backway_known: fact "A back way.".
  Thing chest "a chest" at far { Holds. State open "It stands open.". }
  Thing heap "a heap of plunder" at far { Holds. }
  Company party "You" of 1 at pens.`;
const rooms = ['outside', 'road', 'town', 'keep', 'yard', 'pens', 'far', 'gate', 'chest', 'heap', 'backway_known', 'green'];
const bound = { hall: 'far', den: 'far', store: 'far', lookout: 'far', bolt: 'far' };
const imports = { ...Object.fromEntries(['outside', 'road', 'town', 'yard', 'pens', 'gate', 'chest', 'heap', 'backway_known']
  .map(r => [r, r])), ...bound };
const cases = [
  { folk: 'hobs', imports: { ...imports, keep: 'keep', chapel: 'green', parish: 'town', steading: 'town' }, who: 'captive',
    loose: 'untie', aim: /Untie the shepherd's boy in the pens/ },
  { folk: 'outlaws', imports, who: 'mercer', loose: 'unchain', aim: /Strike the chain off Odo the mercer in the pens/ },
] as const;
for (const { folk, who, loose, aim, ...o } of cases) {
  describe(`somebody bound in the ${folk}' hold`, () => {
    let alone: Alone;
    beforeAll(async () => {
      alone = await Alone.start({ id: 'folk', bundle: `../../data/kits/raider-hold/${folk}/module.json`, host, exports: rooms,
        imports: o.imports });
    });
    it('seen and left, is an aim that leads back to them, and to the act that lets them loose', async () => {
      const { session } = alone.journey, g = Glanced.of(session), c = session.campaign;
      const aims = () => ScreenModel.build(c).objectives.join(' | ');
      await g.perform('go(host__hatch,host__yard)');
      expect(aims()).toMatch(aim);
      const led = g.glance.acts.find(a => a.exit === 'exit:host__pens');
      expect(led?.command).toBeDefined();
      await g.perform(led!.command!);
      const act = g.glance.acts.find(a => a.subject === `folk__${who}`);
      expect(act?.inside?.map(x => x.command)).toContain(`change_thing(folk__${who}_${loose})`);
      await g.perform(`change_thing(folk__${who}_${loose})`);
      expect(aims()).not.toMatch(aim);
      expect(c.world.test(ModuleWriter.call('acceptsEscort', `folk__${who}`, 'party'))).toBe(true);
    });
  });
}
