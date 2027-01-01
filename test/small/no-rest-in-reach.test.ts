import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import { ReaderApp } from '../../web/reader/reader-app';
import { LevelEarned } from '../support/level-earned';
import { Tiny } from '../support/tiny';

// Come down a drop with no way known back, all that is left past more than it can take, a company is not told to sleep
// under a roof first (AimPenned, OR-12833): a warrior was, for six pages, with no bed, no way to one and no row led,
// and died there (impatient-presser-v3-8, P45 to P50). It is told how it stands, and the least of the dangers is named
// and led, plain.
const dead = (id: string, at: string, numbers: number, level: number) => `Person ${id} "the ${id}" at ${at} {
    Role "bones, and awake". Species wolf. Numbers ${numbers}. Level ${level}. Temperament savage. Lair ${at}. }`;
const barrow = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place pit "the pit" is room within barrow indoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Place kennel "the kennel" is room within barrow indoors.
  Passage inn_door "the inn's door" is door between yard and inn.
  Passage track "the track to the barrow" is path between yard and mouth.
  Passage drop "the drop" is shaft between mouth and pit one way.
  Passage arch "the arch" is path between pit and hall.
  Passage crack "the crack" is path between pit and kennel.
  Company party "You" of 1 at mouth. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  ${dead('bones', 'hall', 6, 5)}
  ${dead('pack', 'kennel', 2, 1)}
  Relation delved(group).
  Objective delve when not delved(party) toward hall "Go down into the barrow.".
  Goal false.`;
const at = async (kyr: string) => {
  const t = (await Tiny.start(kyr, { horizon: ['services', 'needs', 'inhabitants', 'conflict'],
    party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] })).follow('delve');
  LevelEarned.by(t.campaign, 0);
  return t.look(true);
};
describe('a company told that what is left is beyond it', () => {
  it('is told that it knows no way back and has nowhere to rest, and led to the least of the dangers', async () => {
    const t = await at(barrow.replace('of 1 at mouth', 'of 1 at pit')), said = t.glance.need?.join(' ') ?? '';
    expect(said).toContain('You know no way back from here, and there is nowhere here to rest. '
      + 'The least danger ahead is at the kennel.');
    expect(said).not.toMatch(/night under a roof/);
    expect(t.gold).toEqual([]);
    expect(t.glance.acts[0]).toMatchObject({ exit: 'exit:t__kennel' });
    // Whoever walks the page's gold reads there that it stops with a word, and by which row it goes on (OR-14089).
    expect(ReaderApp.frontier(t.glance)).toEqual({ risked: t.glance.acts[0]!.choice });
    // By the row as it is drawn: the way it came by is the page's own way back.
    const back = { id: 'place:came', command: t.glance.acts[0]!.command } as Choice;
    expect(ReaderApp.frontier(t.glance, [back])).toEqual({ risked: 'place:came' });
  });
  it('is not told so where it knows the way out, though to no town', async () => {
    const t = await at(barrow.replace('is shaft between mouth and pit one way', 'is path between mouth and pit'));
    await t.perform('go(t__drop,t__pit)');
    expect(t.glance.need?.join(' ') ?? '').not.toMatch(/no way back/);
  });
});
