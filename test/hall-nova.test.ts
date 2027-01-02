import { expect, test } from 'bun:test';
import type { CharmName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallSignature } from '../src/survival/hall-signature';
import { HallSkins } from '../src/survival/hall-skins';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt } from '../src/survival/hall-types';
import { HallWave } from '../src/survival/hall-wave';

// The nova is one sphere, whatever is stacked on it (DR-750, OR-14414).
const open: Ground = { stood: at => at, clear: () => true };
const straw = (at: Place, n: number): Body => {
  const foe = HallCast.comes('goblin', n, at), { fighter } = foe;
  return { ...foe, pace: 1e-3, fighter: { ...fighter, hp: 500, maxHp: 500 } };
};
interface Dress { spells?: readonly string[]; charm?: CharmName; level?: number; ground?: Ground; seconds?: number }
// Let go in the first tick by one who stands in the middle, and does nothing else.
const gone = (places: readonly Place[], { spells = [], charm, level = 1, ground = open, seconds = 2 }: Dress = {}): {
  said: Receipt[]; foes: readonly Body[]; ids: readonly string[] } => {
  const foes = places.map(straw), ids = foes.map(f => f.fighter.id), { signature } = HallCast.spells();
  const fight = new HallFight('nova', ground, { ...HallCast.you([0, 0]), wards: 1e6 }, { foes, slots: [],
    signature: { ...signature, ...HallSignature.grown(level, HallCast.missiles(level)) } });
  fight.slots.holds(spells, charm && { slots: { signature: charm } });
  for (const one of fight.slots.standing.values()) { one.on = () => undefined; }
  return { ids, foes, said: Array.from({ length: seconds * HallClock.ticks }, (_, i) =>
    fight.on([0, 0], i ? {} : { signs: [1, 0] })).flat() };
};
const of = <K extends Receipt['kind']>(said: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  said.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
const ring: readonly Place[] = [[2, 0], [-4, 0], [0, 3], [5.5, 0]];

test('one sphere goes out through everybody, harms and throws each as it comes to them, and no missile follows', () => {
  const { said, ids } = gone([...ring, [20, 0]]), met = of(said, 'passes');
  expect(of(said, 'novas')).toHaveLength(1);
  expect(met.map(r => r.on)).toEqual([ids[0]!, ids[1]!, ids[2]!, ids[3]!]);
  expect(new Set(met.map(r => r.tick)).size).toBe(4);
  expect(new Set(of(said, 'harms').map(r => r.who)).size).toBe(4);
  expect(new Set(of(said, 'flies').map(r => r.who)).size).toBe(4);
  expect(said.filter(r => ['looses', 'lands', 'hurls'].includes(r.kind))).toEqual([]);
});
// It was stopped by every pillar at first, and met two of nine who were in it (1 January).
test('it goes through pillar and wall to all who are in it, and a level makes it larger and heavier', () => {
  const walled: Ground = { stood: at => at, clear: (_, to) => to[0] < 3 };
  expect(of(gone(ring, { ground: walled }).said, 'passes')).toHaveLength(4);
  const [young, old] = [1, 20].map(level => HallSignature.grown(level, HallCast.missiles(level)));
  expect([old!.far > young!.far + 1, old!.times > young!.times + 2]).toEqual([true, true]);
  expect(HallWave.wide(1, old!.far)).toBeCloseTo(old!.far);
});
test('fire in its skin lights them, cold slows and then freezes them, and lightning leaps on from its edge', () => {
  const many = Array.from({ length: 24 }, (_, n): Place => [3 * Math.cos(n / 4), 3 * Math.sin(n / 4)]);
  const plain = gone(many).said, lit = gone(many, { spells: ['fireball'] }).said;
  expect([of(plain, 'catches').length, of(plain, 'chills').length]).toEqual([0, 0]);
  expect(of(lit, 'catches').length).toBeGreaterThan(4);
  const cold = of(gone([[2, 0]], { spells: ['cone_of_cold'] }).said, 'chills').map(r => r.deep);
  expect(cold.slice(0, 2)).toEqual([1, 3]);
  const beyond: Place[] = [[6, 0], [9, 0]], leapt = of(gone(beyond, { spells: ['lightning_bolt'] }).said, 'passes');
  expect([of(gone(beyond).said, 'passes').length, leapt.length]).toEqual([1, 2]);
});
test('two things stacked on it are both in the one sphere, and both do their work on whom it passes', () => {
  const { said } = gone([[2, 0], [0, 2], [-2, 0], [0, -2], [2, 1], [-2, 1]], { spells: ['fireball', 'ice_storm'],
    charm: 'echo' });
  const all = of(said, 'novas');
  expect(all.map(n => n.skins)).toEqual([{ all: ['fire', 'cold'], goes: 'follows' }, { all: ['fire', 'cold'],
    goes: 'follows' }]);
  expect([of(said, 'catches').length > 0, of(said, 'chills').length > 0]).toEqual([true, true]);
});
test('by the charm in its slot a second follows, they are drawn in before it, or it stands and lets nobody in', () => {
  const follows = of(gone([[3, 0]], { charm: 'echo' }).said, 'novas').map(r => r.after);
  expect(follows[0]).toBeCloseTo(0);
  expect(follows[1]).toBeCloseTo(HallWave.is.follows, 1);
  const drawn = gone([[6, 0]], { charm: 'return' }).said, [first] = of(drawn, 'flies'), [met] = of(drawn, 'passes');
  expect([first!.way[0], first!.low, first!.tick < met!.tick]).toEqual([-1, true, true]);
  expect(met!.at[0]).toBeLessThan(4);
  const stood = gone([[2, 0]], { charm: 'linger', seconds: 1 }), { foes: [one] } = stood;
  expect(HallSpace.far(one!.at, [0, 0])).toBeGreaterThan(HallWave.is.wall - 0.5);
});
test('its card says it in a sentence, and then what is stacked on it', () => {
  expect(HallSkins.says(HallSkins.of([]))).toBe('');
  expect(HallSkins.says(HallSkins.of(['web', 'fireball', 'ray_of_frost', 'lightning_bolt'], 'echo')))
    .toBe(' It lights whom it passes, and slows them and then freezes them; a second follows it.');
  const offers = HallLessons.told({ spells: [], charm: 'echo', slots: [{ slot: 'signature', charm: 'return' }] });
  expect(offers.map(o => [o.slot, o.name])).toEqual([['Signature', 'The Drawing In']]);
});
