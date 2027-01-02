import { expect, test } from 'bun:test';
import { Items } from '../src/campaign/items';
import { ItemCatalog } from '../src/item-catalog';
import { slotNames } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallDraws } from '../src/survival/hall-draws';
import { HallLevels } from '../src/survival/hall-levels';
import { HallNames } from '../src/survival/hall-names';
import { HallOffers } from '../src/survival/hall-offers';
import { HallRun } from '../src/survival/hall-run';
import { HallSelf } from '../src/survival/hall-self';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallRoom } from '../web/arenas/hall/hall-room';

// Whoever plays in the hall is one Creature of the engine's (OR-14294): what they wear is put on by the game's own
// acts, and the fight reads it.
const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
const begun = (): HallRun => new HallRun('one', ground, HallRoom);
const given = ({ pack: { store } }: HallRun, definition: string): void => {
  Items.take(store, HallNames.you, { id: definition, definition });
};
test('boots that are found do nothing in the pack, and quicken whoever wears them by what the catalogue says', () => {
  const run = begun(), { fight: { player } } = run;
  given(run, 'boots_of_speed');
  run.dressed();
  expect(player.pace).toBeCloseTo(HallCast.mage.pace, 9);
  expect(run.pack.wears('boots_of_speed')).toBeUndefined();
  run.dressed();
  expect(player.pace).toBeCloseTo(HallCast.mage.pace * 1.05, 9);
  run.pack.doffs('boots_of_speed');
  run.dressed();
  expect(player.pace).toBeCloseTo(HallCast.mage.pace, 9);
});
test('bracers that are worn are the armour of the one who fights', () => {
  const run = begun(), armour = (): number => run.fight.player.fighter.equipment!.armorAc, bare = armour();
  given(run, 'bracers_of_defense');
  run.pack.wears('bracers_of_defense');
  run.dressed();
  expect([bare === armour(), armour()]).toEqual([false, ItemCatalog.canon.equipment(run.pack.creature).armorAc]);
});
test('a level is the books\' to the creature and to the one who fights, and takes off nothing that is worn', () => {
  const you = HallCast.you([0, 0]), self = new HallSelf(you);
  Items.take(self.pack.store, HallNames.you, { id: 'boots', definition: 'boots_of_speed' });
  self.pack.wears('boots');
  you.fighter.hp = 2;
  for (let level = 2; level <= 3; level++) { self.rises(); }
  const { maxHp, hp, level } = you.fighter, { creature } = self.pack;
  expect([maxHp > HallCast.hp(1), hp, creature.base.maxHp, creature.base.level]).toEqual([true,
    2 + maxHp - HallCast.hp(1), maxHp, 3]);
  expect([level, creature.state.inventory!.find(i => i.id === 'boots')!.equipped]).toEqual([1, true]);
  expect(you.pace).toBeCloseTo(HallCast.mage.pace * 1.07, 9);
});
test('a charm in the socket of a slot goes back into the pack for a spell that it can do nothing for', () => {
  const self = new HallSelf(HallCast.you([0, 0]));
  for (let level = 2; level <= 9; level++) { self.rises(); }
  for (const spell of ['burning_hands', 'web', 'flaming_sphere'] as const) { self.learns(spell); }
  const at = self.pack.sockets.findIndex(s => s.spell === 'flaming_sphere');
  Items.take(self.pack.store, HallNames.you, { id: 'glass', definition: 'looking_glass' });
  expect([at, self.pack.sets('glass', at)]).toEqual([3, undefined]);
  self.learns('fireball', at);
  const { sockets } = self.pack, ball = sockets.find(s => s.spell === 'fireball');
  expect([sockets.indexOf(ball!), ball?.charm]).toEqual([3, undefined]);
  expect(self.pack.things.some(i => i.id === 'glass')).toBe(true);
});
test('once every place is taken a level offers two charms on what there is and one spell, which goes where least is built', () => {
  const self = new HallSelf(HallCast.you([0, 0]));
  for (let level = 2; level <= 11; level++) { self.rises(); }
  for (const spell of ['web', 'flaming_sphere', 'force_shield'] as const) { self.learns(spell); }
  expect(self.taken).toBe(true);
  for (const key of ['one', 'two', 'three']) {
    const offered = new HallOffers(new HallDraws(key)).at(11, self)!;
    expect([new Set(offered.slots?.map(s => s.charm)).size, offered.spells.length]).toEqual([2, 1]);
  }
  const goes = (): string => slotNames[self.into('fireball')]!;
  expect(goes()).toBe('area');
  self.charmed('widen', { slot: 'area', spell: 'web' });
  expect(goes()).toBe('aura');
  self.charmed('fork', { slot: 'aura', spell: 'flaming_sphere' });
  expect(goes()).toBe('reaction');
  // Likenesses are a charm that stands alone, and their place is taken too.
  const images = new HallSelf(HallCast.you([0, 0]));
  for (let level = 2; level <= 11; level++) { images.rises(); }
  images.charmed('fork', { slot: 'aura' });
  for (const spell of ['web', 'force_shield'] as const) { images.learns(spell); }
  expect([images.taken, slotNames[images.into('fireball')]]).toEqual([true, 'area']);
});
test('the body stays at the last level of the books, and a run goes ten levels on, which ask for more each time', () => {
  const self = new HallSelf(HallCast.you([0, 0])), body = (): number => self.pack.creature.base.level;
  for (let level = 2; level <= 23; level++) { self.rises(); }
  expect([body(), HallLevels.body(23), HallLevels.past(23), HallLevels.past(20)]).toEqual([20, 20, 3, 0]);
  const needs = Array.from({ length: 31 }, (_, i) => HallLevels.needs(i + 1));
  expect(needs.findIndex(n => n === Infinity)).toBe(29);
  expect(needs.slice(0, 29).every((n, i, all) => !i || n > all[i - 1]!)).toBe(true);
});
test('the pack shows the hit points of the fight, and a spell that is put in a slot goes off in it', () => {
  const run = begun();
  run.fight.player.fighter.hp = 3;
  expect(run.pack.creature.state.hp).toBe(3);
  expect(run.pack.sockets.map(s => s.spell)).toEqual(['magic_missile', undefined, undefined, undefined]);
  Items.take(run.pack.store, HallNames.you, { id: 'horn', definition: 'rams_horn' });
  run.pack.sets('horn', 0);
  run.dressed();
  expect(run.fight.player.fighter.shots).toEqual({ magic_missile: { back: 3 } });
});
test('what is found and not put on is counted for the page, and nothing that they came with', () => {
  const run = begun(), things = (): number | undefined => { run.dressed(); return run.standing.things; };
  expect(things()).toBeUndefined();
  given(run, 'boots_of_speed');
  expect(things()).toBe(1);
  run.pack.wears('boots_of_speed');
  expect(things()).toBeUndefined();
});
test('a spell that is learned stands in the slot its family is for, goes off there, and is over once it is put out', () => {
  const run = begun();
  given(run, 'long_needle');
  run.dressed();
  expect(run.pack.sets('long_needle', 0)).toBeUndefined();
  const { self } = run as unknown as { self: HallSelf };
  const standing = (): string[] => [...run.fight.slots.standing.keys()];
  for (let i = 0; i < 2; i++) { self.rises(); }
  self.learns('flaming_sphere');
  run.dressed();
  expect(run.pack.sockets).toEqual([{ spell: 'magic_missile', charm: 'long_needle' }, {}, { spell: 'flaming_sphere' }, {}]);
  expect([standing(), run.pack.stands('flaming_sphere', 2)]).toEqual([['flaming_sphere'], undefined]);
  run.dressed();
  expect([standing(), run.pack.stands('flaming_sphere')]).toEqual([['flaming_sphere'], undefined]);
  run.dressed();
  expect(standing()).toEqual([]);
});
