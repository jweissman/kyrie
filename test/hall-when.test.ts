import { describe, expect, test } from 'bun:test';
import type { SlotName } from '../src/rules/charms';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallLessons } from '../src/survival/hall-lessons';
import { HallSelf } from '../src/survival/hall-self';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';

// A slot says when a spell goes off, whatever the spell (DR-727).
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place): Body => {
  const rat = HallCast.foe(many++, at);
  return { ...rat, pace: 0, fighter: { ...rat.fighter, hp: 9000, maxHp: 9000 } };
};
const crowd: readonly Place[] = [[2, 0.4], [2.2, -0.4], [2.6, 0], [7, 0], [8, 1], [8, -1], [9, 0]];
// Nobody stands where they can strike, so that a blow is struck when the spec says so and at no other time.
const played = (spell: SpellId, slot: SlotName, { seconds = 12, blows = [] as number[], at = crowd } = {}):
{ told: Receipt[]; fight: HallFight; balls: number[] } => {
  const fight = new HallFight(`when:${spell}`, open, HallCast.you([0, 0]), { foes: at.map(straw), slots: [] });
  const told: Receipt[] = [], balls: number[] = [];
  fight.level = 12;
  fight.slots.holds([spell], {}, { [spell]: slot });
  for (let n = 1; n <= seconds * HallClock.ticks; n++) {
    if (blows.includes(n)) { fight.slots.blown(n); }
    told.push(...fight.on([0, 0], { sees: [14, 10] }));
    balls.push(fight.slots.balls.length);
  }
  return { told, fight, balls };
};
const own = (told: readonly Receipt[], spell: SpellId): number[] =>
  told.filter(r => (r.kind === 'harms' && r.with === spell) || (r.kind === 'casts' && r.ability === spell)
    || ['gathers', 'spins', 'fans'].includes(r.kind)).map(r => r.tick);
const spells = HallLessons.ids.filter(id => HallLessons.family(id) !== 'ward');

describe('a slot says when a spell goes off, and nothing else does', () => {
  test('a fireball in the reaction goes off at a blow, and never else', () => {
    expect(own(played('fireball', 'reaction').told, 'fireball')).toEqual([]);
    const { told } = played('fireball', 'reaction', { blows: [100] });
    expect(told.filter(r => r.kind === 'gathers').map(r => r.tick)).toEqual([100]);
    expect(told.filter(r => r.kind === 'bursts')).toHaveLength(1);
  });
  test.each(spells)('%s waits in the reaction for a blow, goes off at it, and then rests', spell => {
    const at: readonly Place[] = spell === 'web' ? [[6, 0], [7, 1], [7, -1], [6.5, 0]] : crowd;
    expect(own(played(spell, 'reaction', { at }).told, spell)).toEqual([]);
    const ticks = own(played(spell, 'reaction', { at, blows: [60, 62, 64] }).told, spell);
    expect(ticks.length).toBeGreaterThan(0);
    expect(Math.min(...ticks)).toBeGreaterThanOrEqual(60);
    const again = own(played(spell, 'reaction', { at, blows: [60, 62, 64, 280] }).told, spell);
    expect(Math.max(...again)).toBeGreaterThanOrEqual(280);
  });
  test('a sphere in the aura is there all the while, and burns whoever touches it', () => {
    const { balls } = played('flaming_sphere', 'aura', { seconds: 20 });
    expect(Math.min(...balls)).toBe(1);
    const beside = played('flaming_sphere', 'aura', { at: [[-1.2, 0]] });
    expect(beside.told.filter(r => r.kind === 'harms').length).toBeGreaterThan(3);
    expect(HallSpace.far(beside.fight.slots.balls[0]!.at, [0, 0])).toBeCloseTo(1.25, 1);
    expect(Math.min(...played('flaming_sphere', 'area', { seconds: 20 }).balls)).toBe(0);
  });
  test.each(spells.filter(s => !['flaming_sphere', 'web', 'grease'].includes(s)))(
    '%s goes off far oftener in the aura than by a timer, and is the less for it', spell => {
      const [aura, area] = (['aura', 'area'] as const).map(slot => {
        const { told } = played(spell, slot, { seconds: 24 });
        const all = own(told, spell), one = told.filter(r => r.kind === 'harms' && r.with === spell);
        const harm = one.reduce((sum, r) => sum + (r.kind === 'harms' ? r.harm : 0), 0) / (one.length || 1);
        return { times: new Set(all).size, harm };
      });
      expect(aura!.times).toBeGreaterThan(area!.times);
      expect(aura!.harm).toBeLessThanOrEqual(area!.harm);
    });
});

describe('a ward has one slot', () => {
  test.each(['force_shield', 'invulnerability', 'protection_from_arrows'] as const)(
    '%s goes into its own, in the place of whatever stands there, and into no other', spell => {
      const self = new HallSelf(HallCast.you([0, 0]));
      for (let n = 1; n < 20; n++) { self.rises(); }
      const slot = HallLessons.slot(spell);
      for (const one of ['web', 'grease', 'fireball'] as const) { self.learns(one); }
      const { slot: to, instead } = self.goes(spell);
      expect(to).toBe(slot);
      expect(instead).toBe(self.standing.find(s => s.slot === slot)?.spell);
      self.learns(spell);
      expect(self.standing.find(s => s.spell === spell)?.slot).toBe(slot);
      expect(self.pack.stands(spell, 1)).toContain('alone');
      expect(self.standing.find(s => s.spell === spell)?.slot).toBe(slot);
    });
});
