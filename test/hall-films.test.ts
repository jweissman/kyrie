import { describe, expect, test } from 'bun:test';
import { Charms, type CharmName, type SlotName } from '../src/rules/charms';
import type { MasteryName } from '../src/rules/masteries';
import { HallArts } from '../src/survival/hall-arts';
import { HallFilm, type Filming } from '../src/survival/hall-film';
import { HallFraming } from '../src/survival/hall-framing';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallPlaces } from '../src/survival/hall-places';
import type { Offered, SpellId } from '../src/survival/hall-types';

// Every choice that a level can offer shows its change (DR-773, OR-14442): what its film tells is not what the same
// film tells without it.
type Asked = [name: string, offers: Offered, how?: Partial<Filming>];
class Films {
  private static readonly late = { level: 24, start: [0, 0] } as const;
  static same(all: readonly Asked[]): string[] {
    return all.filter(([, offers, more]) => {
      const how: Filming = { ...this.late, ...more }, film = HallFilm.of(offers, how, 0)!;
      const without = HallFilm.of(offers, { ...how, without: true }, 0)!, ticks = Array.from({ length: film.lasts });
      return HallFilm.tells(ticks.map(() => film.seen(film.on())),
        ticks.map(() => without.seen(without.on()))) === undefined;
    }).map(([name]) => name);
  }
  static get spells(): Asked[] {
    return HallLessons.ids.flatMap(id => HallPlaces.all(id).filter(s => s !== 'signature').map((slot): Asked =>
      [`${id}, ${slot}`, { spells: [id] }, { to: () => slot }]));
  }
  static get arts(): Asked[] {
    return HallArts.ids.flatMap((id): Asked[] => [[id, { spells: [id] }], [`${id} again`, { spells: [id], again: [id] }]]);
  }
  static get masteries(): Asked[] {
    return Object.keys(HallLessons.masteries).map(m => [m, { spells: [], masteries: [m as MasteryName] }]);
  }
  // Each charm where nothing stands; on each spell, first and again, wherever it does something there; and the third
  // time, where there is then any more of the spell.
  static get charms(): Asked[] {
    return Object.entries(HallLessons.charms).flatMap(([name, { alone, on }]): Asked[] => {
      const charm = name as CharmName;
      return [...Object.keys(alone).map((slot): Asked =>
        [`${charm} alone, ${slot}`, { spells: [], charm, slots: [{ slot: slot as SlotName }] }]),
      ...Object.keys(on).flatMap(id => this.on(charm, id as SpellId))];
    });
  }
  // A ball that answers a blow bursts in two places at the most, and so is forked once.
  private static on(charm: CharmName, spell: SpellId): Asked[] {
    const more = (had: CharmName[]): boolean => {
      const [was, is] = [had, [...had, charm]].map(all => Charms.cast(HallLessons.family(spell), all));
      return was!.many !== is!.many || was!.on.length !== is!.on.length;
    };
    return HallPlaces.all(spell).filter(s => s !== 'signature' && HallPlaces.charm(spell, s, charm)).flatMap(slot =>
      (HallPlaces.goes(spell, slot) === 'outburst' ? [0] : [0, 1, 2]).map(n => Array<CharmName>(n).fill(charm)).filter(more).map((had): Asked =>
        [`${charm} ${had.length + 1} on ${spell}, ${slot}`, { spells: [], charm, slots: [{ slot, spell }] },
          { grafts: { [spell]: had } }]));
  }
  static get signature(): Asked[] {
    return Object.keys(HallLessons.signature).flatMap(c => [undefined, 'fireball', 'cone_of_cold', 'lightning_bolt'].map(
      (signs): Asked => [`${c}, ${signs}`, { spells: [], charm: c as CharmName,
        slots: [{ slot: 'signature', charm: c as CharmName }] }, { signs }]));
  }
}
describe('the films of what a level offers', () => {
  test('are looked at from no further than they need, with whoever plays and what comes of it in the picture', () => {
    const framing = new HallFraming(20, 5 / 8);
    framing.sees([{ tick: 1, kind: 'falls', who: 'a', at: [9, 4] },
      { tick: 1, kind: 'falls', who: 'b', at: [19, 4] }], [3, 4]);
    const { across, off: [x] } = framing.view;
    expect(across).toBeCloseTo(8.2);
    expect(x - across / 2).toBeLessThan(-1);
    expect(x + across / 2).toBeGreaterThan(7);
  });
  test('differ for every spell, in every place it can go to', () => { expect(Films.same(Films.spells)).toEqual([]); });
  test('are shown on a page that can be laid, whatever is offered', () => {
    const { spells, arts, charms, signature, masteries } = Films;
    for (const [, offers] of [...spells, ...arts, ...charms, ...signature, ...masteries]) {
      expect([HallLessons.over(offers)?.name ?? 'None', ...HallLessons.told(offers).flatMap(c => [c.name, c.says])]
        .every(Boolean)).toBe(true);
    }
  });
  test('differ for every art, and for each learned again', () => { expect(Films.same(Films.arts)).toEqual([]); });
  test('differ for every charm, alone and on every spell', () => { expect(Films.same(Films.charms)).toEqual([]); });
  test('differ for every way of the signature, and for every mastery', () => {
    expect(Films.same([...Films.signature, ...Films.masteries])).toEqual([]);
  });
});
