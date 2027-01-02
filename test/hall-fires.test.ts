import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallRules } from '../src/survival/hall-rules';
import type { Body, FoeKind, Ground, SpellId } from '../src/survival/hall-types';

// What the fire spells of the hall do in play (DR-749, OR-14410): runs by their seeds, one of the spells in a slot, and
// nobody lit by any hand but the fight's own.
const open: Ground = { stood: at => at, clear: () => true };
const kinds: readonly FoeKind[] = ['rat', 'rat', 'goblin', 'wolf', 'rat', 'gnoll'];
const comes = (n: number): Body => {
  const turn = n * 2.4, far = 9 + n % 4;
  const body = HallCast.comes(kinds[n % kinds.length]!, n, [Math.cos(turn) * far, Math.sin(turn) * far], 4);
  Object.assign(body.fighter, { hp: 40, maxHp: 40 });
  return body;
};
const rules = new HallRules('fires', []);
const fires = HallLessons.ids.filter(id => rules.burning(id));
// Of those whom the spell came to: how many lived through it, how many of them burn, and how many caught it of another.
interface Told { lived: number; burn: number; passed: number }
const run = (spell: SpellId, seed: number, told: Told): void => {
  let n = 0;
  const you = HallCast.you([0, 0]);
  you.fighter.hp = you.fighter.maxHp = 1e6;
  const fight = new HallFight(`fires-${seed}`, open, you, { foes: Array.from({ length: 14 }, () => comes(n++)),
    slots: [] });
  fight.level = 6;
  fight.slots.holds([spell]);
  for (let tick = 0; tick < 24 * HallClock.ticks; tick++) {
    if (tick % 12 === 0 && fight.foes.length < 30) { fight.enters(comes(n++)); }
    const were = [...fight.foes], met = new Set<string>();
    for (const r of fight.on([Math.cos(tick / 60) * 4, Math.sin(tick / 60) * 4])) {
      if (r.kind === 'touches' && r.ability === spell) { met.add(r.who); }
      if (r.kind === 'catches' && r.from) { told.passed++; }
    }
    const lived = were.filter(f => met.has(f.fighter.id) && HallRules.up(f.fighter));
    told.lived += lived.length;
    told.burn += lived.filter(f => fight.burning.has(f)).length;
  }
};

test('whoever outlives a fire of the hall burns, a third of them at the least, and some pass it on', () => {
  for (const spell of fires) {
    const told = { lived: 0, burn: 0, passed: 0 };
    for (let seed = 0; seed < 2; seed++) { run(spell, seed, told); }
    expect(told.lived, spell).toBeGreaterThan(10);
    expect(told.burn, spell).toBeGreaterThanOrEqual(told.lived / 3);
    expect(told.passed, spell).toBeGreaterThan(0);
  }
}, 30000);
test('what burns nobody by the rules sets nobody alight', () => {
  const told = { lived: 0, burn: 0, passed: 0 };
  run('shatter', 0, told);
  expect(told.burn + told.passed).toBe(0);
  expect(fires).toEqual(expect.arrayContaining(['flaming_sphere', 'burning_hands', 'fireball', 'scorching_ray']));
});
