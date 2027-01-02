import { describe, expect, test } from 'bun:test';
import { BuildTelling, type BuildTold } from '../src/presentation/build-told';
import { HallCast } from '../src/survival/hall-cast';
import { HallSelf } from '../src/survival/hall-self';

const stands = ({ places }: BuildTold): (string | undefined)[] => places.map(p => p.thing);
const mage = (): BuildTelling => {
  const self = new HallSelf(HallCast.you([0, 0]));
  for (let n = 1; n < 6; n++) { self.rises(); }
  self.learns('burning_hands');
  self.learns('fireball', 'aura');
  self.charmed('fork', { slot: 'aura', spell: 'fireball' });
  return new BuildTelling(self.pack);
};

describe('the one page of how one fights and what one has (DR-759)', () => {
  test('has five places, always in one order, each with its own words for when', () => {
    const { places } = mage().told;
    expect(places.map(p => p.slot)).toEqual(['primary', 'area', 'aura', 'reaction', 'signature']);
    expect(new Set(places.map(p => p.when)).size).toBe(5);
    expect(stands(mage().told)).toEqual(['magic_missile', 'burning_hands', 'fireball', undefined, 'first']);
  });
  test('says of a thing what it does in each place, and what is on it goes with it', () => {
    const build = mage(), { at, dots } = build.told.things.fireball!;
    expect([dots, Object.keys(at)]).toEqual([1, ['place-1', 'place-2', 'place-3', 'place-9']]);
    expect(at['place-2']).toEqual({ says: 'Sets fire to whoever strikes you.',
      charms: ['Fork: somebody else near you is, too.'] });
    expect(at['place-3']!.says).not.toBe(at['place-1']!.says);
    expect(build.does({ puts: 'fireball', at: 'place-3' })).toBeUndefined();
    expect(stands(build.told)).toEqual(['magic_missile', 'burning_hands', undefined, 'fireball', 'first']);
    expect(build.told.things.fireball!.dots).toBe(1);
  });
  test('what stood there comes to where the other was, or goes back among the things, and the page says which', () => {
    const build = mage(), { at } = build.told.things.burning_hands!;
    expect(at['place-0']!.then).toBe('Magic Missile goes back among your things.');
    build.does({ puts: 'burning_hands', at: 'place-0' });
    expect(stands(build.told).slice(0, 2)).toEqual(['burning_hands', undefined]);
    expect(build.told.kept).toContain('magic_missile');
    expect(build.does({ puts: 'magic_missile', at: 'place-2' })).toBe('Magic Missile does not go there');
    build.does({ leaves: 'fireball' });
    expect(build.told.kept).toContain('fireball');
  });
  test('the missile is let go by the hand until another spell is, which goes from where it was', () => {
    const build = mage(), { first, fireball } = build.told.things;
    expect([first!.name, first!.at['place-9']!.says]).toEqual(['Magic Missile', 'All at once, one to each near you.']);
    expect(fireball!.at['place-9']!.then).toBe('Magic Missile is not let go by hand.');
    build.does({ puts: 'fireball', at: 'place-9' });
    expect(stands(build.told)).toEqual(['magic_missile', 'burning_hands', undefined, undefined, 'fireball']);
    expect(build.told.things.magic_missile!.at['place-9']!.then).toBe('Fireball goes back among your things.');
    build.does({ puts: 'fireball', at: 'place-1' });
    expect(stands(build.told)).toEqual(['magic_missile', 'fireball', undefined, undefined, 'first']);
  });
  test('a thing that is worn has no place, and says what it changes', () => {
    const build = BuildTelling.mage(), { kept, things } = build.told, ring = kept.find(k => things[k]!.name === 'Ring of Protection')!;
    expect(things[ring]).toMatchObject({ at: {}, put: 'on' });
    expect(things[ring]!.says.join(' ')).toContain('Armour class 11 → 9');
    build.does({ turns: ring });
    expect(build.told.things[ring]).toMatchObject({ name: 'Ring of Protection, worn', put: 'off' });
  });
});
