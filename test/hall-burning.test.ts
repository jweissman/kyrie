import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, FoeKind, Ground, Place, Receipt } from '../src/survival/hall-types';

// Fire that catches in the hall, with no page (DR-728, OR-14343).
const open: Ground = { stood: at => at, clear: () => true };
const one = (kind: FoeKind, n: number, at: Place, hp = 900): Body => {
  const body = HallCast.comes(kind, n, at);
  return { ...body, fighter: { ...body.fighter, hp, maxHp: hp } };
};
const begun = (foes: readonly Body[], key = 'fire'): HallFight =>
  new HallFight(key, open, HallCast.you([0, 0]), { foes, slots: [] });
const played = (fight: HallFight, seconds: number): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0])).flat();
// Lit by as many sparks as it takes, their save being against each.
const lit = (fight: HallFight, foe: Body, force?: number): void => {
  for (let i = 0; i < 40 && !fight.burning.lights(foe, `spark-${i}`, { ...force !== undefined && { force } }); i++) {
    // Another spark.
  }
};
const caught = (all: readonly Receipt[]): (string | undefined)[] =>
  all.flatMap(r => r.kind === 'catches' && r.from ? [r.who] : []);
// So many rats, shoulder to shoulder, far from whoever plays.
const pack = (many: number, hp?: number): Body[] =>
  Array.from({ length: many }, (_, i) => one('rat', i, [40 + i % 8 * 0.6, Math.floor(i / 8) * 0.6], hp));

test('whoever burns is told of it, loses hit points round by round, and it goes out by itself', () => {
  const foe = one('goblin', 1, [30, 0]), fight = begun([foe]);
  lit(fight, foe);
  const all = [...played(fight, 1), ...played(fight, 60)];
  expect(all.some(r => r.kind === 'quenched' && r.who === foe.fighter.id)).toBe(true);
  expect(foe.fighter.hp).toBeLessThan(900);
  expect(foe.quick).toBeUndefined();
});
test('whoever burns runs wild and bites nobody, but the dead come on alight', () => {
  for (const [kind, near] of [['rat', false], ['zombie', true]] as const) {
    const foe = one(kind, 1, [3, 0]), fight = begun([foe]);
    lit(fight, foe);
    const all = played(fight, 2), burns = fight.burning.has(foe);
    if (burns) { expect(all.some(r => r.kind === 'crouches')).toBe(false); }
    expect(fight.burning.wild(foe)).toBe(burns && !near);
    if (near) { expect(HallSpace.far(foe.at, [0, 0])).toBeLessThan(1.5); }
  }
});
test('whoever burns and has their way taken from them goes another (the crash of 1 January)', () => {
  const foe = one('goblin', 1, [30, 0]), fight = begun([foe]);
  lit(fight, foe);
  played(fight, 0.1);
  expect(fight.burning.has(foe)).toBe(true);
  foe.to = undefined;
  fight.on([0, 0]);
  expect(foe.to).toBeDefined();
});
test('fire goes from one to another in a crowd, and one spark does not clear it', () => {
  const counts = Array.from({ length: 20 }, (_, i) => {
    const foes = pack(40), fight = begun(foes, `crowd-${i}`);
    lit(fight, foes[20]!);
    const all = played(fight, 20), who = caught(all);
    // Nobody has the same fire twice.
    expect(new Set(who).size).toBe(who.length);
    return who.length;
  });
  expect(counts.filter(n => n > 0).length).toBeGreaterThan(12);
  expect(Math.max(...counts)).toBeLessThan(16);
});
test('with no force left it is passed to nobody; and who dies burning is said to burn no more', () => {
  const foes = pack(20, 2), fight = begun(foes);
  lit(fight, foes[10]!, 0);
  const all = played(fight, 20);
  expect(caught(all)).toEqual([]);
  expect(all.filter(r => r.kind === 'quenched')).toHaveLength(1);
});
test('a web is burnt by whoever crosses it alight', () => {
  const foes = Array.from({ length: 5 }, (_, i) => one('rat', i, [7, i - 2])), fight = begun(foes);
  fight.slots.holds(['web']);
  played(fight, 1);
  expect(fight.slots.webs).toHaveLength(1);
  lit(fight, foes[2]!);
  expect(played(fight, 1).filter(r => r.kind === 'frays')).toMatchObject([{ burnt: true }]);
});
test('whoever fire does nothing to does not burn', () => {
  const foe = one('goblin', 1, [30, 0]), fight = begun([foe]);
  const { body } = foe.fighter.equipment!;
  foe.fighter.equipment!.body = { ...body!, defenses: [{ kind: 'immunity', to: ['fire'] }] };
  lit(fight, foe);
  expect(fight.burning.has(foe)).toBe(false);
});
