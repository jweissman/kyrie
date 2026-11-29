import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { CompanyPortraits } from '../../../src/paintings/company-portraits';
import { Canon } from '../../../src/canon/canon';

// Whoever is met is painted as one of their own people (the owner's sheets of 29 November: humans, elves and dwarves
// in every calling as men and women, and a sheet each of the halflings, orcs, ogres, trolls, gnolls, kobolds,
// lizardfolk, fishfolk, merfolk, snakefolk, catfolk, birdfolk, foxfolk and centaurs): a lizardfolk guide by a
// lizardfolk warrior's portrait, not his people's emblem; an elf weaver by an elf woman's, not a Dutch burgher's; a
// human innkeeper still by the old masters (data/paintings/likeness.json). A band of a people met as monsters (three
// kobolds) is shown by the portrait its people's record names (data/catalog/ancestries.json), as a pack of wolves is by
// the wolf's.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person gesk "Gesk" at yard { Role "a guide through the reeds". Ancestry lizardfolk. Calling warrior. Peaceable. Pronouns he. }
  Person ilse "Ilse" at yard { Role "a weaver". Ancestry elf. Peaceable. Pronouns she. }
  Person mag "Mag" at yard { Role "who keeps the inn". Ancestry human. Peaceable. Pronouns she. }
  Person kobolds "the kobolds" at yard { Role "kobolds from the old mine". Ancestry kobold. Calling warrior. Level 1. Numbers 3. Peaceable. }
  Goal false.`;
const shown = (t: Tiny, id: string) => {
  const src = t.screen.people.find(p => p.id === id)?.portrait?.src ?? '';
  return CompanyPortraits.all.find(p => p.file === src);
};

describe('a portrait of one\'s own people', () => {
  it('paints whoever is met as one of their own people, of their calling and as they present', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants', 'canon'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
    expect(shown(t, 't__gesk')).toMatchObject({ ancestry: 'lizardfolk', class: 'warrior' });
    expect(shown(t, 't__ilse')).toMatchObject({ ancestry: 'elf', class: 'commoner', presentation: 'woman' });
    // A human is painted by the old masters, as before.
    const mag = t.screen.people.find(p => p.id === 't__mag')?.portrait?.src ?? '';
    expect([mag.startsWith('paintings/') && !mag.includes('/pcs/'), shown(t, 't__mag')]).toEqual([true, undefined]);
    // A band of kobolds: their people's own portrait, the one its record names.
    expect(shown(t, 't__kobolds')?.id).toBe(Canon.ancestries.kobold!.portrait!.replace(/^pcs\//, ''));
  });
});
