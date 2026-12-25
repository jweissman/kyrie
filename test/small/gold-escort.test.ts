import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';

// Someone to be taken home is first led to be asked along, and then their home is the aim's way (OR-11106,
// ProcessNaming.escorted): kite's warrior untied the shepherd's boy in the hobs' pit, asked him what he knew, climbed
// out without him, was led back down to him, and there the page led nowhere.
// Out of the cave is one walk, over rooms the company came in by (OR-11318), and then home by the road.
const pens = `
  Place town "Grassland" is settlement at 0, 0.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place wild "the fells" is wilderness at 1, 0.
  Place hill "the hill" is room within wild at 0, 0 outdoors.
  Place cave "the cave" is site within wild.
  Place mouth "the cave mouth" is room within cave at 0, 0 indoors.
  Place pit "the captives' pit" is room within cave at 1, 0 indoors.
  Place ledge "the high ledge" is room within cave at 0, 1 indoors.
  Passage road "the town road" is road between green and hill.
  Passage hole "the hole" is path between hill and mouth.
  Passage rope "the rope" is path between mouth and pit.
  Passage step "the step" is path between mouth and ledge.
  Company party "You" of 1 at green.
  Person boy "Alfric Brook" at pit { Role "a shepherd's son". Ancestry human. Peaceable. Pronouns he. Uses go. }
  Pursuit stay for boy "keeping close to you" priority 30 when following(boy, party) seeks together(boy, party).
  Initially Assert home(boy, green). Initially Set thanks(boy) to 8. Initially Assert acceptsEscort(boy, party).
  Topic hobs with boy "Ask {boy} about the hobs" when true once { Says "'They cannot stand bells.'". }
  Relation freed(group).
  Rule boy_home heard near boy when cameHome(boy) and not freed(boy) says "His mother sees him." { Assert freed(boy). }
  Objective take when at(boy, pit) and not freed(boy) or following(boy, party) "{boy} wants taking home to {town}.".
  Goal freed(boy).`;
describe('someone to be taken home', () => {
  it('is led to be asked along first, and then home, never told to go their own way', async () => {
    const t = await Tiny.start(pens, { horizon: ['inhabitants'] });
    for (const go of ['road,t__hill', 'hole,t__mouth', 'rope,t__pit']) { await t.perform(`go(t__${go})`); }
    t.follow('take');
    const led: (string | undefined)[] = [];
    for (let n = 0; n < 6 && !t.world.test(ModuleWriter.call('t__freed', 't__boy')); n++) {
      const [gold] = t.gold, act = gold?.for ?? gold?.command;
      led.push(act);
      if (!act) { break; }
      await t.perform(act);
    }
    expect(led).toEqual(['lead(t__boy)', 'travel:t__hill', 'go(t__road,t__green)']);
  });
  // His home is nowhere the company has been: once he comes along it is where he lives that the aim is for, on the page
  // open all the while (OR-11106: twenty acts with him at their side, and "the way toward Grassland is known, but
  // nothing here goes on along it now"; reopened, the same game led there).
  it('is led home on the page kept open since they were found, as on the same game reopened', async () => {
    const taken = pens.replace(/Objective take .*$/m, `Objective take when acceptsEscort(boy, party) and not freed(boy)
      "{boy} wants taking home to {town}.".`).replace('of 1 at green', 'of 1 at hill');
    const t = await Tiny.start(taken, { horizon: ['inhabitants'] });
    for (const go of ['hole,t__mouth', 'rope,t__pit']) { await t.perform(`go(t__${go})`); }
    t.follow('take');
    for (const act of ['lead(t__boy)', 'travel:t__hill', 'go(t__road,t__green)']) {
      expect(t.gold[0]?.for ?? t.gold[0]?.command).toBe(act);
      const kept = Glanced.of(t.session).glance, reopened = Glanced.of(t.session.copy()).glance;
      expect([kept.following, kept.acts, kept.continuance])
        .toEqual([reopened.following, reopened.acts, reopened.continuance]);
      await t.perform(act);
    }
  });
});
