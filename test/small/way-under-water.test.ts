import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { KyrTemplates } from '../../src/world/kyr-template';
import { DeepMechanisms } from '../../src/world/deep/deep-mechanisms';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['probing'], ...options });

// A way shut with nothing there to open it by, known and stood before, is the last of a site's rooms the aim leads to
// (OR-10541; owner10's commoner: the gold went down a stair for a gallery under water, and up it again for a room it
// could go to, over and over). The seal at the stair's head, the foot below it, the gallery past the foot under water,
// and two rooms the other way, the first of them been to.
const workings = `
  Place works "the old workings" is site.
  Place seal "the sealed stair" is room within works indoors.
  Place foot "the stair foot" is room within works indoors.
  Place gallery "the low gallery" is room within works indoors.
  Place hall "the long hall" is room within works indoors.
  Place store "the far store" is room within works indoors.
  Company party "You" of 1 at seal.
  Relation drained().
  Passage down "the stair" is stair between seal and foot taking 1 minutes.
  Passage low "the gallery" is stair between foot and gallery taking 1 minutes
    opening when drained() "Black water fills the gallery to its roof.".
  Passage across "the hall way" is stair between seal and hall taking 9 minutes.
  Passage far "the store way" is stair between hall and store taking 9 minutes.
  Entity ore: fact "The old ore lay in the workings.".
  Objective vein when not knows(party, ore) toward works "What is left of {works} is still to be found.".
  Goal false.`;
const golden = (t: Tiny) => t.gold.map(a => a.label);
describe('a way under water', () => {
  it('is no step of the aim while a room the company can go to is left', async () => {
    const t = await start(workings);
    t.follow('vein');
    await t.play('To the stair foot');
    await t.play('To the sealed stair');
    expect(golden(t)).toEqual(['To the long hall']);
    // Back at the seal, the store past the hall still to be gone to, by a longer way than the gallery's.
    await t.play('To the long hall');
    await t.play('To the sealed stair');
    expect(golden(t)).not.toContain('To the stair foot');
    expect(t.glance.acts[0]?.label).toBe('To the long hall');
  });
  // And with every other room gone to, it is led back to no more: it was stood before and found shut (OR-11324; a
  // cleric on talirawe, led to the old workings' shaft from every room and out of it again, sixty presses of ninety).
  it('is led back to no more once it has been stood before, with nothing else left', async () => {
    const t = await start(workings);
    t.follow('vein');
    for (const to of ['stair foot', 'sealed stair', 'long hall', 'far store', 'long hall', 'sealed stair']) {
      await t.play(`To the ${to}`);
    }
    expect(golden(t)).toEqual([]);
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier' });
  });
});

// "The water has gone down … and it is still going", and three minutes later "Black water fills the cistern to the top
// of the steps" (impatient-presser-v3-9, P73 to P76; OR-13061): the way in is shut in the words for how high the water
// stands, as the place beside it is told.
describe('a drowned level, going down', () => {
  const drowned = Object.values(DeepPurposes.all).flatMap(p => p.mechanisms?.drowned ? [p.mechanisms.drowned] : []);
  it('is told as one height by the place and by the way in', async () => {
    expect(drowned.length).toBeGreaterThan(0);
    for (const words of drowned) {
      for (const [water, place, bar] of [[12, words.deep, words.flooded], [5, words.going, words.sinking]] as const) {
        const group = (name: string, values: Record<string, string>) =>
          KyrTemplates.group(DeepMechanisms.template, name, values, 'the spec');
        const t = await start(`
          Place cistern "the deep cistern" is site.
          Place landing "the cistern landing" is room within cistern indoors.
          Place hall "the drowned hall" is room within cistern indoors.
          ${group('drownedway', { id: 'walkway', name: 'the walkway', kind: 'path', a: 'landing', b: 'hall',
    minutes: '1', level: 'cistern', flooded: words.flooded, sinking: words.sinking }).join('\n')}
          ${group('drownedarrival', { level: 'cistern', arrival: 'landing', deep: words.deep, going: words.going })
    .join('\n')}
          Measure deepWater(place). Initially Set deepWater(cistern) to ${water}.
          Company party "You" of 1 at landing.
          Goal false.`);
        expect([t.screen.observed.map(o => o.text), t.screen.exits[0]!.blocked]).toEqual([[place, bar], bar]);
      }
    }
  });
});
