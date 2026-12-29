import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { FirstQuestions } from './support/first-questions';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';
import { QuantityOrigins } from '../scripts/quantity/origins';

// A question asked on grounds (OR-1680; the pin is test/features/choice/grounded-questions), in a whole fresh life: the
// reference game come into by the brothers' errand (the life creation begins with, its country's first origin), and
// everyone in its first town spoken with where they stand, nothing done. The woods unseen, the king-barrow never heard
// of and the walled stair under the stones never come to are none of them asked; the barrow under the woods, named in
// the brothers' letter, is asked of with that said (the Stone-Singers' halls, fresh1's first deep since it is drawn:
// FirstDeep, OR-7353; the Delvers' workings before); every other question is anyone's to ask (what the matter is,
// news, where someone is going, whether they would come along; of someone come on in the wood by exploring, about the
// wood or the country round about they both stand in: OR-8560). About ten seconds: CI's suite, not the push lane.
// The life's own matter, asked about of whoever may know (data/origins/reference.kyrt's asks, OR-13470).
const own = 'about (your sister|the dead drover|the bell|the old writing|finding fifty coin)$';
describe('a fresh life\'s first town', () => {
  it('asks after nothing unheard of, and says how it knows what it asks', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'fresh1', '--origin', 'order',
      '--as', 'human/warrior/Wenna']));
    const grounds = FirstQuestions.census(journey.session).flatMap(a => a.grounds);
    expect(grounds.map(([label]) => label).join(' | '))
      .not.toMatch(/about the old woods|king-barrow|walled stair|old folk say/);
    const anyone = new RegExp(['how things are', 'news of', 'for news$', 'where (he|she|they) (is|are) going',
      'the country (off the road|round about)', 'about the wood$', 'whether .* would come', own].join('|'));
    expect(grounds.filter(([label, by]) => !by && !anyone.test(label) && !/brothers' letter/.test(label))).toEqual([]);
    // What else the healer knows is asked once they are asked who would come along (DR-510), and says its grounds.
    GeneratedWorld.put(journey.session, 's1_taproom');
    await Played.leg(journey.session, 'region__s1_innkeeper_matter');
    const sayings = () => FirstQuestions.census(journey.session).flatMap(a => a.grounds)
      .filter(([label]) => /old folk say/.test(label));
    expect(sayings()).toEqual([]);
    // And what the old folk say, once the company has been below (29 December, OR-13406, DR-510).
    const below = journey.campaign.world.related('region__deepLevelOf').map(r => r.args[0]!.replace('region__', ''))
      .find(id => id.startsWith('s1_'))!;
    GeneratedWorld.put(journey.session, below);
    await Played.leg(journey.session, 'wait(party)');
    GeneratedWorld.put(journey.session, 's1_taproom');
    expect(sayings()).toEqual([
      ['Ask what the old folk say of the old halls under the beeches', "you had it from the brothers' letter"]]);
  }, 30000);
  // Over the reference seed (s0, the owner's) and every life creation offers there (OR-1082, the owner: "you shouldn't
  // just start being able to ask incredibly specific questions about the world without grounding it somehow"): every
  // question the first town offers says how the company knows enough to ask it, or is anyone's to ask, or asks after
  // the life's own matter (a sister, a debt). Measured 30 November on s0 and s4: ten lives, none asked of anything
  // unheard of (s4 left to the census by hand, for the suite's time).
  // One test a life (OR-7320: each life's fights are now forecast as its own, its qualities and pack read, where
  // the five had shared the first life's; together they had come to 94 s on CI's runner against the 90 s bound): the
  // lives in a literal table, so that the feature file's names are read without running the spec (haystack), held to
  // those creation offers.
  const lives = ['order', 'debt', 'wanderer', 'map', 'lost', 'wager'] as const;
  it('names every life creation offers on the reference seed', async () => {
    expect(await QuantityOrigins.offered('s0')).toEqual([...lives]);
  }, 30000);
  const anyone = new RegExp(['how things are', 'news of', 'for news$', 'where (he|she|they) (is|are) going',
    'the country (off the road|round about)', 'about the wood$', 'whether .* would come', 'what (he|she|they) (is|are) carrying',
    own, 'where a person finds', 'for (\\w+) days more', 'what you owe'].join('|'));
  it.each([["order"], ["debt"], ["wanderer"], ["map"], ["lost"]] as const)(
    'asks nothing unheard of of the %s life creation offers on the reference seed', async origin => {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--origin', origin,
        '--as', 'human/warrior/Wenna']));
      // A debt's aim says from its first page to ask Finnan about the old woods.
      const bid = origin === 'debt' ? 'Ask about the old woods' : undefined;
      const ungrounded = FirstQuestions.census(journey.session).flatMap(a => a.grounds
        .filter(([label, by]) => /^Ask /.test(label) && label !== bid && !by && !anyone.test(label))
        .map(([label]) => `${origin} ${a.name}: ${label}`));
      expect(ungrounded).toEqual([]);
    }, 90000);
});
