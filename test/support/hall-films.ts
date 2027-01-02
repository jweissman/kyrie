import type { CharmName, SlotName } from '../../src/rules/charms';
import type { MasteryName } from '../../src/rules/masteries';
import { HallArts } from '../../src/survival/hall-arts';
import { HallFilm, type Filming } from '../../src/survival/hall-film';
import { HallLessons } from '../../src/survival/hall-lessons';
import { HallPlaces } from '../../src/survival/hall-places';
import type { Offered, Place, SpellId } from '../../src/survival/hall-types';

// Every choice that a level can offer shows its change (DR-773, OR-14442): what its film tells is not what the same
// film tells without it.
export type Asked = [name: string, offers: Offered, how?: Partial<Filming>];
export class Films {
  private static readonly late = { level: 24, start: [0, 0] } as const;
  static same(all: readonly Asked[]): string[] {
    return all.filter(([, offers, more]) => {
      const how: Filming = { ...this.late, ...more }, film = HallFilm.of(offers, how, 0)!;
      const without = HallFilm.of(offers, { ...how, without: true }, 0)!, ticks = Array.from({ length: film.lasts });
      return HallFilm.tells(ticks.map(() => film.seen(film.on())),
        ticks.map(() => without.seen(without.on()))) === undefined;
    }).map(([name]) => name);
  }
  // Those that begin with nobody in the picture, of some of all that can be offered.
  static empty(some: (one: Asked, n: number) => boolean): string[] {
    const { spells, arts, charms, signature, masteries } = this;
    // Each charm as the first of them, and not after each other besides.
    const firsts = charms.filter(([, , how]) => !Object.values(how?.grafts ?? {}).some(had => had.length));
    return [...spells, ...arts, ...firsts, ...signature, ...masteries].filter(some).filter(([, offers, more]) => {
      const film = HallFilm.of(offers, { ...this.late, ...more }, 0)!;
      const { framing } = film, began = film.foes.map(f => f.at);
      for (let n = 0; n < film.lasts; n++) { framing.sees(film.on(), film.at); }
      const { across, off: [x, y] } = framing.view, seen = ([a, b]: Place): boolean =>
        Math.abs(a - x) < across / 2 && Math.abs(b - y) < across * 5 / 16;
      return !seen([0, 0]) || !began.some(seen);
    }).map(([name]) => name);
  }
  static get spells(): Asked[] {
    return [...HallLessons.ids.flatMap(id => HallPlaces.all(id).map((slot): Asked =>
      [`${id}, ${slot}`, { spells: [id] }, { at: slot }])), ['the first, aura', { spells: [HallLessons.own] }, { at: 'aura' }]];
  }
  static get arts(): Asked[] {
    return HallArts.ids.flatMap((id): Asked[] => [[id, { spells: [id] }], [`${id} again`, { spells: [id], again: [id] }]]);
  }
  static get masteries(): Asked[] {
    return Object.keys(HallLessons.masteries).map(m => [m, { spells: [], masteries: [m as MasteryName] }]);
  }
  // Each charm where nothing stands; and on each spell in each place, as the first of them and after each other.
  static get charms(): Asked[] {
    const all = Object.entries(HallLessons.charms).map(([name, { alone }]) => ({ charm: name as CharmName, alone }));
    return all.flatMap(({ charm, alone }): Asked[] => [...Object.keys(alone).map((slot): Asked =>
      [`${charm} alone, ${slot}`, { spells: [], charm, slots: [{ slot: slot as SlotName }] }]),
    ...(Object.keys(HallLessons.all) as SpellId[]).flatMap(spell => HallPlaces.all(spell).flatMap(slot =>
      [[], ...all.map(c => [c.charm])].filter(had => had.every(c => HallPlaces.takes(spell, slot, c, { had: [] }))
        && HallPlaces.takes(spell, slot, charm, { had })).map((had): Asked =>
        [`${[...had, charm].join(', ')} on ${spell}, ${slot}`, { spells: [], charm, slots: [{ slot, spell, charm }] },
          { grafts: { [spell]: had } }])))]);
  }
  // And each as the third, after every two others that it can come after (DR-777).
  static get thirds(): Asked[] {
    const all = Object.keys(HallLessons.charms) as CharmName[], none = { had: [] };
    return (Object.keys(HallLessons.all) as SpellId[]).flatMap(spell => HallPlaces.all(spell).flatMap(slot =>
      all.flatMap((a, n) => all.slice(n + 1).map(b => [a, b]))
        .filter(([a, b]) => HallPlaces.takes(spell, slot, a!, none)
        && HallPlaces.takes(spell, slot, b!, { had: [a!] })).flatMap(had => all.filter(c =>
        HallPlaces.takes(spell, slot, c, { had })).map((charm): Asked => [`${[...had, charm].join(', ')} on ${spell}, ${slot}`,
        { spells: [], charm, slots: [{ slot, spell, charm }] }, { grafts: { [spell]: had } }]))));
  }
  static get signature(): Asked[] {
    return Object.keys(HallLessons.signature).flatMap(c => [undefined, 'fireball', 'cone_of_cold', 'lightning_bolt'].map(
      (signs): Asked => [`${c}, ${signs}`, { spells: [], charm: c as CharmName,
        slots: [{ slot: 'signature', charm: c as CharmName }] }, { signs }]));
  }
}
