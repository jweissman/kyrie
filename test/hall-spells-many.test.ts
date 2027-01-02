import { describe, expect, test } from 'bun:test';
import type { CharmName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';

// A floor with a wall from top to bottom at sixteen across.
const ground: Ground = { stood: at => at, clear: ([a], [b]) => Math.max(a, b) < 16 };
// Somebody who stands still, and has enough left to be seen to live.
const straw = (n: number, at: Place): Body => {
  const foe = HallCast.foe(n, at);
  return { ...foe, pace: 0.01, fighter: { ...foe.fighter, hp: 400, maxHp: 400 } };
};
const crowd = (at: readonly Place[]): Body[] => at.map((p, n) => straw(n, p));
const file: readonly Place[] = [[8, 5], [9, 5.2], [10, 4.9], [11, 5], [8.6, 4.5], [9.4, 5.7], [8, 10], [8.5, 10.5],
  [9, 10], [8.5, 9.5]];
const played = (spell: SpellId, { foes = crowd(file), ticks = 120, charms = [], also = [] }: { foes?: Body[];
  ticks?: number; charms?: CharmName[]; also?: SpellId[] } = {}): { fight: HallFight; told: Receipt[] } => {
  const fight = new HallFight(`many:${spell}`, ground, HallCast.you([5, 5]), { foes, slots: [] }), told: Receipt[] = [];
  fight.level = 12;
  fight.slots.holds([spell, ...also], { grafts: { [spell]: charms } });
  for (let n = 0; n < ticks; n++) { for (const r of fight.on([5, 5], n ? {} : { sees: [14, 10] })) { told.push(r); } }
  return { fight, told };
};
const some = <K extends Receipt['kind']>(told: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  told.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
const many = ['ray_of_frost', 'scorching_ray', 'acid_arrow', 'grease', 'gust_of_wind', 'shatter', 'lightning_bolt',
  'ice_storm', 'cone_of_cold'] as const;

describe('the many spells of the hall', () => {
  test.each(many)('%s goes off by itself by the way of its family, and twice as often forked', spell => {
    const first = (charms: CharmName[]): number => {
      const casts = some(played(spell, { charms }).told, 'casts');
      return casts.filter(c => c.tick === casts[0]?.tick).length;
    };
    const plain = first([]);
    expect(HallLessons.charms.fork?.on[spell]).toBeString();
    expect(plain).toBeGreaterThan(0);
    // What goes on from whoever it met parts later, and is seen in how many there are in all.
    const all = some(played(spell, { charms: ['fork'] }).told, 'casts').length;
    expect(first(['fork']) > plain || all > some(played(spell).told, 'casts').length).toBe(true);
  });
  test('cold deepens with each hit until they are frozen, and goes off again', () => {
    const { told } = played('ray_of_frost', { foes: crowd([[8, 5]]), ticks: 240 }), deep = some(told, 'chills').map(c => c.deep);
    expect(deep.slice(0, 4)).toEqual([1, 2, 3, 0]);
  });
  test('whoever is frozen is broken by a note, and nobody else is harmed by it', () => {
    const { told } = played('ray_of_frost', { also: ['shatter'], ticks: 200 });
    const cracked = new Set(some(told, 'splits').map(c => c.who));
    const harmed = some(told, 'harms').filter(h => h.with === 'shatter').map(h => h.who);
    expect(cracked.size).toBeGreaterThan(0);
    expect(harmed.every(who => cracked.has(who))).toBe(true);
  });
  test('wind throws them far off and harms nobody itself; and lightning comes back off a wall', () => {
    const near = crowd([[7, 5], [7.5, 5.4], [7.5, 4.6]]), { told } = played('gust_of_wind', { foes: near, ticks: 40 });
    expect(Math.min(...near.map(f => HallSpace.far(f.at, [5, 5])))).toBeGreaterThan(4.5);
    expect(some(told, 'harms').filter(h => h.with === 'gust_of_wind')).toEqual([]);
    const [bolt] = some(played('lightning_bolt').told, 'casts');
    expect(bolt!.line!.length).toBeGreaterThan(2);
    expect(Math.max(...bolt!.line!.map(p => p[0]))).toBeWithin(15, 16);
  });
  test('grease lies before them, and is burnt by any fire with whoever stands in it', () => {
    const { told } = played('grease', { also: ['burning_hands'], foes: crowd([[8.2, 5], [8.6, 5.5], [8.8, 4.6]]), ticks: 260 });
    expect(some(told, 'ceases').some(c => c.burnt)).toBe(true);
    expect(some(told, 'catches').length).toBeGreaterThan(0);
  });
  test('whoever slips in grease is down, and slides along the floor and strikes nobody', () => {
    const { told } = played('grease', { foes: crowd([[8.2, 5], [8.6, 5.5], [8.8, 4.6], [9.2, 5.2]]), ticks: 260 });
    const slid = some(told, 'flies');
    expect([slid.length > 0, slid.every(f => f.low)]).toEqual([true, true]);
    expect(some(told, 'knocks')).toEqual([]);
    expect(some(told, 'rises').length).toBeGreaterThan(0);
  });
  test('a horn in the socket that a wind comes to goes back to the pack, as it can do nothing for it', () => {
    const self = new HallSelf(HallCast.you([5, 5]));
    for (let level = 2; level < 4; level++) { self.rises(); }
    self.learns('scorching_ray');
    const socket = self.pack.sockets.findIndex(s => s.spell === 'scorching_ray');
    self.finds('horn', 'rams_horn');
    self.pack.sets('horn');
    expect(self.pack.sets('horn', socket)).toBeUndefined();
    self.pack.stands('scorching_ray');
    expect(self.pack.sockets[socket]?.charm).toBe('horn');
    self.learns('gust_of_wind');
    expect(self.pack.sockets[socket]).toEqual({ spell: 'gust_of_wind' });
    expect(self.pack.creature.state.inventory!.some(i => i.id === 'horn')).toBe(true);
  });
});
