import { describe, expect, it } from 'bun:test';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Marks } from '../../src/presentation/marks';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { ModuleSource } from '../../src/world/kyr-values';
import type { Region, Site } from '../../src/world/region-writer';
import { Tiny } from '../support/tiny';

// The way into the hall a deep place's keeper holds says so before it is gone in by (OR-13021): four of the second
// level, whole, had been led in gold from the long hall "To the last hall", the row bearing no mark, and all four were
// down at the end of that one fight. It is told by what is heard at the threshold, never by what the company has not
// seen: no name, only that something keeps the hall, and how a fight with it would go.
const region = { name: 'low', key: 'low', sites: [] } as unknown as Region;
const site: Site = { id: 'w', kind: 'deep', name: 'the old place', hours: 2 };
const values = { w: 'w', name: site.name, old: 'Lapisoratio', oldup: 'LAPISORATIO', land: 't', x: '1', y: '8',
  kingdom: 'Aergodrice', kingdomup: 'AERGODRICE', kingdomkind: 'none', fallen: 'none', fate: 'They went down.',
  town: 't', townname: 'Windworth', keeper: 't_innkeeper', priest: 't_priest', merchant: 't_merchant', holy: 't_shrine',
  where: 'under the hill above Windworth', keeperat: 't_taproom' };
describe('the keeper of a deep place', () => {
  for (const art of DeepPurposes.order) {
    it(`is heard at every way into its hall, and drawn out of it by no noise, in the ${art} art's`, () => {
      const lines = ModuleSource.text(DeepSites.lines(region, site,
        { purpose: DeepPurposes.of(art)!, values, rivals: false }));
      const heart = lines.flatMap(l => /^ {2}Person w_keeper ".*?" at (\w+)/.exec(l)?.[1] ?? [])[0]!;
      const ways = lines.flatMap(l => /^ *Passage \w+ ".*?" is \w+ between (\w+) and (\w+)/.exec(l)?.slice(1) ?? [])
        .flatMap((id, i, all) => id === heart ? [all[i % 2 ? i - 1 : i + 1]!] : []);
      expect(ways.length).toBeGreaterThan(0);
      // In its own words, by the rules' one way of telling what comes from a next room (gives; OR-13580).
      expect(lines.filter(l => /^ {2}Observe w_keeper_heard beside \?w as sound /.test(l))).toHaveLength(1);
      expect(lines.join('\n')).toContain('Initially Assert gives(w_keeper, w_keeper_sound).');
      expect(lines.filter(l => l.includes('drawable(w_keeper)'))).toEqual([]);
    });
  }
  // The last hall of a choir as its art writes it, and four of the second level at its door, whole.
  const heard = DeepPurposes.of('stone')!.keeper.heard!;
  const choir = (level: number, fears: string) => `
  Place town "Hythe" is settlement. Place green "the green" is room within town outdoors.
  Place choir "the choir" is site.
  Place porch "the porch" is room within choir underground.
  Place long "the long hall" is room within choir underground.
  Place last "the last hall" is room within choir underground.
  Place root "the root of the hill" is room within choir underground.
  Passage lane "the lane" is path between green and porch.
  Passage stair "the stair" is stair between porch and long.
  Passage arch "the arch" is passage between long and last.
  Passage crack "a crack" is passage between last and root.
  Person singers "the Unsung" at last { Role "every singer at once". Species golem. Level ${level}. Temperament territorial.
    Lair last. Refuge root. Fears ${fears}. Warns "The wall stands up.". Flinches "The note falters.". }
${DeepSounds.beside({ id: 'singers', room: 'last', temperament: 'territorial', heard }, ['long', 'root']).join('\n')}
  Company party "You" of 4 at green.
  Objective last_hall when not been(party, last) toward last "Go in to {last}.".
  Goal false.`;
  const at = async (level: number, fears = 'knell') => {
    const t = await Tiny.start(choir(level, fears), { horizon: ['inhabitants', 'canon', 'belongings', 'probing'],
      party: (['cleric', 'warrior', 'thief', 'mage'] as const).map((classId, i) =>
        ({ name: ['Ana', 'Bo', 'Cy', 'Dee'][i]!, raceId: 'human' as const, classId, level: 2 })) });
    t.follow('last_hall');
    for (const way of ['go(t__lane,t__porch)', 'go(t__stair,t__long)']) { await t.perform(way); }
    const row = Marks.on(t.screen, [ChoiceList.ways(t.screen.exits)])[0]!.choices.find(c => c.id === 'exit:t__last');
    return { t, row };
  };
  const gold = (t: Tiny) => t.gold.map(a => a.label);
  it('is told at the way in to its hall, which is no gold for a company the fight is beyond', async () => {
    // Of the tenth level: such four beat it one time in twenty, and one of the eighth one time in four, which is only
    // "could be lost".
    const { t, row } = await at(10), said = t.glance.continuance!.said!;
    expect(row?.marks?.[0]).toMatchObject({ kind: 'fight', danger: 'deadly', ask: true, kept: 'never',
      said: expect.stringMatching(/^beyond you: By the sound of it, what is in there is more than you can take\.$/) });
    // Told by its sound, and not by its name, which nobody there has met with.
    expect([JSON.stringify(t.screen).includes('One low note comes out of the last hall'), said.includes('Unsung')])
      .toEqual([true, false]);
    // Something else worth doing is gold, and the page says why.
    expect(gold(t)).toEqual(['Out to the green']);
    // Four are as many as may go, so that they are told of no hands to look for (OR-13989).
    expect(said).toBe('What is left of the choir lies past more than the company can take as it stands: '
      + 'more seasoning, first. Look for paid work at Hythe.');
  });
  it('is gone in to in gold by a company it is no match for, the row saying so', async () => {
    const { t, row } = await at(1);
    expect(row?.marks?.map(m => m.kind)).toEqual(['heard']);
    expect(gold(t)).toEqual(['To the last hall']);
  });
  // Whoever brings what it cannot bear is led in to it: it goes back from them, and no fight lies that way.
  it('is gone in to in gold by a company that brings what it fears', async () => {
    const { t, row } = await at(8, 'stealth');
    expect(row?.marks ?? []).toEqual([]);
    expect(gold(t)).toEqual(['To the last hall']);
  });
});
