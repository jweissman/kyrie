import { expect, test } from 'bun:test';
import { ItemCatalog } from '../src/item-catalog';
import { HallClock } from '../src/survival/hall-clock';
import { HallCast } from '../src/survival/hall-cast';
import { HallDraws } from '../src/survival/hall-draws';
import { HallFight } from '../src/survival/hall-fight';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import { HallThings } from '../src/survival/hall-things';
import type { Body, Ground, Place, Receipt } from '../src/survival/hall-types';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// What lies on the floor of the hall is a thing of the catalogue, and does what that says (DR-710, OR-14318).
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
const open: Ground = { stood: at => at, clear: () => true };
const left = (many: number, each = 1, has: readonly string[] = []): HallThings => {
  const things = new HallThings(open, new HallDraws('one'), () => undefined);
  for (let i = 0; i < many; i++) { things.falls([i, 0], 1, { tick: i * each, has: of => has.includes(of) }); }
  return things;
};
test('a new thing is left after twelve have fallen, and then one each twenty-seven seconds, in which a potion may be', () => {
  const second = HallClock.ticks, all = left(300, second).lying;
  expect([left(11), left(12)].map(t => t.lying.length)).toEqual([0, 1]);
  const fresh = all.filter(l => l.of !== HallThings.potion);
  expect([fresh.length, all.length > fresh.length]).toEqual([11, true]);
});
test('each but the potion is left once, and all are in the catalogue', () => {
  const all = left(20000).lying.map(l => l.of), once = all.filter(of => of !== HallThings.potion);
  expect(new Set(once).size).toBe(once.length);
  expect(once).toHaveLength(13);
  expect(all.indexOf('cloak_of_swiftness')).toBeGreaterThan(4);
  for (const of of all) { expect(ItemCatalog.canon.get(of).name).toBeString(); }
});
test('what is found is worn where it is the better, and else is kept', () => {
  const self = new HallSelf(HallCast.you([0, 0])), { body } = self, worn = (): string[] =>
    self.pack.things.flatMap(i => i.equipped ? [i.definition] : []);
  expect([self.finds('a', 'greater_boots_of_speed'), body.pace]).toEqual(['worn', HallCast.mage.pace * 1.1]);
  expect([self.finds('b', 'boots_of_speed'), body.pace]).toEqual(['kept', HallCast.mage.pace * 1.1]);
  const before = self.pack.readings.armour;
  expect(self.finds('c', 'round_shield')).toBe('worn');
  expect(self.pack.readings.armour).toBe(before - 1);
  expect(worn()).toContain('round_shield');
});
test('a shield wears out as the books have it, a suit of wood is gone with one blow, and each can be found again', () => {
  const run = new HallRun('three', ground, HallRoom), { start } = HallRoom, { fighter } = run.fight.player;
  const has = (of: string): boolean => run.pack.things.some(i => i.definition === of && i.equipped);
  for (const [id, of] of ['suit_of_wood', 'round_shield'].entries()) { run.things.lying.push({ id, of, at: start }); }
  run.on(start);
  expect([has('suit_of_wood'), has('round_shield')]).toEqual([true, true]);
  // Battered already, and with no missile to keep them off: a sound one lasts for more than a minute of a full hall.
  fighter.equipment.bearing!.hits = 2;
  (run as unknown as { missile: { reach: number } }).missile.reach = 0;
  const kinds = new Set<string>();
  for (let i = 0; i < 180 * HallClock.ticks && (has('suit_of_wood') || has('round_shield')); i++) {
    fighter.hp = fighter.maxHp;
    for (const r of run.on(start, run.offers && { takes: 0 })) { if (r.kind === 'rules') { kinds.add(r.event.type); } }
  }
  expect([has('suit_of_wood'), has('round_shield'), kinds.has('spared'), kinds.has('wear')]).toEqual([false, false, true, true]);
});
test('a charm goes into the first socket that has room, and the next is kept', () => {
  const self = new HallSelf(HallCast.you([0, 0]));
  expect([self.finds('a', 'long_needle'), self.finds('b', 'looking_glass')]).toEqual(['set', 'kept']);
  expect(self.body.fighter.shots).toEqual({ magic_missile: { through: 1 } });
});
test('a potion lies there for one who is whole, and is drunk by one who has been hurt', () => {
  const run = new HallRun('one', ground, HallRoom), { start } = HallRoom, { fighter } = run.fight.player;
  run.things.lying.push({ id: 1, of: HallThings.potion, at: start });
  run.on(start);
  expect(run.things.lying).toHaveLength(1);
  fighter.hp = 1;
  const said = run.on(start).find(r => r.kind === 'finds');
  expect([said, run.things.lying, fighter.hp]).toMatchObject([{ of: HallThings.potion, use: 'drunk' }, [], fighter.maxHp]);
});
// A fight with one charm in the socket of the missile, and rats that stand where they are put.
const shot = (charm: string, at: readonly Place[]): { foes: readonly Body[]; all: Receipt[] } => {
  const you = HallCast.you([0, 0]), self = new HallSelf(you), { slot } = HallCast.spells();
  self.finds('charm', charm);
  const foes = at.map((a, n): Body => {
    const rat = HallCast.foe(n, a);
    return { ...rat, pace: 1e-3, fighter: { ...rat.fighter, hp: 9000, maxHp: 9000 } };
  });
  const fight = new HallFight('one', open, you, { foes, slots: [{ ...slot, every: 99 }] });
  return { foes, all: Array.from({ length: 40 }, () => fight.on([0, 0])).flat() };
};
const harm = (all: readonly Receipt[], who: string): number =>
  all.reduce((n, r) => n + (r.kind === 'rules' && r.event.type === 'damage' && r.event.target === who ? r.event.amount : 0), 0);
test('the long needle sends a missile on through one more who stands behind, whole', () => {
  const { all, foes } = shot('long_needle', [[3, 0], [5, 0.2], [7, 0]]);
  const [first, second, third] = foes.map(f => harm(all, f.fighter.id)) as [number, number, number];
  expect([first >= 2, second >= 2, third]).toEqual([true, true, 0]);
  expect(all.filter(r => r.kind === 'looses').map(r => r.from)).toEqual([undefined, foes[0]!.fighter.id]);
});
test('the looking-glass has it leap to the nearest other, wherever they stand, with half the harm', () => {
  const { all, foes } = shot('looking_glass', [[3, 0], [2, 4], [-6, 0]]);
  const [first, second, third] = foes.map(f => harm(all, f.fighter.id)) as [number, number, number];
  expect([first >= 2, second >= 1, second <= 2, third]).toEqual([true, true, true, 0]);
});
test('the ram\'s horn throws back whoever it strikes', () => {
  const { foes: [rat] } = shot('rams_horn', [[3, 0]]);
  expect(HallSpace.far(rat!.at, [0, 0])).toBeGreaterThan(5);
});
