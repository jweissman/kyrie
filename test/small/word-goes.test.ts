import { describe, expect, it } from 'bun:test';
import { readdirSync } from 'node:fs';
import { SceneModules } from 'kyr-lang';
import picayunes from '../../data/generation/wild/picayunes.json';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionElements } from '../../src/world/region-elements';
import { RegionWord } from '../../src/world/region-word';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Tiny } from '../support/tiny';

// What was done in one place is heard of in the next (OR-8127; data/rules/discovery.kyr: noised). A mill in a tiny
// world, and a town word goes to from it: its merchant hears it, a day after, as it ended.
class Milled {
  static start(near = ''): Promise<Tiny> {
    return Tiny.start(`Place ley "Ley" is settlement. Place ley_green "the green" is room within ley outdoors.
  Place mill "the mill on the brook" is room outdoors.
  Passage brook_way "the brook path" is path between ley_green and mill taking 5 minutes.
  Person miller "Abel" at mill { Role "a miller". Peaceable. }
  Person rose "Rose" at ley_green { Role "a merchant". Peaceable. Pronouns she. }
  Person ned "Ned" at ley_green { Role "a priest". Peaceable. Pronouns he. }
  Initially Assert wordGoes(mill, ley). Initially Assert hearsTalk(rose, ley, shop_talk).
  Initially Assert hearsTalk(ned, ley, shrine_talk).
  Stage story "a small story" of toll-dish at mill { keeper bound to miller.${near} }
  Company party "You" of 1 at mill.`, { horizon: [], seed: 'word-goes' });
  }
  static readonly looked = ['Talk to Abel', 'Ask Abel why the yard', 'Look over the toll-dish'];
  // All of a situation's Kyr, as written, in however many files, or as its scripts lower to.
  static async kyr(id: string): Promise<string> {
    const dir = `data/situations/${id}`, files = readdirSync(dir).filter(f => /\.(kyr|scene)$/.test(f)).sort();
    return (await SceneModules.texts(files.map(f => `${dir}/${f}`), NodeBundleSource.shared)).join('\n');
  }
  static heard(t: Tiny, who: string): boolean { return !!t.session.campaign.world.related('heardOf', `t__${who}`).length; }
}

describe('word of a thing done', () => {
  it('is known in the next town a day after, by whoever hears such talk, and told as it ended', async () => {
    for (const [ending, says] of [['Show Abel the second rim', 'the carts are going back'],
      ['Tell Abel the dish is fair', 'No cart has gone there since']] as const) {
      const t = await Milled.start();
      await t.play(...Milled.looked, ending, 'To the green', 'Talk to Rose');
      expect([ending, Milled.heard(t, 'rose'), t.journey.offers('Ask Rose what is said')]).toEqual([ending, false, false]);
      await t.play('==day 2 18:00');
      expect([ending, Milled.heard(t, 'rose'), Milled.heard(t, 'ned')]).toEqual([ending, true, false]);
      await t.play('Ask Rose what is said of the mill on the brook');
      expect(t.journey.latest).toContain(says);
      expect(t.journey.offers('Ask Rose what is said')).toBe(false);
    }
  });
  it('is nobody\'s where nothing was ended', async () => {
    const t = await Milled.start();
    await t.play(...Milled.looked, 'To the green', '==day 3 12:00', 'Talk to Rose');
    expect([Milled.heard(t, 'rose'), t.journey.offers('Ask Rose what is said')]).toEqual([false, false]);
  });
  it('is said in their own words by one who has them, though they had heard', async () => {
    const t = await Milled.start(' near bound to rose.');
    await t.play(...Milled.looked, 'Show Abel the second rim', 'To the green', '==day 2 18:00', 'Talk to Rose');
    expect([Milled.heard(t, 'rose'), t.journey.offers('Ask Rose what is said')]).toEqual([true, false]);
    await t.play('Tell Rose the second rim is off');
    expect(t.journey.latest).toContain('sell Abel\'s flour again');
  });
  it('goes from every place a country may have a story in to the two towns nearest, and never to its first', () => {
    for (const seed of ['word1', 'word2', 'word3']) {
      const region = WorldAssembler.region(seed, [0, 0]), goes = RegionWord.goes(region);
      const first = ReferenceSettlement.of(region)!.id;
      const from = [...region.settlements, ...region.sites.filter(s => s.cell !== undefined)].map(p => p.id);
      const homes = [...RegionElements.stories(region)].map(([id]) => id);
      expect(from.filter(id => goes.get(id)?.length !== RegionWord.towns)).toEqual([]);
      expect([...goes].filter(([id, to]) => to.includes(first) || to.includes(id))).toEqual([]);
      const places = RegionElements.of(region).filter(e => e.option.is === 'place').map(e => e.id);
      expect(homes.filter(id => !goes.has(id) && !places.some(p => id.startsWith(p)))).toEqual([]);
    }
  });
  it('is news of every ending a story of the land\'s has, but its being left', async () => {
    for (const id of Object.keys(picayunes.stages)) {
      const kyr = await Milled.kyr(id);
      const facts = [...kyr.matchAll(/Assert noised\((\w+), (?:home|gates), \w+\)/g)].map(m => m[1]!);
      expect([id, facts.length > 0, facts.filter(f => !kyr.includes(`Entity ${f}: fact`))]).toEqual([id, true, []]);
    }
  });
});
