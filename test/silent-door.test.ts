import { describe, expect, it } from 'bun:test';
import { Knowing } from '../src/presentation/knowing';
import { Tiny } from './support/tiny';

// No way leads to a fight that nothing tells of (DR-707): a band its place says nothing of is heard by an open way, by
// its temper and its kind; its tracks are seen where that does not carry; and what lies in wait is known by the quiet.
// Of the places with a fight beyond a lone first company beside them, 208 of 360 had told nothing in the four reference
// countries, and all 68 of the adventures'.
const heard = { horizon: ['inhabitants'] };
describe('a way to a fight', () => {
  const at = async ({ more = '', species = 'wolf' } = {}, temper = 'territorial') => {
    const t = await Tiny.start(`Place yard "the yard" is room outdoors. Place pit "the pit" is room outdoors.
      Passage down "the way down" is path between yard and pit. Company party "You" of 1 at yard.
      Person wolves "the wolves" at pit { Role "wolves". Species ${species}. Numbers 2. Temperament ${temper}. } ${more}`, heard);
    return Knowing.of(t.journey.campaign).perceived.observations.map(o => o.text).join('\n');
  };
  it('tells of it by the sound of its temper, where whoever placed it says nothing', async () => {
    expect(await at()).toContain('Feet move about in the pit, and stop when you stop.');
  });
  // Of ten bands of four lives all ten had been "something moving" (MovingSounds).
  it('tells what moves there, as far as an ear can tell a body, and never a name', async () => {
    const told = { badger: 'Claws scratch in the pit, and then are still.',
      eagle: 'Wings open in the pit, and fold again.',
      snake: 'Something scrapes along the ground in the pit, and stops.',
      zombie: 'Feet drag in the pit, and stop when you stop.',
      beetle: 'Hard feet tick to and fro in the pit. They stop when you stop.',
      gnoll_guard: 'Mail chinks in the pit, and is quiet.',
      spirit: 'Something is moving in the pit. It stops when you stop.' };
    for (const [species, said] of Object.entries(told)) { expect(await at({ species })).toContain(said); }
  });
  it('tells of it by its tracks, where the way is too long for a sound', async () => {
    expect(await at({ more: 'Initially Set travelTime(down) to 6.' })).toContain('Tracks go to the pit, and none come back.');
  });
  it('tells of it to whoever listens at the door that shuts it off, with no light to see its tracks by', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room underground. Place pit "the pit" is room underground.
      Initially Assert unlit(yard). Passage down "the way down" is door between yard and pit.
      Thing leaf "the iron door" on down { Tries listening. State closed blocking "It is shut.". }
      Person wolves "the wolves" at pit { Role "wolves". Species wolf. Numbers 2. Temperament territorial. }
      Company party "You" of 1 at yard.`, { horizon: ['inhabitants', 'probing'] });
    const told = () => Knowing.of(t.journey.campaign).perceived.observations.map(o => o.text).join('\n');
    expect(told()).not.toContain('the pit');
    await t.perform('listen(t__leaf)');
    expect(told()).toContain('Behind it, in the pit, something moves.');
  });
  it('tells of one that lies in wait by the quiet', async () => {
    expect(await at({}, 'ambush'))
      .toContain('The way to the pit is too quiet.');
  });
  // The sound takes the place of the least of a full page (GlanceLines.eased).
  it('tells of it in place of what lies here to be taken, where the place has much to say', async () => {
    const told = async (words: string) => {
      const t = await Tiny.start(`Place yard "the yard" is room outdoors. Observe look at yard when true "${words}".
        Place pit "the pit" is room outdoors. Passage down "the way down" is path between yard and pit.
        Item rod "a rod" is torch at yard. Item pole "a pole" is torch at yard. Company party "You" of 1 at yard.
        Person wolves "the wolves" at pit { Role "wolves". Species wolf. Numbers 2. Temperament territorial. }`, { horizon: [...heard.horizon, 'belongings'] });
      return [!!t.glance.life?.sounds, t.glance.contents?.text];
    };
    expect(await told('A yard.')).toEqual([true, 'You see a rod and a pole.']);
    expect(await told('A yard, broad, bare, grey, cold, wide, and swept by the wind.')).toEqual([true, undefined]);
  });
  it('says nothing of one that keeps the peace', async () => {
    expect(await at({ more: 'Initially Assert peaceable(wolves).' })).not.toMatch(/about in the pit|Tracks go/);
  });
});
