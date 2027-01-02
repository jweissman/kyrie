import { describe, expect, test } from 'bun:test';
import { BuildTelling, type BuildTold } from '../src/presentation/build-told';
import type { Offered, SpellId } from '../src/survival/hall-types';
import { HallCast } from '../src/survival/hall-cast';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallPack } from '../src/survival/hall-pack';
import { HallPlaces } from '../src/survival/hall-places';
import { HallSelf } from '../src/survival/hall-self';

const stands = ({ places }: BuildTold): (string | undefined)[] => places.map(p => p.thing);
const mage = (): BuildTelling => {
  const self = new HallSelf(HallCast.you([0, 0]));
  for (let n = 1; n < 6; n++) { self.rises(); }
  self.learns('burning_hands');
  self.learns('fireball', 2);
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
    expect([dots, Object.keys(at)]).toEqual([1, ['place-0', 'place-1', 'place-2', 'place-3', 'place-9']]);
    expect(at['place-2']).toEqual({ says: 'Sets fire to whoever strikes you.',
      charms: ['Fork: it strikes somebody else near you, too.'] });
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
    expect(build.does({ puts: 'magic_missile', at: 'place-3' })).toBe('Magic Missile does not go there');
    build.does({ leaves: 'fireball' });
    expect(build.told.kept).toContain('fireball');
  });
  test('nothing that is put in leaves another out of use while a place that it can take is empty (OR-14460)', () => {
    const learnt = HallLessons.ids;
    for (const one of learnt) {
      for (const two of learnt.filter(id => id !== one)) {
        for (const at of [0, 1, 2, 3].filter(n => HallPlaces.of(two, HallPack.slot(n)))) {
          const { pack } = new HallSelf(HallCast.you([0, 0]));
          const puts = (id: string, to: number) => { const room = pack.makesRoom(id, to), was = pack.stood(to);
            return { room, was, not: pack.puts(id, to) }; };
          const own = [0, 1, 2, 3].find(n => HallPlaces.of(one, HallPack.slot(n)) && !pack.stood(n));
          if (own === undefined || puts(one, own).not) { continue; }
          const { room, was, not } = puts(two, at);
          if (not || !was || room < 0) { continue; }
          expect([two, at, pack.stood(at), pack.stood(room)]).toEqual([two, at, two, was]);
        }
      }
    }
  });
  test('the missile is let go by the hand until another spell is, which goes from where it was', () => {
    const build = mage(), { first, fireball } = build.told.things;
    expect([first!.name, first!.at['place-9']!.says]).toEqual(['Magic Missile', 'All at once, one to each near you.']);
    expect(fireball!.at['place-9']!.then).toBe('Magic Missile is not let go by hand.');
    build.does({ puts: 'fireball', at: 'place-9' });
    expect(stands(build.told)).toEqual(['magic_missile', 'burning_hands', undefined, undefined, 'fireball']);
    // It would only change places with it, and so there is nothing to say.
    expect(build.told.things.magic_missile!.at['place-9']!.then).toBeUndefined();
    build.does({ puts: 'fireball', at: 'place-1' });
    expect(stands(build.told)).toEqual(['magic_missile', 'fireball', undefined, undefined, 'burning_hands']);
  });
  test('a way that the signature goes off by is a charm of whatever is let go, and is counted on it', () => {
    const self = new HallSelf(HallCast.you([0, 0])), build = new BuildTelling(self.pack);
    expect(build.told.things.first!.dots).toBe(0);
    self.charmed('echo', { slot: 'signature' });
    const { first } = build.told.things;
    expect([first!.dots, first!.at['place-9']!.charms]).toEqual([1, ['It goes off once more, after the first.']]);
  });
  test('at a level what is offered stands at the head, and goes only to where it does something', () => {
    const offers: Offered = { spells: [], charm: 'chain', slots: [{ slot: 'aura', spell: 'fireball', charm: 'chain' },
      { slot: 'primary', spell: 'magic_missile', charm: 'chain' }, { slot: 'reaction', charm: 'fork' }] };
    const told = mage().offered(offers, () => 1), [chain, fork] = told.offers!.map(id => told.things[id]!);
    expect([told.kept, chain!.name, chain!.first, fork!.name]).toEqual([[], 'Chain', 'place-2', 'Fork']);
    expect(chain!.at['place-2']).toMatchObject({ charms: [expect.stringMatching(/^Fork: /), expect.stringMatching(/^Chain: /)],
      offered: { n: 0, name: 'Fireball', dots: 2, card: 'Fireball: it goes on to those behind them.' } });
    expect([Object.keys(chain!.at), Object.keys(fork!.at)]).toEqual([['place-2', 'place-0'], ['place-3']]);
    expect(fork!.at['place-3']!.offered).toMatchObject({ n: 2, name: 'The Shared Blow' });
    expect(told.things.fireball!.stays).toBe(true);
  });
  test('a spell that is offered says what it does in each place, and what would go out of it', () => {
    const told = mage().offered({ spells: ['web', 'ray_of_frost'] }, () => 1), ray = told.things['offer-1']!;
    expect([ray.first, Object.keys(ray.at)]).toEqual(['place-1', ['place-0', 'place-1', 'place-2', 'place-3', 'place-9']]);
    expect(ray.at['place-1']).toMatchObject({ then: 'Burning Hands moves to "When you are struck".', offered: { n: 1 } });
  });
  test('a thing that is worn has no place, and says what it changes', () => {
    const build = BuildTelling.mage(), { kept, things } = build.told, ring = kept.find(k => things[k]!.name === 'Ring of Protection')!;
    expect(things[ring]).toMatchObject({ at: {}, put: 'on' });
    expect(things[ring]!.says.join(' ')).toContain('Armour class 11 → 9');
    build.does({ turns: ring });
    expect(build.told.things[ring]).toMatchObject({ name: 'Ring of Protection, worn', put: 'off' });
  });
  // A level whose spell went where the table has no way for it was never told, and the run stood still for good.
  test('whatever is learned, the place that the next spell goes to has words for it, and so has each that it stands in', () => {
    for (let n = 0; n < 4; n++) {
      const self = new HallSelf(HallCast.you([0, 0]));
      for (let level = 1; level < 20; level++) { self.rises(); }
      for (let k = 0; k < 8 && self.lessons.length; k++) {
        const { lessons: spells } = self, build = new BuildTelling(self.pack);
        const told = build.offered({ spells }, self.into.bind(self)), all = told.offers!.map(id => told.things[id]!);
        expect(all.filter(t => !t.at[t.first!]?.offered?.card).map(t => t.name)).toEqual([]);
        // And not only words, but a way of its own there.
        expect(spells.filter(s => !HallPlaces.of(s, HallPack.slot(self.into(s as SpellId))))).toEqual([]);
        expect(told.places.filter(p => p.thing && !told.things[p.thing]!.at[p.cell]?.says)).toEqual([]);
        self.learns(spells[(n * 5 + k * 7) % spells.length]!);
      }
    }
  });
});
