import { describe, expect, test } from 'bun:test';
import type { CharmName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import { HallSpells } from '../web/arenas/hall/hall-spells';
import { HallSpin } from '../web/arenas/hall/hall-spin';
import type { Body, FoeKind, Ground, Happening, Place, Receipt } from '../src/survival/hall-types';

// Flaming Sphere in the hall, with no page (DR-749, OR-14411).
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const one = (kind: FoeKind, at: Place): Body => {
  const body = { ...HallCast.comes(kind, many++, at), pace: 0 };
  Object.assign(body.fighter, { hp: 900, maxHp: 900 });
  return body;
};
const begun = (foes: readonly Body[], grafts: CharmName[] = [], ground = open): HallFight => {
  const fight = new HallFight('sphere', ground, HallCast.you([0, 0]), { foes, slots: [] });
  fight.slots.holds(['flaming_sphere'], { grafts: { flaming_sphere: grafts } });
  return fight;
};
const played = (fight: HallFight, seconds: number, each?: () => void): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => {
    const all = fight.on([0, 0]);
    each?.();
    return all;
  }).flat();
type Of<K extends Happening['kind']> = Extract<Receipt, { kind: K }>;
const of = <K extends Happening['kind']>(all: readonly Receipt[], kind: K): Of<K>[] =>
  all.filter((r): r is Of<K> => r.kind === kind);
const crowd = (at: Place, n = 9): Body[] =>
  Array.from({ length: n }, (_, i) => one('goblin', [at[0] + i % 3 * 0.9, at[1] + Math.floor(i / 3) * 0.9]));

describe('a flaming sphere', () => {
  test('goes for where they are thickest, rolls among them some seconds, and bursts at its end on all who are near', () => {
    const lone = one('goblin', [0, -4]), all = crowd([4, 1]), fight = begun([lone, ...all]), been: Place[] = [];
    const told = played(fight, 7, () => { been.push(...fight.slots.balls.map(b => b.at)); });
    const [bursts, ...more] = of(told, 'bursts'), rolled = been.length / HallClock.ticks;
    expect([more.length, bursts!.of]).toEqual([0, 'flaming_sphere']);
    expect(rolled).toBeGreaterThan(3.5);
    // Most of its time it is no further off from the middle of them than it takes to turn round.
    expect(been.filter(at => HallSpace.far(at, [4.9, 1.9]) < 3.2).length).toBeGreaterThan(been.length / 2);
    const met = of(told, 'touches').filter(r => r.ability === 'flaming_sphere');
    expect(new Set(met.filter(r => r.tick < bursts!.tick).map(r => r.who)).size).toBeGreaterThan(5);
    expect(met.filter(r => r.tick === bursts!.tick).length).toBeGreaterThan(0);
  });
  test('leaves a line of fire where it has been, and whoever steps in that may burn', () => {
    const fight = begun([one('goblin', [5, 0])]), told = played(fight, 2), line = of(told, 'trails');
    expect(line.length).toBeGreaterThan(5);
    for (const [i, { from }] of line.slice(1).entries()) { expect(from).toEqual(line[i]!.at); }
    // Set down in the fire, each as far from the ball as they can be.
    const late = Array.from({ length: 12 }, () => one('goblin', [1.2, 0]));
    for (const foe of late) { fight.enters(foe); }
    const then = fight.slots.balls.length ? played(fight, 1) : [], met = new Set(of(then, 'touches').map(r => r.who));
    expect(of(then, 'catches').filter(r => !met.has(r.who)).length).toBeGreaterThan(0);
  });
  test('rolls over the small, who are down by it, and shoves the large, who hold it up', () => {
    const small = played(begun([one('goblin', [3, 0])]), 1.5), big = { ...one('ogre', [3, 0]), pace: 0.1 }, fight = begun([big]);
    expect(of(small, 'flies').some(r => r.low)).toBe(true);
    let far = 0;
    const large = played(fight, 1.5, () => { far = Math.max(far, HallSpace.far(big.at, [3, 0])); });
    expect(of(large, 'flies').filter(r => r.low)).toEqual([]);
    expect(far).toBeGreaterThan(0.5);
  });
  test('does half to whoever saves, and never nothing', () => {
    const told = played(begun(crowd([3, -1])), 6);
    const harmed = new Set(of(told, 'harms').filter(r => r.with === 'flaming_sphere').map(r => `${r.who}:${r.tick}`));
    const met = new Set(of(told, 'touches').map(r => `${r.who}:${r.tick}`));
    expect(met.size).toBeGreaterThan(8);
    expect([...met].filter(m => !harmed.has(m))).toEqual([]);
  });
  test('parts, springs on from where it burst, comes back, or stays longer upon the stones, as it is charmed', () => {
    const shown = (charm: CharmName): { told: Receipt[]; most: number } => {
      const fight = begun(crowd([4, 1]), [charm]);
      let most = 0;
      return { told: played(fight, 9, () => { most = Math.max(most, fight.slots.balls.length); }), most };
    };
    expect(shown('fork').most).toBe(2);
    expect(of(shown('chain').told, 'bursts').length).toBeGreaterThan(2);
    expect(HallSpace.far(of(shown('return').told, 'bursts')[0]!.at, [0, 0])).toBeLessThan(1.3);
    expect(of(shown('linger').told, 'trails')[0]!.lasts).toBeGreaterThan(6);
    expect(of(shown('widen').told, 'bursts')[0]!.far).toBeGreaterThan(2.6);
  });
  test('comes off a wall, and goes on', () => {
    const walled: Ground = { stood: ([x, y]) => [Math.min(6, x), y], clear: (a, b) => a[0] <= 6.5 && b[0] <= 6.5 };
    const fight = begun([one('goblin', [5.8, 0])], [], walled), been: Place[] = [];
    played(fight, 4, () => { been.push(...fight.slots.balls.map(b => b.at)); });
    expect(Math.max(...been.map(b => b[0]))).toBeLessThanOrEqual(6);
    expect(been.length).toBeGreaterThan(3 * HallClock.ticks);
  });
});

describe('the ball as the page has it', () => {
  test('is turned by as much as it has rolled, whichever way that is', () => {
    const half = Math.PI * 0.55, top = (spin: Parameters<typeof HallSpin.of>[0]): number[] =>
      HallSpin.of(spin, [0, 0, 1]).map(n => Math.round(n * 100) / 100 + 0);
    // A quarter round, what was at its top is before it; half round, it is beneath.
    expect(top(HallSpin.rolled(HallSpin.none, [half / 2, 0], 0.55))).toEqual([1, 0, 0]);
    expect(top(HallSpin.rolled(HallSpin.none, [0, half / 2], 0.55))).toEqual([0, 1, 0]);
    expect(top(HallSpin.rolled(HallSpin.none, [half * 0.6, half * 0.8], 0.55))).toEqual([0, 0, -1]);
    // By little and little as by one go; and back again as it was.
    let spin = HallSpin.none;
    for (let i = 0; i < 60; i++) { spin = HallSpin.rolled(spin, [half / 120, 0], 0.55); }
    expect(top(spin)).toEqual([1, 0, 0]);
    expect(top(HallSpin.rolled(spin, [-half / 2, 0], 0.55))).toEqual([0, 0, 1]);
  });
  test('goes round as the rules roll it, frame by frame', () => {
    const fight = begun(crowd([4, 1])), seen = new HallSpells();
    for (let i = 0; i < 45; i++) {
      fight.on([0, 0]);
      for (let n = 0; n < 2; n++) { seen.on(1000 / 60, fight.slots.balls); }
    }
    const [ball] = seen.balls.values();
    expect(ball!.gone).toBeGreaterThan(3);
    expect(Math.hypot(...ball!.spin)).toBeCloseTo(1, 5);
    expect(ball!.spin).not.toEqual(HallSpin.none);
  });
});
