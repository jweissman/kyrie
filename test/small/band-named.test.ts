import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { BandNames } from '../../src/narrative/band-names';
import { BandNoun } from '../../src/rules/band-noun';
import { Likeness } from '../../src/paintings/likeness';
import { BandFaces } from '../../src/paintings/band-faces';
import { Sitters } from '../../src/paintings/sitters';

// A band its author named as someone's is told one by one by that name, not by its kind (CO-14: Skell's sons had
// fought as "Human 1", "Human 2", "Human 3"); a band named by its kind keeps its kind and number.
const yard = (name: string, role: string) => `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person sons "${name}" at yard { Role "${role}". Ancestry human. Calling warrior. Level 1. Numbers 3. Temperament territorial. }`;
describe('a band of three', () => {
  it("named as someone's, is the first, the second and the third of them", async () => {
    const t = await Tiny.start(yard("Skell's sons", "three of Skell's crew, not all of them his sons"),
      { horizon: ['inhabitants'] });
    const names = t.journey.campaign.readout.creatures.map(c => c.name).filter(n => /Skell/.test(n));
    expect(names).toEqual(["The first of Skell's sons", "The second of Skell's sons", "The third of Skell's sons"]);
  });
  it('named by its kind, is numbered by it', async () => {
    const t = await Tiny.start(yard('the footpads', 'footpad'), { horizon: ['inhabitants'] });
    const names = t.journey.campaign.readout.creatures.map(c => c.name).filter(n => /ootpad/.test(n));
    expect(names).toEqual(['Footpad 1', 'Footpad 2', 'Footpad 3']);
  });
  // Of a kind its author named with its article: "The an umber wolf hits Tamsin" had been told on the glass's edge.
  it('of a kind named with its article, is told without it', async () => {
    const t = await Tiny.start(`
      Species umber_wolf "an umber wolf" like wolf temperament territorial described "A wolf the colour of the cliffs.".
      Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
      Person pack "the umber wolves" at yard { Role "a pack of umber wolves, the colour of the cliffs".
        Species umber_wolf. Numbers 2. }`, { horizon: ['inhabitants'] });
    const told = [...BandNames.of(t.journey.campaign).entries()].filter(([id]) => /pack/.test(id)).map(([, n]) => n);
    expect(told).toEqual(['the umber wolf', 'the umber wolf']);
  });
});
// The owner's play, 28 December: two thieves on the road had been "Human 1" and "Human 2", two blank cards.
describe('a band of people whose role is a sentence', () => {
  const road = (name: string, role: string, n = 2) => `
    Place road "the road" is room at 0, 0 outdoors. Company party "You" of 1 at road.
    Person band "${name}" at road { Role "${role}". Ancestry human. Numbers ${n}. Level 1. Temperament territorial. }`;
  const men = 'two hard-faced men with cudgels, who live off the road between the farms';
  it('is numbered and told of by what its name calls each of them', async () => {
    const { campaign } = (await Tiny.start(road('two footpads', men), { horizon: ['inhabitants'] })).journey;
    const ids = campaign.readout.inhabitants.t__band!, told = BandNames.of(campaign);
    expect(campaign.readout.creatures.filter(c => ids.includes(c.id)).map(c => c.name)).toEqual(['Footpad 1', 'Footpad 2']);
    expect(ids.map(id => told.get(id))).toEqual(['the footpad', 'the footpad']);
  });
  it('is painted each in a face of their own, by their trade and as they are said to be, and the same every time', () => {
    const paint = () => [...BandFaces.of({ name: `two footpads, ${men}`, called: 'footpad' },
      [{ id: 'a', raceId: 'human' }, { id: 'b', raceId: 'human' }], 's0', []).values()], faces = paint();
    expect(new Set(faces).size).toBe(2);
    expect(faces).toEqual(paint());
    for (const id of faces) { expect([Likeness.sitter(id)?.sex, Sitters.callings[id]?.has('footpad')]).toEqual(['man', true]); }
  });
  it('is one of them where its name has a word only for them all', async () => {
    const { campaign } = (await Tiny.start(road('the gate-watch', 'those of the garrison at the gate'),
      { horizon: ['inhabitants'] })).journey, ids = campaign.readout.inhabitants.t__band!;
    expect(campaign.readout.creatures.filter(c => ids.includes(c.id)).map(c => c.name))
      .toEqual(['The first of the gate-watch', 'The second of the gate-watch']);
    expect(BandNames.of(campaign).get(ids[0]!)).toBe('one of the gate-watch');
  });
  it('is called one of its own by every way a band is named', () => {
    const named = { 'two footpads': 'footpad', 'the three Ebb cask-haulers': 'Ebb cask-hauler', 'a crew of Masons, cutting': 'Mason',
      'the Tithe men': 'Tithe man', 'three men from Dunmere': 'man', 'the Stave-Brethren': 'Stave-Brother',
      'the crowd': undefined, 'Abel Candlish and Wenn Ashdown': undefined };
    for (const [name, one] of Object.entries(named)) { expect([name, BandNoun.one(name)]).toEqual([name, one]); }
  });
});
