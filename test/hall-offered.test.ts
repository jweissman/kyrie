import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallDraws } from '../src/survival/hall-draws';
import { HallOffers } from '../src/survival/hall-offers';
import { HallSelf } from '../src/survival/hall-self';

// A level is always a choice of three, charms and spells beside one another, while there are three things to be had
// (DR-773): over many builds, each as whoever takes at random would have it, some with a rope and some moved about.
class Builds {
  static short(key: string): string[] {
    const draws = new HallDraws(key), self = new HallSelf(HallCast.you([0, 0])), offers = new HallOffers(draws);
    const out: string[] = [], rope = Math.floor(draws.of('rope') * 40);
    for (let level = 2; level <= 20; level++) {
      self.rises();
      if (level === rope) { self.finds('found', 'rope'); }
      const offered = offers.at(level, self), heads = offered ? HallOffers.heads(offered) : [];
      if (heads.length !== 3) { out.push(`${key}, ${level}: ${heads.length}`); }
      if (!offered || !heads.length) { continue; }
      const { slots = [], spells } = offered, n = Math.floor(draws.of('takes', level) * (slots.length + spells.length));
      const { to, spell } = HallOffers.chosen(offered, n);
      if (spell) { self.learns(spell); } else { self.charmed(to!.charm!, to!); }
      const some = self.pack.stood(1);
      if (some) { self.pack.puts(some, Math.floor(draws.of('moves', level) * 12)); }
    }
    return out;
  }
}
test('three things are offered at every level from the second to the twentieth, whatever was taken before', () => {
  expect(Array.from({ length: 40 }, (_, n) => Builds.short(`offered-${n}`)).flat()).toEqual([]);
});
